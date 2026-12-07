@extends('pdf.layout')
@section('content')
<table style="margin-bottom:12px">
    <tr><td style="width:22%" class="muted">Nomor</td><td class="b">{{ $inv->number }}</td><td style="width:22%" class="muted">Tanggal</td><td>{{ $tgl($inv->date) }}</td></tr>
    <tr><td class="muted">{{ $inv->kind === 'sales' ? 'Pelanggan' : 'Pemasok' }}</td><td>{{ $inv->contact?->name }}</td><td class="muted">Jatuh tempo</td><td>{{ $inv->due_date ? $tgl($inv->due_date) : '-' }}</td></tr>
    @if ($inv->description)<tr><td class="muted">Catatan</td><td colspan="3">{{ $inv->description }}</td></tr>@endif
</table>
<table>
    <thead><tr><th>Uraian</th><th class="r">Jumlah</th><th class="r">Harga</th><th class="r">Subtotal</th></tr></thead>
    <tbody>
        @foreach ($inv->lines as $l)
            <tr><td>{{ $l->description }}</td><td class="r">{{ rtrim(rtrim(number_format($l->qty, 2, ',', '.'), '0'), ',') }}</td><td class="r">{{ $n($l->price) }}</td><td class="r">{{ $n($l->amount) }}</td></tr>
        @endforeach
    </tbody>
    <tfoot>
        <tr class="tot"><td colspan="3" class="r">Total</td><td class="r">{{ $n($inv->total) }}</td></tr>
        <tr><td colspan="3" class="r">Sudah dibayar</td><td class="r">{{ $n($paid) }}</td></tr>
        <tr class="tot"><td colspan="3" class="r">Sisa tagihan</td><td class="r">{{ $n($sisa) }}</td></tr>
    </tfoot>
</table>
<p><i>Terbilang: {{ $terbilang }}</i></p>
@if ($inv->payments->count())
    <p class="b">Pembayaran</p>
    <table>
        @foreach ($inv->payments->sortBy('date') as $p)
            <tr><td>{{ $tgl($p->date) }}</td><td>{{ $p->number }} &middot; {{ $p->cashAccount?->name }}</td><td class="r">{{ $n($p->amount) }}</td></tr>
        @endforeach
    </table>
@endif
@endsection
