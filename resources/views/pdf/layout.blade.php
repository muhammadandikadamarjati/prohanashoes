<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>{{ $judul }}</title>
<style>
    @page { margin: 20mm 14mm 18mm 14mm; }
    body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #1B2623; }
    .kop { border-bottom: 2px solid #123B33; padding-bottom: 6px; margin-bottom: 12px; }
    .kop .nama { font-size: 15px; font-weight: bold; color: #123B33; }
    .kop .info { color: #6B7570; font-size: 9px; }
    h1 { font-size: 14px; margin: 0 0 2px; }
    .sub { color: #6B7570; margin: 0 0 10px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #F1F3EE; text-align: left; border: 1px solid #D5D9D0; padding: 4px 5px; }
    td { border: 1px solid #E3E6DE; padding: 3px 5px; vertical-align: top; }
    .r { text-align: right; } .c { text-align: center; } .b { font-weight: bold; }
    .tot td { background: #F7F8F5; font-weight: bold; }
    .grp td { background: #F1F3EE; font-weight: bold; }
    .muted { color: #6B7570; }
    .jur { margin-bottom: 8px; page-break-inside: avoid; }
    .ttd td { border: 0; text-align: center; height: 70px; vertical-align: bottom; }
</style>
</head>
<body>
<div class="kop">
    <div class="nama">{{ $perusahaan->name }}</div>
    <div class="info">{{ $perusahaan->address }}@if ($perusahaan->phone) &middot; {{ $perusahaan->phone }}@endif</div>
</div>
<h1>{{ $judul }}</h1>
<p class="sub">{{ $sub }}</p>
@yield('content')
</body>
</html>
