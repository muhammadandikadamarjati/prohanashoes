@extends('pdf.layout')
@section('content')
<table style="margin-bottom:14px">
    <tr><td style="width:30%" class="muted">Nomor</td><td class="b">{{ $nomor }}</td></tr>
    <tr><td class="muted">Tanggal</td><td>{{ $tgl($t->transaction_date) }}</td></tr>
    <tr><td class="muted">Rekening</td><td>{{ $rek }}</td></tr>
    <tr><td class="muted">Kategori</td><td>{{ $t->category?->name }}</td></tr>
    <tr><td class="muted">{{ $in ? 'Diterima dari / keterangan' : 'Dibayarkan untuk / keterangan' }}</td><td>{{ $t->description }}</td></tr>
    <tr><td class="muted">Jumlah</td><td class="b" style="font-size:13px">Rp {{ $n($t->amount) }}</td></tr>
    <tr><td class="muted">Terbilang</td><td><i>{{ $terbilang }}</i></td></tr>
</table>
<p class="b">Jurnal</p>
<table>
    <thead><tr><th>Akun</th><th class="r" style="width:90px">Debit</th><th class="r" style="width:90px">Kredit</th></tr></thead>
    <tr><td>{{ $debit }}</td><td class="r">{{ $n($t->amount) }}</td><td class="r">-</td></tr>
    <tr><td style="padding-left:16px">{{ $kredit }}</td><td class="r">-</td><td class="r">{{ $n($t->amount) }}</td></tr>
</table>
<table class="ttd" style="margin-top:20px">
    <tr><td>Dibuat oleh<br><br>(................)</td><td>Disetujui<br><br>(................)</td><td>{{ $in ? 'Pemberi' : 'Penerima' }}<br><br>(................)</td></tr>
</table>
@endsection
