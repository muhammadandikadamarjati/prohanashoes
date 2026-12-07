<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use Auditable;

    protected $fillable = ['name', 'description', 'category', 'image_url', 'price', 'is_active', 'is_featured'];

    protected $casts = ['is_active' => 'boolean', 'is_featured' => 'boolean'];
}
