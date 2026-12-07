@extends('pdf.layout')
@section('content')
<table>
    <thead><tr><th>Tanggal</th><th>Nomor</th><th>Keterangan</th><th class="r">Debit</th><th class="r">Kredit</th><th class="r">Saldo</th></tr></thead>
    <tbody>
        <tr><td colspan="5" class="muted">Saldo awal sebelum {{ $tgl($from) }}</td><td class="r">{{ $n($opening) }}</td></tr>
        @foreach ($rows as $r)
            <tr><td>{{ $tgl($r['date']) }}</td><td>{{ $r['number'] }}</td><td>{{ $r['description'] }}</td>
                <td class="r">{{ $n($r['debit']) }}</td><td class="r">{{ $n($r['credit']) }}</td><td class="r">{{ $n($r['saldo']) }}</td></tr>
        @endforeach
        @if (count($rows) === 0)<tr><td colspan="6" class="c muted">Tidak ada mutasi pada periode ini.</td></tr>@endif
    </tbody>
    <tfoot><tr class="tot"><td colspan="3">Total dan saldo akhir</td><td class="r">{{ $n($totals['debit']) }}</td><td class="r">{{ $n($totals['credit']) }}</td><td class="r">{{ $n($closing) }}</td></tr></tfoot>
</table>
@endsection
