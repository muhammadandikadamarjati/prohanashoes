<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('items', function (Blueprint $t) {
            $t->id();
            $t->string('code', 30)->unique();
            $t->string('name');
            $t->string('type', 20); // material | finished
            $t->string('unit', 20)->default('pcs');
            $t->foreignId('account_id')->constrained('accounts');
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        Schema::create('stock_movements', function (Blueprint $t) {
            $t->id();
            $t->foreignId('item_id')->constrained();
            $t->date('date')->index();
            $t->decimal('qty_in', 14, 2)->default(0);
            $t->decimal('qty_out', 14, 2)->default(0);
            $t->decimal('amount', 15, 2)->default(0);
            $t->string('source_type', 20);
            $t->unsignedBigInteger('source_id');
            $t->string('note')->nullable();
            $t->timestamps();
            $t->index(['source_type', 'source_id']);
        });

        Schema::create('productions', function (Blueprint $t) {
            $t->id();
            $t->string('number', 30)->nullable()->unique();
            $t->date('date')->index();
            $t->foreignId('item_id')->constrained();
            $t->decimal('qty', 14, 2);
            $t->decimal('total_cost', 15, 2)->default(0);
            $t->string('note')->nullable();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->timestamps();
        });

        Schema::table('invoice_lines', function (Blueprint $t) {
            $t->foreignId('item_id')->nullable()->after('invoice_id')->constrained()->nullOnDelete();
        });

        DB::table('accounts')->updateOrInsert(['code' => '5102'], [
            'name' => 'Harga Pokok Penjualan', 'type' => 'cogs', 'is_cash' => false, 'is_active' => true,
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        Schema::table('invoice_lines', fn (Blueprint $t) => $t->dropConstrainedForeignId('item_id'));
        Schema::dropIfExists('productions');
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('items');
    }
};
