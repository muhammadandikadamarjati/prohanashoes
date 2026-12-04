<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Item;
use App\Models\Journal;
use App\Models\Production;
use App\Services\StockService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ProductionController extends Controller
{
    public function index()
    {
        $productions = Production::with('item:id,name,unit')->orderByDesc('date')->orderByDesc('id')
            ->paginate(10)->through(function ($p) {
                $bahan = DB::table('stock_movements as m')->join('items as i', 'i.id', '=', 'm.item_id')
                    ->where('m.source_type', 'production')->where('m.source_id', $p->id)->where('m.qty_out', '>', 0)
                    ->get(['i.name', 'i.unit', 'm.qty_out', 'm.amount']);

                return [
                    'id' => $p->id, 'number' => $p->number, 'date' => $p->date->toDateString(), 'note' => $p->note,
                    'item' => $p->item?->name, 'unit' => $p->item?->unit, 'qty' => (float) $p->qty,
                    'total_cost' => (float) $p->total_cost,
                    'unit_cost' => $p->qty > 0 ? (float) $p->total_cost / (float) $p->qty : 0,
                    'bahan' => $bahan->map(fn ($b) => ['name' => $b->name, 'unit' => $b->unit, 'qty' => (float) $b->qty_out, 'amount' => (float) $b->amount])->values(),
                ];
            });

        return Inertia::render('Production/Index', [
            'productions' => $productions,
            'items'       => StockService::withStock(Item::where('is_active', true)->orderBy('name')->get()),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'date'               => ['required', 'date'],
            'item_id'            => ['required', 'exists:items,id'],
            'qty'                => ['required', 'numeric', 'min:0.01', 'max:1000000'],
            'note'               => ['nullable', 'string', 'max:150'],
            'lines'              => ['required', 'array', 'min:1', 'max:30'],
            'lines.*.item_id'    => ['required', 'exists:items,id', 'different:item_id', 'distinct'],
            'lines.*.qty'        => ['required', 'numeric', 'min:0.01', 'max:1000000'],
        ], [
            'lines.*.item_id.required'  => 'Setiap baris bahan harus memilih barang.',
            'lines.*.item_id.different' => 'Bahan tidak boleh sama dengan barang yang diproduksi.',
            'lines.*.item_id.distinct'  => 'Satu bahan hanya boleh muncul sekali.',
            'lines.*.qty.required'      => 'Jumlah bahan wajib diisi.',
        ]);

        $hasil = Item::findOrFail($data['item_id']);
        $qty   = (float) $data['qty'];

        try {
            DB::transaction(function () use ($data, $hasil, $qty) {
                $p   = Production::create(['date' => $data['date'], 'item_id' => $hasil->id, 'qty' => $qty, 'total_cost' => 0, 'note' => $data['note'] ?? null, 'user_id' => auth()->id()]);
                $num = 'PR-' . str_pad($p->id, 6, '0', STR_PAD_LEFT);
                DB::table('productions')->where('id', $p->id)->update(['number' => $num]);

                $biaya = 0.0;
                $kredit = [];
                foreach ($data['lines'] as $l) {
                    $bahan = Item::findOrFail($l['item_id']);
                    $amt   = StockService::out($bahan, $data['date'], (float) $l['qty'], 'production', $p->id, $num);
                    $biaya += $amt;
                    $kredit[$bahan->account_id] = ($kredit[$bahan->account_id] ?? 0) + $amt;
                }
                $biaya = round($biaya, 2);

                if ($biaya <= 0) {
                    throw new \RuntimeException('Nilai bahan 0. Isi stok awal bahan lebih dulu dengan harga per satuan.');
                }

                StockService::in($hasil, $data['date'], $qty, $biaya, 'production', $p->id, $num);
                $p->update(['total_cost' => $biaya]);

                $j = Journal::create([
                    'date' => $data['date'], 'number' => $num, 'description' => 'Produksi ' . $hasil->name . ' ' . $qty . ' ' . $hasil->unit,
                    'source_type' => 'production', 'source_id' => $p->id, 'user_id' => auth()->id(),
                ]);
                $j->lines()->createMany([
                    ['account_id' => $hasil->account_id, 'debit' => $biaya, 'credit' => 0],
                    ...collect($kredit)->map(fn ($amt, $acc) => ['account_id' => $acc, 'debit' => 0, 'credit' => round($amt, 2)])->values()->all(),
                ]);

                AuditLog::create([
                    'user_id' => auth()->id(), 'action' => 'created', 'auditable_type' => Production::class, 'auditable_id' => $p->id,
                    'new_values' => ['number' => $num, 'barang' => $hasil->name, 'jumlah' => $qty, 'biaya' => $biaya],
                ]);
            });
        } catch (\RuntimeException $e) {
            return back()->withErrors(['lines' => $e->getMessage()]);
        }

        return back()->with('success', 'Produksi dicatat.');
    }

    public function destroy(Production $production)
    {
        try {
            DB::transaction(function () use ($production) {
                StockService::assertCanRemove('production', $production->id);
                AuditLog::create([
                    'user_id' => auth()->id(), 'action' => 'deleted', 'auditable_type' => Production::class, 'auditable_id' => $production->id,
                    'old_values' => ['number' => $production->number, 'biaya' => (float) $production->total_cost],
                ]);
                StockService::remove('production', $production->id);
                Journal::where('source_type', 'production')->where('source_id', $production->id)->delete();
                $production->delete();
            });
        } catch (\RuntimeException $e) {
            return back()->withErrors(['delete' => $e->getMessage()]);
        }

        return back()->with('success', 'Produksi dihapus.');
    }
}
