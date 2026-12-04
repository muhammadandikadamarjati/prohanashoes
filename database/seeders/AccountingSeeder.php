<?php

namespace Database\Seeders;

use App\Models\Account;
use App\Models\Category;
use App\Models\Transaction;
use App\Services\JournalService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class AccountingSeeder extends Seeder
{
    public function run(): void
    {
        $coa = [
            ['1101', 'Kas', 'asset', true],
            ['1102', 'Bank', 'asset', true],
            ['1201', 'Piutang Usaha', 'asset'],
            ['1301', 'Persediaan Bahan Baku', 'asset'],
            ['1302', 'Persediaan Barang Jadi', 'asset'],
            ['1501', 'Peralatan dan Mesin', 'asset'],
            ['2101', 'Hutang Usaha', 'liability'],
            ['3101', 'Modal Pemilik', 'equity'],
            ['4101', 'Penjualan Toko', 'revenue'],
            ['4102', 'Penjualan Online', 'revenue'],
            ['4103', 'Penjualan Grosir', 'revenue'],
            ['4199', 'Pendapatan Lain-lain', 'revenue'],
            ['5101', 'Bahan Baku Kulit', 'cogs'],
            ['6101', 'Gaji Karyawan', 'expense'],
            ['6102', 'Listrik dan Air', 'expense'],
            ['6103', 'Ongkos Kirim', 'expense'],
            ['6199', 'Beban Lain-lain', 'expense'],
        ];

        Account::withoutEvents(function () use ($coa) {
            foreach ($coa as $c) {
                Account::firstOrCreate(['code' => $c[0]], [
                    'name' => $c[1], 'type' => $c[2], 'is_cash' => $c[3] ?? false,
                ]);
            }
        });

        $map = [
            'Penjualan Toko' => '4101', 'Penjualan Online' => '4102', 'Grosir' => '4103',
            'Bahan Baku Kulit' => '5101', 'Gaji Karyawan' => '6101', 'Listrik' => '6102', 'Ongkir' => '6103',
        ];
        $ids = Account::pluck('id', 'code');

        foreach (Category::whereNull('account_id')->get() as $cat) {
            $code = $map[$cat->name] ?? ($cat->type === 'in' ? '4199' : '6199');
            DB::table('categories')->where('id', $cat->id)->update(['account_id' => $ids[$code]]);
        }

        // jurnal untuk transaksi yang sudah ada (aman dijalankan ulang)
        Transaction::with('category')->chunkById(200, function ($chunk) {
            $chunk->each(fn ($t) => JournalService::syncTransaction($t));
        });
    }
}
