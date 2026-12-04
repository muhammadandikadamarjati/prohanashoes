<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Production extends Model
{
    protected $fillable = ['number', 'date', 'item_id', 'qty', 'total_cost', 'note', 'user_id'];

    protected $casts = ['date' => 'date:Y-m-d'];

    public function item()
    {
        return $this->belongsTo(Item::class);
    }
}
