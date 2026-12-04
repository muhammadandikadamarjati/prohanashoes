<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;

class FixedAsset extends Model
{
    use Auditable;

    protected $fillable = ['code', 'name', 'acquired_at', 'cost', 'salvage', 'life_months', 'paid_from', 'disposed_at'];

    protected $casts = [
        'acquired_at' => 'date:Y-m-d',
        'disposed_at' => 'date:Y-m-d',
        'cost'        => 'decimal:2',
        'salvage'     => 'decimal:2',
    ];

    public function depreciations()
    {
        return $this->hasMany(AssetDepreciation::class);
    }
}
