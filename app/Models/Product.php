<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use Auditable;

    protected $fillable = ['name', 'description', 'image_url', 'price', 'is_active'];

    protected $casts = ['is_active' => 'boolean'];
}
