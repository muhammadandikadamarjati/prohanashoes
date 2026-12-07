@extends('pdf.layout')
@section('content')
@if ($tab === 'laba')
<table>
    <tr class="grp"><td colspan="2">Pendapatan</td></tr>
    @foreach ($lr['pendapatan'] as $r)<tr><td>{{ $r['code'] }} {{ $r['name'] }}</td><td class="r">{{ $n($r['saldo']) }}</td></tr>@endforeach
    <tr class="tot"><td>Total pendapatan</td><td class="r">{{ $n($lr['total_pendapatan']) }}</td></tr>
    <tr class="grp"><td colspan="2">Harga pokok penjualan</td></tr>
    @foreach ($lr['hpp'] as $r)<tr><td>{{ $r['code'] }} {{ $r['name'] }}</td><td class="r">{{ $n($r['saldo']) }}</td></tr>@endforeach
    <tr class="tot"><td>Laba kotor</td><td class="r">{{ $n($lr['laba_kotor']) }}</td></tr>
    <tr class="grp"><td colspan="2">Beban</td></tr>
    @foreach ($lr['beban'] as $r)<tr><td>{{ $r['code'] }} {{ $r['name'] }}</td><td class="r">{{ $n($r['saldo']) }}</td></tr>@endforeach
    <tr class="tot"><td>Total beban</td><td class="r">{{ $n($lr['total_beban']) }}</td></tr>
    <tr class="tot"><td>{{ $lr['laba_bersih'] < 0 ? 'Rugi bersih' : 'Laba bersih' }}</td><td class="r">{{ $n($lr['laba_bersih']) }}</td></tr>
</table>
@elseif ($tab === 'neraca')
<table>
    <tr class="grp"><td colspan="2">Aset</td></tr>
    @foreach ($neraca['aset'] as $r)<tr><td>{{ $r['code'] }} {{ $r['name'] }}</td><td class="r">{{ $n($r['saldo']) }}</td></tr>@endforeach
    <tr class="tot"><td>Total aset</td><td class="r">{{ $n($neraca['total_aset']) }}</td></tr>
    <tr class="grp"><td colspan="2">Kewajiban</td></tr>
    @foreach ($neraca['kewajiban'] as $r)<tr><td>{{ $r['code'] }} {{ $r['name'] }}</td><td class="r">{{ $n($r['saldo']) }}</td></tr>@endforeach
    <tr class="grp"><td colspan="2">Modal</td></tr>
    @foreach ($neraca['modal'] as $r)<tr><td>{{ $r['code'] }} {{ $r['name'] }}</td><td class="r">{{ $n($r['saldo']) }}</td></tr>@endforeach
    <tr><td>Laba (rugi) berjalan</td><td class="r">{{ $n($neraca['laba_berjalan']) }}</td></tr>
    <tr class="tot"><td>Total kewajiban dan modal</td><td class="r">{{ $n($neraca['total_pasiva']) }}</td></tr>
</table>
<p class="muted">{{ $neraca['seimbang'] ? 'Neraca seimbang.' : 'Neraca tidak seimbang. Periksa jurnal yang dibuat manual.' }}</p>
@else
<table>
    <thead><tr><th>Akun</th><th class="r">Debit</th><th class="r">Kredit</th></tr></thead>
    <tbody>@foreach ($trial['rows'] as $r)<tr><td>{{ $r['code'] }} {{ $r['name'] }}</td><td class="r">{{ $n($r['debit']) }}</td><td class="r">{{ $n($r['credit']) }}</td></tr>@endforeach</tbody>
    <tfoot><tr class="tot"><td>Total</td><td class="r">{{ $n($trial['debit']) }}</td><td class="r">{{ $n($trial['credit']) }}</td></tr></tfoot>
</table>
@endif
@endsection
