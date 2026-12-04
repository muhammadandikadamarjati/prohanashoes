<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\AuditLog;
use App\Models\Item;
use App\Models\Journal;
use App\Services\StockService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ItemController extends Controller
{
    private function rules(?Item $i = null): array
    {
        return [
            'code'      => ['required', 'string', 'max:30', Rule::unique('items', 'code')->ignore($i?->id)],
            'name'      => ['required', 'string', 'max:120'],
            'type'      => ['required', Rule::in(['material', 'finished'])],
            'unit'      => ['required', 'string', 'max:20'],
            'is_active' => ['boolean'],
        ];
    }

    private function accountFor(string $type): int
    {
        $code = $type === 'material' ? '1301' : '1302';

        return Account::where('code', $code)->value('id')
            ?? throw new \RuntimeException("Akun {$code} tidak ditemukan di Daftar Akun.");
    }

    private function hasMovement(Item $i): bool
    {
        return DB::table('stock_movements')->where('item_id', $i->id)->exists();
    }

    public function index()
    {
        $items = StockService::withStock(Item::orderBy('type')->orderBy('name')->get());

        $recent = Journal::where('source_type', 'stock')->withSum('lines as total', 'debit')
            ->orderByDesc('date')->orderByDesc('id')->take(10)->get();

        return Inertia::render('Items/Index', ['items' => $items, 'total' => $items->sum('nilai'), 'recent' => $recent]);
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());

        try {
            Item::create([...$data, 'account_id' => $this->accountFor($data['type'])]);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['code' => $e->getMessage()]);
        }

        return back()->with('success', 'Barang ditambahkan.');
    }

    public function update(Request $request, Item $item)
    {
        $data = $request->validate($this->rules($item));

        if ($data['type'] !== $item->type) {
            if ($this->hasMovement($item)) {
                return back()->withErrors(['type' => 'Jenis barang tidak bisa diubah karena sudah punya mutasi stok.']);
            }
            try {
                $data['account_id'] = $this->accountFor($data['type']);
            } catch (\RuntimeException $e) {
                return back()->withErrors(['type' => $e->getMessage()]);
            }
        }

        $item->update($data);

        return back()->with('success', 'Barang diperbarui.');
    }

    public function destroy(Item $item)
    {
        if ($this->hasMovement($item) || DB::table('invoice_lines')->where('item_id', $item->id)->exists()) {
            return back()->withErrors(['delete' => "Barang \"{$item->name}\" sudah dipakai dan tidak bisa dihapus. Nonaktifkan saja."]);
        }

        $item->delete();

        return back()->with('success', 'Barang dihapus.');
    }

    /** Stok awal, penambahan, atau pengurangan (rusak / selisih). */
    public function adjust(Request $request)
    {
        $data = $request->validate([
            'item_id'   => ['required', 'exists:items,id'],
            'direction' => ['required', Rule::in(['in', 'out'])],
            'qty'       => ['required', 'numeric', 'min:0.01', 'max:1000000'],
            'unit_cost' => ['exclude_unless:direction,in', 'required', 'numeric', 'min:0.01', 'max:999999999'],
            'date'      => ['required', 'date'],
            'note'      => ['nullable', 'string', 'max:150'],
        ], ['unit_cost.required' => 'Harga per satuan wajib diisi.', 'unit_cost.min' => 'Harga per satuan harus lebih dari 0.']);

        $item = Item::findOrFail($data['item_id']);
        $in   = $data['direction'] === 'in';
        $qty  = (float) $data['qty'];

        try {
            DB::transaction(function () use ($data, $item, $in, $qty) {
                $lawan = Account::where('code', $in ? '3101' : '6199')->first()
                    ?? throw new \RuntimeException('Akun ' . ($in ? '3101 Modal Pemilik' : '6199 Beban Lain-lain') . ' tidak ditemukan.');

                $j = Journal::create([
                    'date' => $data['date'], 'number' => 'TMP-' . uniqid(), 'source_type' => 'stock',
                    'description' => ($in ? 'Stok masuk ' : 'Stok keluar ') . $item->name . ($data['note'] ? ' - ' . $data['note'] : ''),
                    'user_id' => auth()->id(),
                ]);
                $j->update(['number' => 'SA-' . str_pad($j->id, 6, '0', STR_PAD_LEFT), 'source_id' => $j->id]);

                if ($in) {
                    $amt = round($qty * (float) $data['unit_cost'], 2);
                    StockService::in($item, $data['date'], $qty, $amt, 'stock', $j->id, $data['note'] ?? null);
                    $baris = [['account_id' => $item->account_id, 'debit' => $amt, 'credit' => 0], ['account_id' => $lawan->id, 'debit' => 0, 'credit' => $amt]];
                } else {
                    $amt = StockService::out($item, $data['date'], $qty, 'stock', $j->id, $data['note'] ?? null);
                    $baris = [['account_id' => $lawan->id, 'debit' => $amt, 'credit' => 0], ['account_id' => $item->account_id, 'debit' => 0, 'credit' => $amt]];
                }

                if ($amt <= 0) {
                    throw new \RuntimeException('Nilai stok 0, tidak ada yang bisa dijurnal.');
                }

                $j->lines()->createMany($baris);

                AuditLog::create([
                    'user_id' => auth()->id(), 'action' => 'created', 'auditable_type' => Journal::class, 'auditable_id' => $j->id,
                    'new_values' => ['number' => $j->number, 'barang' => $item->name, 'jumlah' => $qty, 'arah' => $in ? 'masuk' : 'keluar', 'nilai' => $amt],
                ]);
            });
        } catch (\RuntimeException $e) {
            return back()->withErrors(['qty' => $e->getMessage()]);
        }

        return back()->with('success', 'Stok dicatat.');
    }

    public function destroyAdjustment(Journal $journal)
    {
        abort_unless($journal->source_type === 'stock', 404);

        try {
            DB::transaction(function () use ($journal) {
                StockService::assertCanRemove('stock', $journal->id);
                AuditLog::create([
                    'user_id' => auth()->id(), 'action' => 'deleted', 'auditable_type' => Journal::class, 'auditable_id' => $journal->id,
                    'old_values' => ['number' => $journal->number, 'description' => $journal->description],
                ]);
                StockService::remove('stock', $journal->id);
                $journal->delete();
            });
        } catch (\RuntimeException $e) {
            return back()->withErrors(['delete' => $e->getMessage()]);
        }

        return back()->with('success', 'Penyesuaian dihapus.');
    }
}
