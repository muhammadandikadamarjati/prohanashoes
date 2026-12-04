<?php

namespace App\Services;

use App\Models\Account;
use App\Models\AssetDepreciation;
use App\Models\AuditLog;
use App\Models\FixedAsset;
use App\Models\Journal;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AssetService
{
    private static function acc(string $code): Account
    {
        return Account::where('code', $code)->first()
            ?? throw new \RuntimeException("Akun {$code} tidak ditemukan di Daftar Akun.");
    }

    public static function monthly(FixedAsset $a): float
    {
        return round(((float) $a->cost - (float) $a->salvage) / max($a->life_months, 1), 2);
    }

    public static function startMonth(FixedAsset $a): Carbon
    {
        return $a->acquired_at->copy()->startOfMonth()->addMonth();
    }

    public static function accumulated(FixedAsset $a): float
    {
        return (float) $a->depreciations()->sum('amount');
    }

    public static function acquire(array $d): FixedAsset
    {
        $aset  = self::acc('1501');
        $lawan = $d['paid_from'] === 'equity' ? self::acc('3101') : Account::findOrFail($d['paid_from']);
        $cost  = round((float) $d['cost'], 2);

        return DB::transaction(function () use ($d, $aset, $lawan, $cost) {
            $a = FixedAsset::create([
                'code' => $d['code'], 'name' => $d['name'], 'acquired_at' => $d['acquired_at'],
                'cost' => $cost, 'salvage' => $d['salvage'] ?? 0, 'life_months' => $d['life_months'],
                'paid_from' => (string) $d['paid_from'],
            ]);

            $j = Journal::create([
                'date' => $d['acquired_at'], 'number' => 'AT-' . str_pad($a->id, 6, '0', STR_PAD_LEFT),
                'description' => 'Perolehan aset ' . $a->name, 'source_type' => 'asset', 'source_id' => $a->id, 'user_id' => auth()->id(),
            ]);
            $j->lines()->createMany([
                ['account_id' => $aset->id, 'debit' => $cost, 'credit' => 0],
                ['account_id' => $lawan->id, 'debit' => 0, 'credit' => $cost],
            ]);

            return $a;
        });
    }

    /** Posting penyusutan semua bulan yang belum tercatat sampai bulan $target. */
    public static function run(Carbon $target, ?FixedAsset $only = null): array
    {
        $target = $target->copy()->startOfMonth();
        $beban  = self::acc('6104');
        $akum   = self::acc('1502');
        $assets = FixedAsset::whereNull('disposed_at')->when($only, fn ($q) => $q->where('id', $only->id))->get();
        $hasil  = ['entries' => 0, 'total' => 0.0];

        if ($assets->isEmpty()) {
            return $hasil;
        }

        DB::transaction(function () use ($assets, $target, $beban, $akum, &$hasil) {
            $month = $assets->map(fn ($a) => self::startMonth($a))->sortBy(fn ($c) => $c->timestamp)->first()->copy();

            while ($month->lte($target)) {
                $total = 0.0;
                $n = 0;

                foreach ($assets as $a) {
                    if ($month->lt(self::startMonth($a))) {
                        continue;
                    }
                    if ($a->depreciations()->where('period', $month->toDateString())->exists()) {
                        continue;
                    }

                    $sisa = round((float) $a->cost - (float) $a->salvage - self::accumulated($a), 2);
                    if ($sisa <= 0.004) {
                        continue;
                    }

                    $ke  = $a->depreciations()->count() + 1;
                    $amt = $ke >= $a->life_months ? $sisa : min(self::monthly($a), $sisa);

                    AssetDepreciation::create(['fixed_asset_id' => $a->id, 'period' => $month->toDateString(), 'amount' => $amt]);
                    $total += $amt;
                    $n++;
                }

                if ($total > 0) {
                    $total = round($total, 2);
                    $tgl   = $month->copy()->endOfMonth();
                    if ($tgl->gt(today())) {
                        $tgl = today();
                    }

                    $j = Journal::firstOrCreate(
                        ['source_type' => 'depreciation', 'source_id' => (int) $month->format('Ym')],
                        ['date' => $tgl->toDateString(), 'number' => 'PY-' . $month->format('Ym'),
                         'description' => 'Penyusutan ' . $month->format('m/Y'), 'user_id' => auth()->id()]
                    );
                    $j->lines()->createMany([
                        ['account_id' => $beban->id, 'debit' => $total, 'credit' => 0],
                        ['account_id' => $akum->id, 'debit' => 0, 'credit' => $total],
                    ]);

                    AuditLog::create([
                        'user_id' => auth()->id(), 'action' => 'created', 'auditable_type' => Journal::class, 'auditable_id' => $j->id,
                        'new_values' => ['periode' => $month->format('Y-m'), 'jumlah_aset' => $n, 'total' => $total],
                    ]);

                    $hasil['entries'] += $n;
                    $hasil['total'] += $total;
                }

                $month->addMonth();
            }
        });

        return $hasil;
    }

    /** Hapus penyusutan satu bulan. Hanya bulan terakhir yang boleh dihapus. */
    public static function undo(string $ym): void
    {
        $month = Carbon::createFromFormat('Y-m-d', $ym . '-01')->startOfMonth();
        $last  = AssetDepreciation::max('period');

        if (! $last || Carbon::parse($last)->startOfMonth()->toDateString() !== $month->toDateString()) {
            throw new \RuntimeException('Hanya penyusutan bulan terakhir yang bisa dihapus.');
        }

        DB::transaction(function () use ($month) {
            AssetDepreciation::where('period', $month->toDateString())->delete();

            Journal::where('source_type', 'depreciation')->where('source_id', (int) $month->format('Ym'))->get()->each(function ($j) {
                AuditLog::create([
                    'user_id' => auth()->id(), 'action' => 'deleted', 'auditable_type' => Journal::class, 'auditable_id' => $j->id,
                    'old_values' => ['number' => $j->number, 'description' => $j->description],
                ]);
                $j->delete();
            });
        });
    }

    /** Aset dilepas (rusak, hilang, dibuang): sisa nilai buku menjadi beban. */
    public static function dispose(FixedAsset $a, string $date): void
    {
        $d = Carbon::parse($date);

        if ($d->lt($a->acquired_at)) {
            throw new \RuntimeException('Tanggal pelepasan tidak boleh sebelum tanggal perolehan.');
        }

        $mulai = $d->copy()->startOfMonth();
        if ($a->depreciations()->where('period', '>=', $mulai->toDateString())->exists()) {
            throw new \RuntimeException('Sudah ada penyusutan sampai bulan pelepasan. Hapus dulu penyusutan bulan ' . $mulai->format('m/Y') . '.');
        }

        $aset = self::acc('1501');
        $akum = self::acc('1502');
        $rugi = self::acc('6199');

        DB::transaction(function () use ($a, $d, $mulai, $aset, $akum, $rugi) {
            self::run($mulai->copy()->subMonth(), $a);

            $cost = round((float) $a->cost, 2);
            $acc  = round(self::accumulated($a), 2);
            $buku = round($cost - $acc, 2);

            $baris = [['account_id' => $aset->id, 'debit' => 0, 'credit' => $cost]];
            if ($acc > 0) {
                $baris[] = ['account_id' => $akum->id, 'debit' => $acc, 'credit' => 0];
            }
            if ($buku > 0.004) {
                $baris[] = ['account_id' => $rugi->id, 'debit' => $buku, 'credit' => 0];
            }

            $j = Journal::create([
                'date' => $d->toDateString(), 'number' => 'AP-' . str_pad($a->id, 6, '0', STR_PAD_LEFT),
                'description' => 'Pelepasan aset ' . $a->name, 'source_type' => 'asset_out', 'source_id' => $a->id, 'user_id' => auth()->id(),
            ]);
            $j->lines()->createMany($baris);

            $a->update(['disposed_at' => $d->toDateString()]);
        });
    }
}
