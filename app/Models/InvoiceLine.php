<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InvoiceLine extends Model
{
    public $timestamps = false;

    protected $fillable = ['invoice_id', 'item_id', 'description', 'qty', 'price', 'amount', 'account_id'];

    public function account()
    {
        return $this->belongsTo(Account::class);
    }

    public function item()
    {
        return $this->belongsTo(Item::class);
    }
}
