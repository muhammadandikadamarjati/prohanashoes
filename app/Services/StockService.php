<?php

namespace App\Services;

use App\Models\Item;
use Illuminate\Support\Facades\DB;

class StockService
{
    /** [jumlah stok, nilai persediaan] satu barang. */
    public static function position(int $itemId): array
    {
        $r = DB::table('stock_movements')->where('item_id', $itemId)
            ->selectRaw('COALESCE(SUM(qty_in - qty_out), 0) as q, COALESCE(SUM(CASE WHEN qty_in > 0 THEN amount ELSE -amount END), 0) as v')
            ->first();

        return [(float) $r->q, (float) $r->v];
    }

    public static function positions(): array
    {
        return DB::table('stock_movements')->groupBy('item_id')
            ->selectRaw('item_id, SUM(qty_in - qty_out) as q, SUM(CASE WHEN qty_in > 0 THEN amount ELSE -amount END) as v')
            ->get()->keyBy('item_id')
            ->map(fn ($r) => [(float) $r->q, (float) $r->v])->all();
    }

    public static function withStock($items)
    {
        $pos = self::positions();

        return $items->map(function ($i) use ($pos) {
            [$q, $v] = $pos[$i->id] ?? [0.0, 0.0];

            return [
                'id' => $i->id, 'code' => $i->code, 'name' => $i->name, 'type' => $i->type, 'unit' => $i->unit,
                'account_id' => $i->account_id, 'is_active' => (bool) $i->is_active,
                'stok' => $q, 'nilai' => $v, 'rata' => $q > 0.004 ? $v / $q : 0,
            ];
        })->values();
    }

    public static function in(Item $item, string $date, float $qty, float $amount, string $source, int $sid, ?string $note = null): void
    {
        DB::table('stock_movements')->insert([
            'item_id' => $item->id, 'date' => $date, 'qty_in' => $qty, 'qty_out' => 0,
            'amount' => round($amount, 2), 'source_type' => $source, 'source_id' => $sid, 'note' => $note,
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    /** Stok keluar dinilai pada harga rata-rata. Mengembalikan nilainya. */
    public static function out(Item $item, string $date, float $qty, string $source, int $sid, ?string $note = null): float
    {
        [$q, $v] = self::position($item->id);

        if ($qty > $q + 0.004) {
            throw new \RuntimeException("Stok {$item->name} tidak cukup (tersedia " . number_format($q, 2, ',', '.') . " {$item->unit}).");
        }

        $amount = abs($q - $qty) < 0.005 ? $v : round($v / $q * $qty, 2);

        DB::table('stock_movements')->insert([
            'item_id' => $item->id, 'date' => $date, 'qty_in' => 0, 'qty_out' => $qty,
            'amount' => $amount, 'source_type' => $source, 'source_id' => $sid, 'note' => $note,
            'created_at' => now(), 'updated_at' => now(),
        ]);

        return $amount;
    }

    public static function remove(string $source, int $sid): void
    {
        DB::table('stock_movements')->where('source_type', $source)->where('source_id', $sid)->delete();
    }

    /** Menolak penghapusan kalau stok barang akan menjadi minus. */
    public static function assertCanRemove(string $source, int $sid): void
    {
        $rows = DB::table('stock_movements')->where('source_type', $source)->where('source_id', $sid)
            ->groupBy('item_id')->selectRaw('item_id, SUM(qty_in - qty_out) as net')->get();

        foreach ($rows as $r) {
            [$q] = self::position($r->item_id);
            if ($q - (float) $r->net < -0.004) {
                $nama = Item::find($r->item_id)?->name;
                throw new \RuntimeException("Tidak bisa dihapus: stok {$nama} akan menjadi minus karena sudah terpakai.");
            }
        }
    }
}
