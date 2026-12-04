<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Penjualan Toko',   'type' => 'in'],
            ['name' => 'Penjualan Online', 'type' => 'in'],
            ['name' => 'Grosir',           'type' => 'in'],
            ['name' => 'Bahan Baku Kulit', 'type' => 'out'],
            ['name' => 'Gaji Karyawan',    'type' => 'out'],
            ['name' => 'Listrik',          'type' => 'out'],
            ['name' => 'Ongkir',           'type' => 'out'],
        ];

        foreach ($categories as $c) {
            Category::firstOrCreate($c);
        }
    }
}