<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $year = $request->integer('year', now()->year);

        $monthly = Transaction::selectRaw("
                MONTH(transaction_date) as bulan,
                SUM(CASE WHEN type='in'  THEN amount ELSE 0 END) as pemasukan,
                SUM(CASE WHEN type='out' THEN amount ELSE 0 END) as pengeluaran
            ")
            ->whereYear('transaction_date', $year)
            ->groupBy('bulan')
            ->orderBy('bulan')
            ->get();

        $perKategori = Transaction::join('categories', 'categories.id', '=', 'transactions.category_id')
            ->whereYear('transactions.transaction_date', $year)
            ->where('transactions.type', 'out')
            ->whereNull('transactions.deleted_at')
            ->selectRaw('categories.name, SUM(transactions.amount) as total')
            ->groupBy('categories.id', 'categories.name')
            ->get();

        // saldo sebelum 1 Januari tahun yang dipilih
        $saldoAwal = (float) Transaction::where('transaction_date', '<', "{$year}-01-01")
            ->selectRaw("COALESCE(SUM(IF(type='in', amount, -amount)), 0) as s")
            ->value('s');

        // selisih (masuk - keluar) per bulan
        $net = $monthly->mapWithKeys(fn ($m) => [
            (int) $m->bulan => (float) $m->pemasukan - (float) $m->pengeluaran,
        ]);

        // saldo kumulatif; bulan yang belum terjadi = null supaya garis berhenti
        $berjalan = $saldoAwal;
        $saldoTren = collect(range(1, 12))->map(function ($b) use (&$berjalan, $net, $year) {
            if ($year === now()->year && $b > now()->month) {
                return ['bulan' => $b, 'saldo' => null];
            }
            $berjalan += $net->get($b, 0);
            return ['bulan' => $b, 'saldo' => $berjalan];
        })->values();

        $summary = [
            'saldo' => (float) Transaction::selectRaw("COALESCE(SUM(IF(type='in', amount, -amount)), 0) as s")->value('s'),
            'masuk_bulan_ini' => (float) Transaction::where('type', 'in')
                ->whereYear('transaction_date', now()->year)
                ->whereMonth('transaction_date', now()->month)->sum('amount'),
            'keluar_bulan_ini' => (float) Transaction::where('type', 'out')
                ->whereYear('transaction_date', now()->year)
                ->whereMonth('transaction_date', now()->month)->sum('amount'),
        ];

        return Inertia::render('Dashboard', [
            'year'        => $year,
            'years'       => range(now()->year - 2, now()->year),
            'monthly'     => $monthly,
            'perKategori' => $perKategori,
            'saldoTren'   => $saldoTren,
            'summary'     => $summary,
        ]);
    }
}
