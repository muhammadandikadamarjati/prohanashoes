<?php

namespace App\Http\Controllers;

use App\Exports\TransactionsExport;
use App\Models\Transaction;
use Barryvdh\DomPDF\Facade\Pdf;
use App\Support\SimpleXlsx;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Maatwebsite\Excel\Facades\Excel;

class ReportController extends Controller
{
    private function filters(Request $r): array
    {
        return [
            'from' => $r->input('from', now()->startOfMonth()->toDateString()),
            'to'   => $r->input('to', now()->toDateString()),
            'type' => $r->input('type', ''),
        ];
    }

    // filter dasar, tanpa eager load / order (dipakai untuk agregasi)
    private function filtered(array $f)
    {
        return Transaction::query()
            ->whereDate('transactions.transaction_date', '>=', $f['from'])
            ->whereDate('transactions.transaction_date', '<=', $f['to'])
            ->when($f['type'], fn ($q, $t) => $q->where('transactions.type', $t));
    }

    private function rows(array $f)
    {
        return $this->filtered($f)
            ->with('category:id,name')
            ->orderBy('transaction_date')
            ->orderBy('id')
            ->get();
    }

    public function index(Request $request)
    {
        $f = $this->filters($request);

        $sum = $this->filtered($f)->selectRaw("
            COALESCE(SUM(CASE WHEN transactions.type='in'  THEN amount END), 0) as masuk,
            COALESCE(SUM(CASE WHEN transactions.type='out' THEN amount END), 0) as keluar
        ")->first();

        $perKategori = $this->filtered($f)
            ->join('categories', 'categories.id', '=', 'transactions.category_id')
            ->selectRaw('categories.name, categories.type, SUM(transactions.amount) as total, COUNT(*) as jumlah')
            ->groupBy('categories.id', 'categories.name', 'categories.type')
            ->orderBy('categories.type')
            ->orderByDesc('total')
            ->get();

        return Inertia::render('Reports/Index', [
            'filters'     => $f,
            'summary'     => [
                'masuk'  => (float) $sum->masuk,
                'keluar' => (float) $sum->keluar,
                'selisih' => (float) $sum->masuk - (float) $sum->keluar,
            ],
            'perKategori' => $perKategori,
        ]);
    }

    public function excel(Request $request)
    {
        $f = $this->filters($request);
        $rows = $this->rows($f);

        $data = [['Tanggal', 'Kategori', 'Keterangan', 'Masuk', 'Keluar']];
        foreach ($rows as $t) {
            $data[] = [
                $t->transaction_date->format('d/m/Y'), $t->category?->name ?? '', $t->description ?? '',
                $t->type === 'in' ? (float) $t->amount : '', $t->type === 'out' ? (float) $t->amount : '',
            ];
        }
        $data[] = ['', '', 'TOTAL', (float) $rows->where('type', 'in')->sum('amount'), (float) $rows->where('type', 'out')->sum('amount')];

        $path = SimpleXlsx::make([['name' => 'Laporan kas', 'rows' => $data, 'widths' => [12, 24, 40, 16, 16]]]);

        return response()->download($path, "laporan-kas_{$f['from']}_{$f['to']}.xlsx", [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend(true);
    }

    public function pdf(Request $request)
    {
        $f    = $this->filters($request);
        $rows = $this->rows($f);

        $masuk  = $rows->where('type', 'in')->sum('amount');
        $keluar = $rows->where('type', 'out')->sum('amount');

        return Pdf::loadView('reports.kas', compact('rows', 'f', 'masuk', 'keluar'))
            ->setPaper('a4', 'portrait')
            ->download("laporan-kas_{$f['from']}_{$f['to']}.pdf");
    }
}
