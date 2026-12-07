<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\CompanyProfile;
use App\Models\Invoice;
use App\Models\Journal;
use App\Models\Transaction;
use App\Support\Statements;
use App\Support\Terbilang;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class PdfController extends Controller
{
    private function kirim(string $view, array $data, string $nama)
    {
        $data += [
            'perusahaan' => CompanyProfile::current(),
            'n'   => fn ($v) => abs((float) $v) < 0.005 ? '-' : number_format((float) $v, 0, ',', '.'),
            'tgl' => fn ($d) => Carbon::parse($d)->format('d/m/Y'),
        ];

        $pdf = Pdf::loadView($view, $data)->setPaper('a4', 'portrait');
        $dom = $pdf->getDomPDF();
        $dom->render();

        try { // nomor halaman; kalau gagal, PDF tetap dikirim
            $canvas = $dom->getCanvas();
            $font   = $dom->getFontMetrics()->getFont('DejaVu Sans');
            $warna  = [0.42, 0.46, 0.44];
            $canvas->page_text($canvas->get_width() - 110, $canvas->get_height() - 26, 'Hal. {PAGE_NUM} dari {PAGE_COUNT}', $font, 8, $warna);
            $canvas->page_text(40, $canvas->get_height() - 26, $data['perusahaan']->name . ' - dicetak ' . now()->format('d/m/Y H:i'), $font, 8, $warna);
        } catch (\Throwable $e) {
            report($e);
        }

        return response($dom->output(), 200, [
            'Content-Type'        => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $nama . '"',
        ]);
    }

    private function periode(?string $from, ?string $to): string
    {
        $f = fn ($d) => Carbon::parse($d)->format('d/m/Y');

        return ($from || $to) ? 'Periode ' . ($from ? $f($from) : 'awal') . ' s/d ' . ($to ? $f($to) : 'sekarang') : 'Semua periode';
    }

    public function journals(Request $r)
    {
        $r->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date']]);
        $s = $r->input('search');

        $rows = Journal::with('lines.account:id,code,name')
            ->when($r->from, fn ($q, $d) => $q->whereDate('date', '>=', $d))
            ->when($r->to, fn ($q, $d) => $q->whereDate('date', '<=', $d))
            ->when($s, fn ($q) => $q->where(fn ($w) => $w->where('description', 'like', "%{$s}%")->orWhere('number', 'like', "%{$s}%")))
            ->orderBy('date')->orderBy('id')->limit(1001)->get();

        return $this->kirim('pdf.journals', [
            'judul' => 'Jurnal Umum', 'sub' => $this->periode($r->from, $r->to),
            'journals' => $rows->take(1000), 'terpotong' => $rows->count() > 1000,
        ], 'jurnal-umum.pdf');
    }

    public function ledger(Request $r)
    {
        $r->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date']]);
        $from = $r->input('from', now()->startOfYear()->toDateString());
        $to   = $r->input('to', now()->toDateString());
        $d    = Statements::ledger($r->integer('account_id') ?: null, $from, $to);

        return $this->kirim('pdf.ledger', $d + [
            'judul' => 'Buku Besar: ' . ($d['account']?->code . ' ' . $d['account']?->name),
            'sub' => $this->periode($from, $to), 'from' => $from,
        ], 'buku-besar.pdf');
    }

    public function statements(Request $r)
    {
        $r->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date']]);
        $from = $r->input('from', now()->startOfYear()->toDateString());
        $to   = $r->input('to', now()->toDateString());
        $tab  = in_array($r->input('tab'), ['laba', 'neraca', 'saldo']) ? $r->input('tab') : 'laba';
        $d    = Statements::statements($from, $to);

        $judul = ['laba' => 'Laporan Laba Rugi', 'neraca' => 'Neraca', 'saldo' => 'Neraca Saldo'][$tab];
        $sub   = $tab === 'laba' ? $this->periode($from, $to) : 'Per ' . Carbon::parse($to)->format('d/m/Y');

        return $this->kirim('pdf.statements', $d + ['judul' => $judul, 'sub' => $sub, 'tab' => $tab], strtolower(str_replace(' ', '-', $judul)) . '.pdf');
    }

    public function voucher(Transaction $transaction)
    {
        $t = $transaction->load('category.account', 'cashAccount');
        $in = $t->type === 'in';
        $lawan = $t->category?->account ?? Account::where('code', $in ? '4199' : '6199')->first();
        $rek = $t->cashAccount?->name ?? 'Kas';
        $nomor = ($in ? 'KM' : 'KK') . '-' . str_pad($t->id, 6, '0', STR_PAD_LEFT);

        return $this->kirim('pdf.voucher', [
            'judul' => $in ? 'Bukti Kas Masuk' : 'Bukti Kas Keluar', 'sub' => '',
            't' => $t, 'in' => $in, 'nomor' => $nomor, 'rek' => $rek,
            'debit' => $in ? $rek : trim(($lawan?->code ?? '') . ' ' . ($lawan?->name ?? '')),
            'kredit' => $in ? trim(($lawan?->code ?? '') . ' ' . ($lawan?->name ?? '')) : $rek,
            'terbilang' => ucfirst(Terbilang::make($t->amount)) . ' rupiah',
        ], strtolower($nomor) . '.pdf');
    }

    public function invoice(Invoice $invoice)
    {
        $inv = $invoice->load('contact', 'lines.account', 'payments.cashAccount');
        $paid = (float) $inv->payments->sum('amount');
        $sisa = (float) $inv->total - $paid;

        return $this->kirim('pdf.invoice', [
            'judul' => $inv->kind === 'sales' ? 'Faktur Penjualan' : 'Faktur Pembelian', 'sub' => '',
            'inv' => $inv, 'paid' => $paid, 'sisa' => $sisa,
            'terbilang' => ucfirst(Terbilang::make($inv->total)) . ' rupiah',
        ], strtolower($inv->number) . '.pdf');
    }
}
