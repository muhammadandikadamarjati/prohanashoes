<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('company_profiles', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('tagline');
            $t->text('about');
            foreach (['address', 'phone', 'whatsapp', 'email', 'hours'] as $c) {
                $t->string($c)->nullable();
            }
            $t->timestamps();
        });

        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('description')->nullable();
            $t->decimal('price', 12, 2);
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        $now = now();
        DB::table('company_profiles')->insert([
            'name'       => 'Sepatu Rohana',
            'tagline'    => 'Sepatu kulit buatan tangan, dibuat untuk dipakai setiap hari.',
            'about'      => "Sepatu Rohana membuat sepatu kulit dengan bahan pilihan dan jahitan yang kuat.\nSetiap pasang dikerjakan satu per satu, dari memotong kulit sampai finishing.\n\nUbah teks ini di panel admin, menu Profil.",
            'created_at' => $now, 'updated_at' => $now,
        ]);

        DB::table('products')->insert(array_map(fn ($p) => $p + [
            'is_active' => true, 'created_at' => $now, 'updated_at' => $now,
        ], [
            ['name' => 'Pantofel Klasik',  'description' => 'Kulit sapi, sol karet anti selip', 'price' => 385000],
            ['name' => 'Loafer Harian',    'description' => 'Ringan, nyaman untuk kerja',        'price' => 350000],
            ['name' => 'Sneakers Kulit',   'description' => 'Kulit halus, sol empuk',            'price' => 425000],
            ['name' => 'Boots Kerja',      'description' => 'Kulit tebal, jahitan ganda',        'price' => 520000],
            ['name' => 'Sepatu Sekolah',   'description' => 'Kuat dan mudah dirawat',            'price' => 185000],
            ['name' => 'Sandal Kulit',     'description' => 'Tali kulit, sol lentur',            'price' => 145000],
        ]));
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
        Schema::dropIfExists('company_profiles');
    }
};
