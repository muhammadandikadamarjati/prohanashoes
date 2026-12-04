<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

class Ledger
{
    const DEBIT_NORMAL = ['asset', 'cogs', 'expense'];

    /** Total debit, kredit, dan saldo normal tiap akun pada rentang tanggal. */
    public static function balances(string $from, string $to)
    {
        return DB::table('accounts as a')
            ->leftJoin('journal_lines as l', 'l.account_id', '=', 'a.id')
            ->leftJoin('journals as j', 'j.id', '=', 'l.journal_id')
            ->selectRaw("a.id, a.code, a.name, a.type, a.is_cash, a.is_active,
                COALESCE(SUM(CASE WHEN j.date BETWEEN ? AND ? THEN l.debit ELSE 0 END), 0) as debit,
                COALESCE(SUM(CASE WHEN j.date BETWEEN ? AND ? THEN l.credit ELSE 0 END), 0) as credit",
                [$from, $to, $from, $to])
            ->groupBy('a.id', 'a.code', 'a.name', 'a.type', 'a.is_cash', 'a.is_active')
            ->orderBy('a.code')
            ->get()
            ->map(function ($r) {
                $r->debit  = (float) $r->debit;
                $r->credit = (float) $r->credit;
                $r->saldo  = in_array($r->type, self::DEBIT_NORMAL) ? $r->debit - $r->credit : $r->credit - $r->debit;

                return $r;
            });
    }
}
