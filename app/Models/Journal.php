<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Journal extends Model
{
    protected $fillable = ['date', 'number', 'description', 'source_type', 'source_id', 'user_id'];

    protected $casts = ['date' => 'date:Y-m-d'];

    public function lines()
    {
        return $this->hasMany(JournalLine::class);
    }
}
