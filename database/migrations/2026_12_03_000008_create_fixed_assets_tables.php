<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fixed_assets', function (Blueprint $t) {
            $t->id();
            $t->string('code', 30)->unique();
            $t->string('name');
            $t->date('acquired_at');
            $t->decimal('cost', 15, 2);
            $t->decimal('salvage', 15, 2)->default(0);
            $t->unsignedSmallInteger('life_months');
            $t->string('paid_from', 20)->nullable(); // id akun kas, atau "equity"
            $t->date('disposed_at')->nullable();
            $t->timestamps();
        });

        Schema::create('asset_depreciations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('fixed_asset_id')->constrained()->cascadeOnDelete();
            $t->date('period'); // tanggal 1 bulan yang disusutkan
            $t->decimal('amount', 15, 2);
            $t->timestamps();
            $t->unique(['fixed_asset_id', 'period']);
        });

        foreach ([['1502', 'Akumulasi Penyusutan', 'asset'], ['6104', 'Beban Penyusutan', 'expense']] as [$code, $name, $type]) {
            DB::table('accounts')->updateOrInsert(['code' => $code], [
                'name' => $name, 'type' => $type, 'is_cash' => false, 'is_active' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('asset_depreciations');
        Schema::dropIfExists('fixed_assets');
    }
};
