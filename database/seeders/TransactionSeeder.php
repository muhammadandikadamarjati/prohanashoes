<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class TransactionSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::first();
        $in   = Category::where('type', 'in')->get();
        $out  = Category::where('type', 'out')->get();
        $year = now()->year;

        for ($month = 1; $month <= 12; $month++) {
            for ($i = 0; $i < 15; $i++) {
                $isIn = rand(1, 100) <= 55;
                $cat  = ($isIn ? $in : $out)->random();

                Transaction::create([
                    'category_id'      => $cat->id,
                    'user_id'          => $user->id,
                    'type'             => $cat->type,
                    'amount'           => $isIn ? rand(5, 40) * 100000 : rand(2, 25) * 100000,
                    'transaction_date' => Carbon::create($year, $month, rand(1, 28)),
                    'description'      => $cat->name,
                ]);
            }
        }
    }
}