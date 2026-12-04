<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #222; }
        h1 { font-size: 16px; margin: 0; }
        .muted { color: #666; margin: 2px 0 14px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #f1f5f9; text-align: left; }
        th, td { border: 1px solid #cbd5e1; padding: 5px 6px; }
        .r { text-align: right; }
        .in { color: #15803d; }
        .out { color: #b91c1c; }
        .sum td { font-weight: bold; background: #f8fafc; }
    </style>
</head>
<body>
    <h1>Laporan Kas - Sepatu Rohana</h1>
    <p class="muted">
        Periode {{ \Carbon\Carbon::parse($f['from'])->format('d/m/Y') }}
        s/d {{ \Carbon\Carbon::parse($f['to'])->format('d/m/Y') }}
        | Dicetak {{ now()->format('d/m/Y H:i') }}
    </p>

    <table>
        <thead>
            <tr>
                <th>Tanggal</th><th>Kategori</th><th>Keterangan</th>
                <th class="r">Masuk (Rp)</th><th class="r">Keluar (Rp)</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($rows as $t)
                <tr>
                    <td>{{ $t->transaction_date->format('d/m/Y') }}</td>
                    <td>{{ $t->category?->name }}</td>
                    <td>{{ $t->description }}</td>
                    <td class="r in">{{ $t->type === 'in' ? number_format($t->amount, 0, ',', '.') : '' }}</td>
                    <td class="r out">{{ $t->type === 'out' ? number_format($t->amount, 0, ',', '.') : '' }}</td>
                </tr>
            @empty
                <tr><td colspan="5" style="text-align:center">Tidak ada transaksi pada periode ini.</td></tr>
            @endforelse
        </tbody>
        <tfoot>
            <tr class="sum">
                <td colspan="3" class="r">Total</td>
                <td class="r">{{ number_format($masuk, 0, ',', '.') }}</td>
                <td class="r">{{ number_format($keluar, 0, ',', '.') }}</td>
            </tr>
            <tr class="sum">
                <td colspan="3" class="r">Selisih (Masuk - Keluar)</td>
                <td colspan="2" class="r">Rp {{ number_format($masuk - $keluar, 0, ',', '.') }}</td>
            </tr>
        </tfoot>
    </table>
</body>
</html>
