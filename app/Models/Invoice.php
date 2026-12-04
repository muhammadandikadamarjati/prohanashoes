<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Invoice extends Model
{
    protected $fillable = ['kind', 'number', 'contact_id', 'date', 'due_date', 'description', 'total', 'user_id'];

    protected $casts = ['date' => 'date:Y-m-d', 'due_date' => 'date:Y-m-d', 'total' => 'decimal:2'];

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    public function lines()
    {
        return $this->hasMany(InvoiceLine::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }
}
