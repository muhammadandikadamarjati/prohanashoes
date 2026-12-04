<?php

namespace App\Services;

use App\Models\Account;
use App\Models\AuditLog;
use App\Models\Invoice;
use App\Models\Item;
use App\Models\Journal;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;

class InvoiceService
{
    private static function control(string $kind): Account
    {
        $code = $kind === 'sales' ? '1201' : '2101';

        return Account::where('code', $code)->first()
            ?? throw new \RuntimeException("Akun {$code} (piutang/hutang usaha) tidak ditemukan. Tambahkan dulu di Daftar Akun.");
    }

    private static function audit(string $action, string $type, int $id, ?array $old, ?array $new): void
    {
        AuditLog::create([
            'user_id' => auth()->id(), 'action' => $action, 'auditable_type' => $type,
            'auditable_id' => $id, 'old_values' => $old, 'new_values' => $new,
        ]);
    }

    public static function create(string $kind, array $data, array $lines, string $contactName): Invoice
    {
        $control = self::control($kind);

        return DB::transaction(function () use ($kind, $data, $lines, $contactName, $control) {
            $items = Item::whereIn('id', collect($lines)->pluck('item_id')->filter()->all())->get()->keyBy('id');

            // pembelian barang: akun mengikuti akun persediaan barangnya
            if ($kind === 'purchases') {
                $lines = array_map(function ($l) use ($items) {
                    if (! empty($l['item_id'])) {
                        $l['account_id'] = $items[$l['item_id']]->account_id;
                    }

                    return $l;
                }, $lines);
            }

            $total = round(collect($lines)->sum('amount'), 2);

            $inv    = Invoice::create([...$data, 'kind' => $kind, 'total' => $total, 'user_id' => auth()->id()]);
            $number = ($kind === 'sales' ? 'FJ' : 'FB') . '-' . str_pad($inv->id, 6, '0', STR_PAD_LEFT);
            DB::table('invoices')->where('id', $inv->id)->update(['number' => $number]);
            $inv->number = $number;
            $inv->lines()->createMany($lines);

            $perAkun = collect($lines)->groupBy('account_id')->map(fn ($g) => round($g->sum('amount'), 2));
            $isi = $perAkun->map(fn ($amt, $acc) => $kind === 'sales'
                ? ['account_id' => $acc, 'debit' => 0, 'credit' => $amt]
                : ['account_id' => $acc, 'debit' => $amt, 'credit' => 0])->values()->all();

            $kontrol = $kind === 'sales'
                ? ['account_id' => $control->id, 'debit' => $total, 'credit' => 0]
                : ['account_id' => $control->id, 'debit' => 0, 'credit' => $total];

            $j = Journal::create([
                'date' => $data['date'], 'number' => $number,
                'description' => ($kind === 'sales' ? 'Faktur penjualan ' : 'Faktur pembelian ') . $contactName,
                'source_type' => 'invoice', 'source_id' => $inv->id, 'user_id' => auth()->id(),
            ]);
            $j->lines()->createMany($kind === 'sales' ? [$kontrol, ...$isi] : [...$isi, $kontrol]);

            // stok: pembelian menambah, penjualan mengurangi dan membentuk HPP
            $hpp = [];
            foreach ($lines as $l) {
                if (empty($l['item_id'])) {
                    continue;
                }
                $item = $items[$l['item_id']];

                if ($kind === 'purchases') {
                    StockService::in($item, $data['date'], (float) $l['qty'], (float) $l['amount'], 'invoice', $inv->id, $number);
                } else {
                    $amt = StockService::out($item, $data['date'], (float) $l['qty'], 'invoice', $inv->id, $number);
                    $hpp[$item->account_id] = ($hpp[$item->account_id] ?? 0) + $amt;
                }
            }

            $totalHpp = round(array_sum($hpp), 2);
            if ($totalHpp > 0) {
                $akunHpp = Account::where('code', '5102')->first()
                    ?? throw new \RuntimeException('Akun 5102 Harga Pokok Penjualan tidak ditemukan. Tambahkan dulu di Daftar Akun.');

                $h = Journal::create([
                    'date' => $data['date'], 'number' => 'HP-' . str_pad($inv->id, 6, '0', STR_PAD_LEFT),
                    'description' => 'HPP ' . $number, 'source_type' => 'cogs', 'source_id' => $inv->id, 'user_id' => auth()->id(),
                ]);
                $h->lines()->createMany([
                    ['account_id' => $akunHpp->id, 'debit' => $totalHpp, 'credit' => 0],
                    ...collect($hpp)->map(fn ($amt, $acc) => ['account_id' => $acc, 'debit' => 0, 'credit' => round($amt, 2)])->values()->all(),
                ]);
            }

            self::audit('created', Invoice::class, $inv->id, null, ['number' => $number, 'kontak' => $contactName, 'total' => $total]);

            return $inv;
        });
    }

    public static function delete(Invoice $inv): void
    {
        DB::transaction(function () use ($inv) {
            StockService::assertCanRemove('invoice', $inv->id);

            self::audit('deleted', Invoice::class, $inv->id, ['number' => $inv->number, 'total' => (float) $inv->total], null);
            StockService::remove('invoice', $inv->id);
            Journal::where('source_type', 'cogs')->where('source_id', $inv->id)->delete();
            Journal::where('source_type', 'invoice')->where('source_id', $inv->id)->delete();
            $inv->delete();
        });
    }

    public static function pay(Invoice $inv, array $data): Payment
    {
        $control = self::control($inv->kind);

        return DB::transaction(function () use ($inv, $data, $control) {
            $p      = Payment::create([...$data, 'invoice_id' => $inv->id, 'user_id' => auth()->id()]);
            $number = ($inv->kind === 'sales' ? 'PN' : 'PB') . '-' . str_pad($p->id, 6, '0', STR_PAD_LEFT);
            DB::table('payments')->where('id', $p->id)->update(['number' => $number]);

            $amt  = round((float) $data['amount'], 2);
            $cash = $data['cash_account_id'];

            $j = Journal::create([
                'date' => $data['date'], 'number' => $number,
                'description' => ($inv->kind === 'sales' ? 'Penerimaan ' : 'Pembayaran ') . $inv->number,
                'source_type' => 'payment', 'source_id' => $p->id, 'user_id' => auth()->id(),
            ]);
            $j->lines()->createMany($inv->kind === 'sales'
                ? [['account_id' => $cash, 'debit' => $amt, 'credit' => 0], ['account_id' => $control->id, 'debit' => 0, 'credit' => $amt]]
                : [['account_id' => $control->id, 'debit' => $amt, 'credit' => 0], ['account_id' => $cash, 'debit' => 0, 'credit' => $amt]]);

            self::audit('created', Payment::class, $p->id, null, ['number' => $number, 'faktur' => $inv->number, 'jumlah' => $amt]);

            return $p;
        });
    }

    public static function deletePayment(Payment $p): void
    {
        DB::transaction(function () use ($p) {
            self::audit('deleted', Payment::class, $p->id, ['number' => $p->number, 'jumlah' => (float) $p->amount], null);
            Journal::where('source_type', 'payment')->where('source_id', $p->id)->delete();
            $p->delete();
        });
    }
}
