<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;

class Account extends Model
{
    use Auditable;

    const TIPE = [
        'asset'     => 'Aset',
        'liability' => 'Kewajiban',
        'equity'    => 'Modal',
        'revenue'   => 'Pendapatan',
        'cogs'      => 'Harga pokok penjualan',
        'expense'   => 'Beban',
    ];

    protected $fillable = ['code', 'name', 'type', 'is_cash', 'is_active'];

    protected $casts = ['is_cash' => 'boolean', 'is_active' => 'boolean'];
}
