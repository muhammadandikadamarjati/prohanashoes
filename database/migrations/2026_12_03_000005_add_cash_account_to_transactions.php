<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $t) {
            $t->foreignId('cash_account_id')->nullable()->after('category_id')->constrained('accounts')->nullOnDelete();
        });

        // transaksi lama dianggap lewat akun Kas (1101)
        $kas = DB::table('accounts')->where('code', '1101')->value('id');
        if ($kas) {
            DB::table('transactions')->update(['cash_account_id' => $kas]);
        }
    }

    public function down(): void
    {
        Schema::table('transactions', fn (Blueprint $t) => $t->dropConstrainedForeignId('cash_account_id'));
    }
};
