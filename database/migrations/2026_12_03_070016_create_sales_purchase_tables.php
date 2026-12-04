<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contacts', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('type', 20); // customer | supplier
            $t->string('phone', 30)->nullable();
            $t->string('address')->nullable();
            $t->timestamps();
        });

        Schema::create('invoices', function (Blueprint $t) {
            $t->id();
            $t->string('kind', 10); // sales | purchases
            $t->string('number', 30)->nullable()->unique();
            $t->foreignId('contact_id')->constrained();
            $t->date('date')->index();
            $t->date('due_date')->nullable();
            $t->string('description')->nullable();
            $t->decimal('total', 15, 2);
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->timestamps();
            $t->index(['kind', 'date']);
        });

        Schema::create('invoice_lines', function (Blueprint $t) {
            $t->id();
            $t->foreignId('invoice_id')->constrained()->cascadeOnDelete();
            $t->string('description');
            $t->decimal('qty', 12, 2)->default(1);
            $t->decimal('price', 15, 2);
            $t->decimal('amount', 15, 2);
            $t->foreignId('account_id')->constrained('accounts');
        });

        Schema::create('payments', function (Blueprint $t) {
            $t->id();
            $t->string('number', 30)->nullable()->unique();
            $t->foreignId('invoice_id')->constrained()->cascadeOnDelete();
            $t->date('date');
            $t->decimal('amount', 15, 2);
            $t->foreignId('cash_account_id')->constrained('accounts');
            $t->string('note')->nullable();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
        Schema::dropIfExists('invoice_lines');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('contacts');
    }
};
