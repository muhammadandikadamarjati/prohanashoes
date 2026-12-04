<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\AssetDepreciation;
use App\Models\FixedAsset;
use App\Models\Journal;
use App\Services\AssetService;
use App\Support\Ledger;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class AssetController extends Controller
{
    private function row(FixedAsset $a): array
    {
        $acc  = (float) ($a->accumulated ?? 0);
        $sisa = (float) $a->cost - (float) $a->salvage - $acc;

        return [
            'id' => $a->id, 'code' => $a->code, 'name' => $a->name,
            'acquired_at' => $a->acquired_at->toDateString(),
            'disposed_at' => $a->disposed_at?->toDateString(),
            'cost' => (float) $a->cost, 'salvage' => (float) $a->salvage, 'life_months' => $a->life_months,
            'monthly' => AssetService::monthly($a), 'accumulated' => $acc,
            'book' => $a->disposed_at ? 0.0 : round((float) $a->cost - $acc, 2),
            'status' => $a->disposed_at ? 'disposed' : ($sisa <= 0.004 ? 'full' : 'active'),
            'can_delete' => ! $a->disposed_at && ($a->dep_count ?? 0) == 0,
        ];
    }

    public function index()
    {
        $assets = FixedAsset::withSum('depreciations as accumulated', 'amount')->withCount('depreciations as dep_count')
            ->orderBy('acquired_at')->orderBy('id')->get()->map(fn ($a) => $this->row($a))->values();
        $aktif = $assets->where('status', '!=', 'disposed');

        $months = AssetDepreciation::selectRaw('period, SUM(amount) as total, COUNT(*) as jumlah')
            ->groupBy('period')->orderByDesc('period')->take(12)->get()
            ->map(fn ($m) => ['ym' => Carbon::parse($m->period)->format('Y-m'), 'total' => (float) $m->total, 'jumlah' => (int) $m->jumlah])->values();

        return Inertia::render('Assets/Index', [
            'assets'       => $assets,
            'summary'      => ['cost' => $aktif->sum('cost'), 'accumulated' => $aktif->sum('accumulated'), 'book' => $aktif->sum('book')],
            'months'       => $months,
            'cashAccounts' => Account::where('is_cash', true)->where('is_active', true)->orderBy('code')->get(['id', 'code', 'name']),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'code'        => ['required', 'string', 'max:30', 'unique:fixed_assets,code'],
            'name'        => ['required', 'string', 'max:120'],
            'acquired_at' => ['required', 'date', 'before_or_equal:today'],
            'cost'        => ['required', 'numeric', 'min:1', 'max:999999999999'],
            'salvage'     => ['nullable', 'numeric', 'min:0', 'lt:cost'],
            'life_months' => ['required', 'integer', 'min:1', 'max:600'],
            'paid_from'   => ['required', function ($attr, $v, $fail) {
                if ($v !== 'equity' && ! Account::where('id', $v)->where('is_cash', true)->where('is_active', true)->exists()) {
                    $fail('Sumber dana tidak valid.');
                }
            }],
        ], [
            'acquired_at.before_or_equal' => 'Tanggal perolehan tidak boleh di masa depan.',
            'salvage.lt'                  => 'Nilai sisa harus lebih kecil dari harga perolehan.',
            'life_months.required'        => 'Umur ekonomis (bulan) wajib diisi.',
        ]);

        if ($data['paid_from'] !== 'equity') {
            $row   = Ledger::balances('1900-01-01', '9999-12-31')->firstWhere('id', (int) $data['paid_from']);
            $saldo = (float) ($row->saldo ?? 0);
            if ($saldo + 0.004 < (float) $data['cost']) {
                return back()->withErrors(['cost' => 'Saldo rekening tidak cukup (tersedia Rp ' . number_format($saldo, 0, ',', '.') . ').']);
            }
        }

        try {
            AssetService::acquire($data);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['cost' => $e->getMessage()]);
        }

        return back()->with('success', 'Aset ditambahkan.');
    }

    public function update(Request $request, FixedAsset $asset)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', Rule::unique('fixed_assets', 'code')->ignore($asset->id)],
            'name' => ['required', 'string', 'max:120'],
        ]);

        $asset->update($data);

        return back()->with('success', 'Aset diperbarui.');
    }

    public function destroy(FixedAsset $asset)
    {
        if ($asset->disposed_at || $asset->depreciations()->exists()) {
            return back()->withErrors(['delete' => 'Aset yang sudah disusutkan atau dilepas tidak bisa dihapus.']);
        }

        Journal::where('source_type', 'asset')->where('source_id', $asset->id)->delete();
        $asset->delete();

        return back()->with('success', 'Aset dihapus.');
    }

    public function depreciate(Request $request)
    {
        $data   = $request->validate(['month' => ['required', 'date_format:Y-m']]);
        $target = Carbon::createFromFormat('Y-m-d', $data['month'] . '-01')->startOfMonth();

        if ($target->gt(now()->startOfMonth())) {
            return back()->withErrors(['month' => 'Penyusutan tidak bisa dihitung untuk bulan yang belum tiba.']);
        }

        try {
            $r = AssetService::run($target);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['month' => $e->getMessage()]);
        }

        if ($r['entries'] === 0) {
            return back()->withErrors(['month' => 'Tidak ada penyusutan baru. Semua aset sudah disusutkan sampai bulan itu.']);
        }

        return back()->with('success', "Penyusutan dicatat ({$r['entries']} entri).");
    }

    public function undo(string $month)
    {
        try {
            AssetService::undo($month);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['delete' => $e->getMessage()]);
        }

        return back()->with('success', 'Penyusutan dihapus.');
    }

    public function dispose(Request $request, FixedAsset $asset)
    {
        abort_if($asset->disposed_at, 404);

        $data = $request->validate(['date' => ['required', 'date', 'before_or_equal:today']]);

        try {
            AssetService::dispose($asset, $data['date']);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['date' => $e->getMessage()]);
        }

        return back()->with('success', 'Aset dilepas.');
    }
}
