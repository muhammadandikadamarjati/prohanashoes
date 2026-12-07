<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $t) {
            $t->string('category', 60)->nullable()->after('description');
            $t->boolean('is_featured')->default(false)->after('is_active');
        });

        Schema::create('site_settings', function (Blueprint $t) {
            $t->id();
            $t->string('key', 60)->unique();
            $t->text('value')->nullable();
        });

        Schema::create('site_images', function (Blueprint $t) {
            $t->id();
            $t->string('name', 30)->unique();
            $t->longText('data');
            $t->timestamps();
        });

        // kategori awal untuk produk contoh
        DB::table('products')->whereNull('category')->where('name', 'like', '%sandal%')->update(['category' => 'Sandal']);
        DB::table('products')->whereNull('category')->where(fn ($q) => $q
            ->where('name', 'like', '%sepatu%')->orWhere('name', 'like', '%pantofel%')->orWhere('name', 'like', '%loafer%')
            ->orWhere('name', 'like', '%sneaker%')->orWhere('name', 'like', '%boot%'))->update(['category' => 'Sepatu']);

        // isi hero yang sudah tampil sekarang, supaya bisa diedit dari panel
        DB::table('site_settings')->insertOrIgnore([
            ['key' => 'hero_subtitle', 'value' => 'Toko sepatu & aksesoris kulit di Kabupaten Tegal. Grosir dan eceran.'],
            ['key' => 'rating', 'value' => '4.5'],
            ['key' => 'rating_note', 'value' => '30 ulasan Google'],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('site_images');
        Schema::dropIfExists('site_settings');
        Schema::table('products', fn (Blueprint $t) => $t->dropColumn(['category', 'is_featured']));
    }
};
