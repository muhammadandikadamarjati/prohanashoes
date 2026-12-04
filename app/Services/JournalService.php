<?php

namespace App\Services;

use App\Models\Account;
use App\Models\AuditLog;
use App\Models\Journal;
use App\Models\Transaction;
use Illuminate\Support\Facades\DB;

class JournalService
{
    const PREFIX = ['transfer' => 'TF', 'capital' => 'MD', 'manual' => 'JM'];

    /** Buat atau perbarui jurnal dari satu transaksi kas. Jurnal selalu seimbang. */
    public static function syncTransaction(Transaction $t): void
    {
        $t->loadMissing('category');

        $cash = ($t->cash_account_id ? Account::find($t->cash_account_id) : null)
            ?? Account::where('code', '1101')->first()
            ?? Account::where('is_cash', true)->orderBy('code')->first();

        $lawanId = $t->category?->account_id
            ?? Account::where('code', $t->type === 'in' ? '4199' : '6199')->value('id');

        if (! $cash || ! $lawanId) {
            return;
        }

        DB::transaction(function () use ($t, $cash, $lawanId) {
            $in   = $t->type === 'in';
            $nama = $t->category?->name ?? '';
            $ket  = $t->description && $t->description !== $nama ? " - {$t->description}" : '';

            $j = Journal::firstOrNew(['source_type' => 'transaction', 'source_id' => $t->id]);
            $j->fill([
                'date'        => $t->transaction_date,
                'number'      => ($in ? 'KM' : 'KK') . '-' . str_pad($t->id, 6, '0', STR_PAD_LEFT),
                'description' => trim($nama . $ket),
                'user_id'     => $t->user_id,
            ])->save();

            $j->lines()->delete();
            $j->lines()->createMany([
                ['account_id' => $in ? $cash->id : $lawanId, 'debit' => $t->amount, 'credit' => 0],
                ['account_id' => $in ? $lawanId : $cash->id, 'debit' => 0, 'credit' => $t->amount],
            ]);
        });
    }

    public static function removeTransaction(int $transactionId): void
    {
        Journal::where('source_type', 'transaction')->where('source_id', $transactionId)->delete();
    }

    /** Jurnal manual, transfer, atau modal. Menolak jurnal yang tidak seimbang. */
    public static function post(string $date, ?string $description, array $lines, string $source): Journal
    {
        $d = round(collect($lines)->sum('debit'), 2);
        $k = round(collect($lines)->sum('credit'), 2);

        if ($d <= 0 || abs($d - $k) > 0.004) {
            throw new \InvalidArgumentException('Jurnal tidak seimbang.');
        }

        return DB::transaction(function () use ($date, $description, $lines, $source, $d) {
            $j = Journal::create([
                'date' => $date, 'number' => 'TMP-' . uniqid(), 'description' => $description,
                'source_type' => $source, 'user_id' => auth()->id(),
            ]);
            $j->update(['number' => self::PREFIX[$source] . '-' . str_pad($j->id, 6, '0', STR_PAD_LEFT)]);
            $j->lines()->createMany($lines);

            AuditLog::create([
                'user_id' => auth()->id(), 'action' => 'created',
                'auditable_type' => Journal::class, 'auditable_id' => $j->id,
                'new_values' => ['number' => $j->number, 'description' => $description, 'total' => $d],
            ]);

            return $j;
        });
    }

    public static function remove(Journal $j): void
    {
        DB::transaction(function () use ($j) {
            AuditLog::create([
                'user_id' => auth()->id(), 'action' => 'deleted',
                'auditable_type' => Journal::class, 'auditable_id' => $j->id,
                'old_values' => ['number' => $j->number, 'description' => $j->description],
            ]);
            $j->delete();
        });
    }
}
