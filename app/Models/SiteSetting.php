<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteSetting extends Model
{
    public $timestamps = false;

    protected $fillable = ['key', 'value'];

    const THEMES = [
        'pinus'  => ['label' => 'Hijau pinus',    'sp' => '#123B33', 'sa' => '#C79A3B', 'sb' => '#F6F5F1', 'si' => '#1B2623', 'sm' => '#6B7570'],
        'kulit'  => ['label' => 'Cokelat kulit',  'sp' => '#4A2C1D', 'sa' => '#D9A441', 'sb' => '#F8F4EE', 'si' => '#2A1D16', 'sm' => '#7A6E66'],
        'malam'  => ['label' => 'Biru malam',     'sp' => '#14284B', 'sa' => '#F2A541', 'sb' => '#F4F6FA', 'si' => '#16213A', 'sm' => '#667085'],
        'arang'  => ['label' => 'Hitam klasik',   'sp' => '#1A1A1A', 'sa' => '#C79A3B', 'sb' => '#F5F5F3', 'si' => '#1A1A1A', 'sm' => '#6E6E6A'],
    ];

    const DEFAULTS = [
        'theme' => 'pinus', 'hero_subtitle' => '', 'hero_image' => '', 'rating' => '', 'rating_note' => '',
        'cta_text' => 'Lihat produk', 'wa_text' => 'Pesan lewat WhatsApp', 'wa_template' => 'Halo, saya mau pesan {produk}.',
        'show_about' => '1', 'show_products' => '1', 'show_contact' => '1', 'home_products' => '6',
    ];

    /** Semua pengaturan + palet warna. Aman dipanggil walau tabel belum ada. */
    public static function values(): array
    {
        try {
            $db = static::query()->pluck('value', 'key')->all();
        } catch (\Throwable $e) {
            $db = [];
        }

        $v = array_merge(self::DEFAULTS, array_filter($db, fn ($x) => $x !== null));
        foreach (['show_about', 'show_products', 'show_contact'] as $k) {
            $v[$k] = $v[$k] === '1';
        }
        $v['home_products'] = (int) $v['home_products'];
        $v['palette'] = self::THEMES[$v['theme']] ?? self::THEMES['pinus'];

        return $v;
    }
}
