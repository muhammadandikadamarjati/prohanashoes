<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;

class CompanyProfile extends Model
{
    use Auditable;

    protected $fillable = ['name', 'tagline', 'about', 'address', 'phone', 'whatsapp', 'email', 'hours'];

    public static function current(): self
    {
        return static::firstOrCreate([], ['name' => 'Sepatu Rohana', 'tagline' => '', 'about' => '']);
    }
}
