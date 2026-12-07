<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\SiteSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class SiteSettingController extends Controller
{
    public function edit()
    {
        $v = SiteSetting::values();
        unset($v['palette']);

        return Inertia::render('Site/Edit', ['settings' => $v, 'themes' => SiteSetting::THEMES]);
    }

    private function decode(?string $dataUrl): ?string
    {
        if (! $dataUrl || ! str_contains($dataUrl, ',')) {
            return null;
        }
        [$head, $b64] = explode(',', $dataUrl, 2);
        $bin = $head === 'data:image/jpeg;base64' ? base64_decode($b64, true) : false;
        $info = $bin !== false ? @getimagesizefromstring($bin) : false;

        return ($info && ($info['mime'] ?? '') === 'image/jpeg') ? $b64 : null;
    }

    public function update(Request $request)
    {
        $d = $request->validate([
            'theme'         => ['required', Rule::in(array_keys(SiteSetting::THEMES))],
            'hero_subtitle' => ['nullable', 'string', 'max:200'],
            'rating'        => ['nullable', 'numeric', 'between:0,5'],
            'rating_note'   => ['nullable', 'string', 'max:60'],
            'cta_text'      => ['required', 'string', 'max:30'],
            'wa_text'       => ['required', 'string', 'max:40'],
            'wa_template'   => ['required', 'string', 'max:200'],
            'home_products' => ['required', Rule::in([4, 6, 8, 12])],
            'hero_data'     => ['nullable', 'string', 'max:1500000'],
        ], [
            'rating.numeric'      => 'Rating harus angka, pakai titik (contoh 4.5).',
            'rating.between'      => 'Rating antara 0 sampai 5.',
            'cta_text.required'   => 'Teks tombol wajib diisi.',
            'wa_text.required'    => 'Teks tombol WhatsApp wajib diisi.',
            'wa_template.required' => 'Template pesan wajib diisi.',
            'hero_data.max'       => 'Foto terlalu besar. Coba foto lain.',
        ]);

        $vals = [
            'theme'         => $d['theme'],
            'hero_subtitle' => (string) ($d['hero_subtitle'] ?? ''),
            'rating'        => isset($d['rating']) ? (string) (float) $d['rating'] : '',
            'rating_note'   => (string) ($d['rating_note'] ?? ''),
            'cta_text'      => $d['cta_text'],
            'wa_text'       => $d['wa_text'],
            'wa_template'   => $d['wa_template'],
            'home_products' => (string) $d['home_products'],
            'show_about'    => $request->boolean('show_about') ? '1' : '0',
            'show_products' => $request->boolean('show_products') ? '1' : '0',
            'show_contact'  => $request->boolean('show_contact') ? '1' : '0',
        ];

        DB::transaction(function () use ($request, $d, &$vals) {
            if ($request->boolean('remove_hero')) {
                DB::table('site_images')->where('name', 'hero')->delete();
                $vals['hero_image'] = '';
            } elseif (! empty($d['hero_data'])) {
                $b64 = $this->decode($d['hero_data']);
                if (! $b64) {
                    throw ValidationException::withMessages(['hero_data' => 'Foto tidak valid. Coba foto lain.']);
                }
                DB::table('site_images')->updateOrInsert(['name' => 'hero'], ['data' => $b64, 'created_at' => now(), 'updated_at' => now()]);
                $vals['hero_image'] = '/gambar/hero?v=' . time();
            }

            DB::table('site_settings')->upsert(
                collect($vals)->map(fn ($v, $k) => ['key' => $k, 'value' => $v])->values()->all(), ['key'], ['value']
            );

            AuditLog::create([
                'user_id' => auth()->id(), 'action' => 'updated', 'auditable_type' => SiteSetting::class,
                'auditable_id' => 0, 'new_values' => $vals,
            ]);
        });

        return back()->with('success', 'Tampilan website disimpan.');
    }
}
