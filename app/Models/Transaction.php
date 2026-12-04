<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Observers\TransactionObserver;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

#[ObservedBy([TransactionObserver::class])]
class Transaction extends Model
{
    use SoftDeletes, Auditable;

    protected $fillable = [
        'category_id', 'cash_account_id', 'user_id', 'type', 'amount', 'transaction_date', 'description',
    ];

    protected $casts = [
        'transaction_date' => 'date:Y-m-d',
        'amount' => 'decimal:2',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function cashAccount()
    {
        return $this->belongsTo(Account::class, 'cash_account_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
