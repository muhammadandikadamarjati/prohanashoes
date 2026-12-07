<?php

namespace App\Support;

class Terbilang
{
    public static function make(int|float $angka): string
    {
        $n = (int) round($angka);
        if ($n === 0) {
            return 'nol';
        }
        $s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
        $f = function (int $x) use (&$f, $s): string {
            if ($x < 12) return $s[$x];
            if ($x < 20) return $s[$x - 10] . ' belas';
            if ($x < 100) return $s[intdiv($x, 10)] . ' puluh' . ($x % 10 ? ' ' . $s[$x % 10] : '');
            if ($x < 200) return 'seratus' . ($x - 100 ? ' ' . $f($x - 100) : '');
            if ($x < 1000) return $s[intdiv($x, 100)] . ' ratus' . ($x % 100 ? ' ' . $f($x % 100) : '');
            if ($x < 2000) return 'seribu' . ($x - 1000 ? ' ' . $f($x - 1000) : '');
            if ($x < 1000000) return $f(intdiv($x, 1000)) . ' ribu' . ($x % 1000 ? ' ' . $f($x % 1000) : '');
            if ($x < 1000000000) return $f(intdiv($x, 1000000)) . ' juta' . ($x % 1000000 ? ' ' . $f($x % 1000000) : '');
            if ($x < 1000000000000) return $f(intdiv($x, 1000000000)) . ' miliar' . ($x % 1000000000 ? ' ' . $f($x % 1000000000) : '');
            return $f(intdiv($x, 1000000000000)) . ' triliun' . ($x % 1000000000000 ? ' ' . $f($x % 1000000000000) : '');
        };

        return trim($f($n));
    }
}
