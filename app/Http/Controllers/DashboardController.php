<?php

namespace App\Http\Controllers;

use App\Support\Ledger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $today = today();
        $year  = $request->integer('year', $today->year);
        if ($year < $today->year - 5 || $year > $today->year) {
            $year = $today->year;
        }

        $awal     = "{$year}-01-01";
        $akhir    = $year === $today->year ? $today->toDateString() : "{$year}-12-31";
        $bulanIni = $year === $today->year ? $today->month : 12;

        $base = fn () => DB::table('journal_lines as l')
            ->join('journals as j', 'j.id', '=', 'l.journal_id')
            ->join('accounts as a', 'a.id', '=', 'l.account_id');

        $rows = $base()->whereBetween('j.date', [$awal, $akhir])
            ->selectRaw("MONTH(j.date) as bulan,
                SUM(CASE WHEN a.type = 'revenue' THEN l.credit - l.debit ELSE 0 END) as pendapatan,
                SUM(CASE WHEN a.type IN ('cogs','expense') THEN l.debit - l.credit ELSE 0 END) as biaya,
                SUM(CASE WHEN a.is_cash = 1 THEN l.debit - l.credit ELSE 0 END) as kas")
            ->groupBy('bulan')->get()->keyBy('bulan');

        $monthly = collect(range(1, 12))->map(fn ($b) => [
            'bulan'      => $b,
            'pendapatan' => (float) ($rows->get($b)?->pendapatan ?? 0),
            'biaya'      => (float) ($rows->get($b)?->biaya ?? 0),
        ])->values();

        $perAkun = $base()->whereBetween('j.date', [$awal, $akhir])
            ->whereIn('a.type', ['cogs', 'expense'])
            ->selectRaw('a.name, SUM(l.debit - l.credit) as total')
            ->groupBy('a.id', 'a.name')
            ->havingRaw('SUM(l.debit - l.credit) > 0')
            ->orderByDesc('total')->get();

        // saldo kas kumulatif per bulan, mulai dari saldo sebelum 1 Januari
        $kasAwal = (float) $base()->where('j.date', '<', $awal)->where('a.is_cash', true)
            ->selectRaw('COALESCE(SUM(l.debit - l.credit), 0) as s')->value('s');

        $berjalan  = $kasAwal;
        $saldoTren = collect(range(1, 12))->map(function ($b) use (&$berjalan, $rows, $bulanIni) {
            if ($b > $bulanIni) {
                return ['bulan' => $b, 'saldo' => null];
            }
            $berjalan += (float) ($rows->get($b)?->kas ?? 0);

            return ['bulan' => $b, 'saldo' => $berjalan];
        })->values();

        // ringkasan per hari ini
        $semua = Ledger::balances('1900-01-01', $today->toDateString());
        $bulan = Ledger::balances($today->copy()->startOfMonth()->toDateString(), $today->toDateString());
        $kode  = fn ($c) => (float) ($semua->firstWhere('code', $c)?->saldo ?? 0);

        $summary = [
            'saldo_kas'       => (float) $semua->where('is_cash', true)->sum('saldo'),
            'pendapatan_bulan' => (float) $bulan->where('type', 'revenue')->sum('saldo'),
            'biaya_bulan'     => (float) $bulan->whereIn('type', ['cogs', 'expense'])->sum('saldo'),
            'piutang'         => $kode('1201'),
            'hutang'          => $kode('2101'),
            'persediaan'      => $kode('1301') + $kode('1302'),
        ];

        return Inertia::render('Dashboard', [
            'year'      => $year,
            'years'     => range($today->year - 2, $today->year),
            'monthly'   => $monthly,
            'perAkun'   => $perAkun,
            'saldoTren' => $saldoTren,
            'summary'   => $summary,
        ]);
    }
}
