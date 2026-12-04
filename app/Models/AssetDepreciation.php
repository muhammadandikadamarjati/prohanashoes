<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AssetDepreciation extends Model
{
    protected $fillable = ['fixed_asset_id', 'period', 'amount'];

    protected $casts = ['period' => 'date:Y-m-d'];
}
