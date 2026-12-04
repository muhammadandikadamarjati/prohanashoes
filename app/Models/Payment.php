<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $fillable = ['number', 'invoice_id', 'date', 'amount', 'cash_account_id', 'note', 'user_id'];

    protected $casts = ['date' => 'date:Y-m-d'];

    public function invoice()
    {
        return $this->belongsTo(Invoice::class);
    }

    public function cashAccount()
    {
        return $this->belongsTo(Account::class, 'cash_account_id');
    }
}
