<?php

namespace App\Support;

use App\Models\Account;
use App\Models\JournalLine;

class Statements
{
    public static function ledger(?int $accountId, string $from, string $to): array
    {
        $accounts = Account::orderBy('code')->get(['id', 'code', 'name', 'type']);
        $account  = $accounts->firstWhere('id', $accountId)
            ?? $accounts->first(fn ($a) => $a->code === '1101')
            ?? $accounts->first();

        $out = ['account' => $account, 'opening' => 0.0, 'rows' => [], 'totals' => ['debit' => 0.0, 'credit' => 0.0], 'closing' => 0.0];
        if (! $account) {
            return $out;
        }

        $debitNormal = in_array($account->type, Ledger::DEBIT_NORMAL);
        $sign = fn ($d, $k) => $debitNormal ? $d - $k : $k - $d;

        $o = JournalLine::join('journals', 'journals.id', '=', 'journal_lines.journal_id')
            ->where('journal_lines.account_id', $account->id)->where('journals.date', '<', $from)
            ->selectRaw('COALESCE(SUM(journal_lines.debit),0) as d, COALESCE(SUM(journal_lines.credit),0) as k')->first();
        $saldo = $out['opening'] = $sign((float) $o->d, (float) $o->k);

        $lines = JournalLine::join('journals', 'journals.id', '=', 'journal_lines.journal_id')
            ->where('journal_lines.account_id', $account->id)->whereBetween('journals.date', [$from, $to])
            ->orderBy('journals.date')->orderBy('journals.id')
            ->get(['journals.date', 'journals.number', 'journals.description', 'journal_lines.debit', 'journal_lines.credit']);

        foreach ($lines as $l) {
            $d = (float) $l->debit;
            $k = (float) $l->credit;
            $saldo += $sign($d, $k);
            $out['totals']['debit'] += $d;
            $out['totals']['credit'] += $k;
            $out['rows'][] = ['date' => substr((string) $l->date, 0, 10), 'number' => $l->number, 'description' => $l->description, 'debit' => $d, 'credit' => $k, 'saldo' => $saldo];
        }
        $out['closing'] = $saldo;

        return $out;
    }

    public static function statements(string $from, string $to): array
    {
        $cum = Ledger::balances('1900-01-01', $to);
        $per = Ledger::balances($from, $to);

        $pick = fn ($rows, $type) => $rows->where('type', $type)
            ->filter(fn ($x) => abs($x->saldo) > 0.004)
            ->map(fn ($x) => ['code' => $x->code, 'name' => $x->name, 'saldo' => $x->saldo])->values();

        $trial = $cum->filter(fn ($x) => $x->debit != 0 || $x->credit != 0)
            ->map(fn ($x) => ['code' => $x->code, 'name' => $x->name, 'debit' => max($x->debit - $x->credit, 0), 'credit' => max($x->credit - $x->debit, 0)])->values();

        $pend = $pick($per, 'revenue'); $hpp = $pick($per, 'cogs'); $beban = $pick($per, 'expense');
        $tp = $pend->sum('saldo'); $th = $hpp->sum('saldo'); $tb = $beban->sum('saldo');

        $laba = $cum->where('type', 'revenue')->sum('saldo') - $cum->where('type', 'cogs')->sum('saldo') - $cum->where('type', 'expense')->sum('saldo');
        $aset = $pick($cum, 'asset'); $kew = $pick($cum, 'liability'); $modal = $pick($cum, 'equity');
        $ta = $aset->sum('saldo');
        $tpas = $kew->sum('saldo') + $modal->sum('saldo') + $laba;

        return [
            'trial' => ['rows' => $trial, 'debit' => $trial->sum('debit'), 'credit' => $trial->sum('credit')],
            'lr' => [
                'pendapatan' => $pend, 'hpp' => $hpp, 'beban' => $beban,
                'total_pendapatan' => $tp, 'total_hpp' => $th, 'laba_kotor' => $tp - $th,
                'total_beban' => $tb, 'laba_bersih' => $tp - $th - $tb,
            ],
            'neraca' => [
                'aset' => $aset, 'kewajiban' => $kew, 'modal' => $modal, 'laba_berjalan' => $laba,
                'total_aset' => $ta, 'total_pasiva' => $tpas, 'seimbang' => abs($ta - $tpas) < 0.01,
            ],
        ];
    }
}
