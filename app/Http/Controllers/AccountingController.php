<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Journal;
use App\Models\JournalLine;
use App\Support\Ledger;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AccountingController extends Controller
{
    public function journals(Request $r)
    {
        $journals = Journal::with('lines.account:id,code,name')
            ->when($r->from, fn ($q, $d) => $q->whereDate('date', '>=', $d))
            ->when($r->to, fn ($q, $d) => $q->whereDate('date', '<=', $d))
            ->when($r->search, fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('description', 'like', "%{$s}%")->orWhere('number', 'like', "%{$s}%")))
            ->orderByDesc('date')->orderByDesc('id')
            ->paginate(15)->withQueryString();

        return Inertia::render('Accounting/Journals', [
            'journals' => $journals,
            'filters'  => $r->only(['from', 'to', 'search']),
            'accounts' => Account::where('is_active', true)->orderBy('code')->get(['id', 'code', 'name']),
        ]);
    }

    public function ledger(Request $r)
    {
        $accounts = Account::orderBy('code')->get(['id', 'code', 'name', 'type']);
        $from = $r->input('from', now()->startOfYear()->toDateString());
        $to   = $r->input('to', now()->toDateString());

        $account = $accounts->firstWhere('id', (int) $r->input('account_id'))
            ?? $accounts->first(fn ($a) => $a->code === '1101')
            ?? $accounts->first();

        $opening = 0.0; $saldo = 0.0; $rows = []; $tot = ['debit' => 0.0, 'credit' => 0.0];

        if ($account) {
            $debitNormal = in_array($account->type, Ledger::DEBIT_NORMAL);
            $sign = fn ($d, $k) => $debitNormal ? $d - $k : $k - $d;

            $o = JournalLine::join('journals', 'journals.id', '=', 'journal_lines.journal_id')
                ->where('journal_lines.account_id', $account->id)
                ->where('journals.date', '<', $from)
                ->selectRaw('COALESCE(SUM(journal_lines.debit),0) as d, COALESCE(SUM(journal_lines.credit),0) as k')
                ->first();
            $opening = $saldo = $sign((float) $o->d, (float) $o->k);

            $lines = JournalLine::join('journals', 'journals.id', '=', 'journal_lines.journal_id')
                ->where('journal_lines.account_id', $account->id)
                ->whereBetween('journals.date', [$from, $to])
                ->orderBy('journals.date')->orderBy('journals.id')
                ->get(['journals.date', 'journals.number', 'journals.description', 'journal_lines.debit', 'journal_lines.credit']);

            foreach ($lines as $l) {
                $d = (float) $l->debit; $k = (float) $l->credit;
                $saldo += $sign($d, $k);
                $tot['debit'] += $d; $tot['credit'] += $k;
                $rows[] = [
                    'date' => substr((string) $l->date, 0, 10), 'number' => $l->number,
                    'description' => $l->description, 'debit' => $d, 'credit' => $k, 'saldo' => $saldo,
                ];
            }
        }

        return Inertia::render('Accounting/Ledger', [
            'accounts' => $accounts,
            'account'  => $account,
            'opening'  => $opening,
            'rows'     => $rows,
            'totals'   => $tot,
            'closing'  => $saldo,
            'filters'  => ['account_id' => $account?->id, 'from' => $from, 'to' => $to],
        ]);
    }

    public function statements(Request $r)
    {
        $from = $r->input('from', now()->startOfYear()->toDateString());
        $to   = $r->input('to', now()->toDateString());

        $cum = Ledger::balances('1900-01-01', $to); // kumulatif sampai tanggal akhir
        $per = Ledger::balances($from, $to);        // hanya periode terpilih

        $pick = fn ($rows, $type) => $rows->where('type', $type)
            ->filter(fn ($x) => abs($x->saldo) > 0.004)
            ->map(fn ($x) => ['code' => $x->code, 'name' => $x->name, 'saldo' => $x->saldo])
            ->values();

        $trialRows = $cum->filter(fn ($x) => $x->debit != 0 || $x->credit != 0)->map(fn ($x) => [
            'code' => $x->code, 'name' => $x->name,
            'debit' => max($x->debit - $x->credit, 0), 'credit' => max($x->credit - $x->debit, 0),
        ])->values();

        // laba rugi periode
        $pendapatan = $pick($per, 'revenue'); $hpp = $pick($per, 'cogs'); $beban = $pick($per, 'expense');
        $tp = $pendapatan->sum('saldo'); $th = $hpp->sum('saldo'); $tb = $beban->sum('saldo');

        // neraca per tanggal akhir
        $labaBerjalan = $cum->where('type', 'revenue')->sum('saldo')
            - $cum->where('type', 'cogs')->sum('saldo')
            - $cum->where('type', 'expense')->sum('saldo');
        $aset = $pick($cum, 'asset'); $kew = $pick($cum, 'liability'); $modal = $pick($cum, 'equity');
        $totalAset = $aset->sum('saldo');
        $totalPasiva = $kew->sum('saldo') + $modal->sum('saldo') + $labaBerjalan;

        return Inertia::render('Accounting/Statements', [
            'filters' => ['from' => $from, 'to' => $to],
            'trial' => ['rows' => $trialRows, 'debit' => $trialRows->sum('debit'), 'credit' => $trialRows->sum('credit')],
            'labaRugi' => [
                'pendapatan' => $pendapatan, 'hpp' => $hpp, 'beban' => $beban,
                'total_pendapatan' => $tp, 'total_hpp' => $th, 'laba_kotor' => $tp - $th,
                'total_beban' => $tb, 'laba_bersih' => $tp - $th - $tb,
            ],
            'neraca' => [
                'aset' => $aset, 'kewajiban' => $kew, 'modal' => $modal, 'laba_berjalan' => $labaBerjalan,
                'total_aset' => $totalAset, 'total_pasiva' => $totalPasiva,
                'seimbang' => abs($totalAset - $totalPasiva) < 0.01,
            ],
        ]);
    }
}
