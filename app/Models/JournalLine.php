<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JournalLine extends Model
{
    public $timestamps = false;

    protected $fillable = ['journal_id', 'account_id', 'debit', 'credit'];

    public function account()
    {
        return $this->belongsTo(Account::class);
    }
}
