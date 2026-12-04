<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;

class Item extends Model
{
    use Auditable;

    protected $fillable = ['code', 'name', 'type', 'unit', 'account_id', 'is_active'];

    protected $casts = ['is_active' => 'boolean'];

    public function account()
    {
        return $this->belongsTo(Account::class);
    }
}
