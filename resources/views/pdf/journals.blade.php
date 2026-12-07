@extends('pdf.layout')
@section('content')
@forelse ($journals as $j)
    <table class="jur">
        <tr class="grp"><td colspan="3">{{ $j->number }} &nbsp;&middot;&nbsp; {{ $tgl($j->date) }} &nbsp;&middot;&nbsp; {{ $j->description }}</td></tr>
        @foreach ($j->lines->sortByDesc('debit') as $l)
            <tr>
                <td style="{{ $l->credit > 0 ? 'padding-left:16px' : '' }}">{{ $l->account->code }} {{ $l->account->name }}</td>
                <td class="r" style="width:90px">{{ $n($l->debit) }}</td>
                <td class="r" style="width:90px">{{ $n($l->credit) }}</td>
            </tr>
        @endforeach
    </table>
@empty
    <p class="muted">Tidak ada jurnal pada periode ini.</p>
@endforelse
@if ($terpotong)<p class="muted">Hanya 1.000 jurnal pertama yang ditampilkan. Persempit rentang tanggal untuk melihat sisanya.</p>@endif
@endsection
