<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Services\JournalService;
use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    use Auditable;

    protected $fillable = ['name', 'type', 'account_id'];

    protected static function booted(): void
    {
        // kategori baru tanpa akun dipetakan ke akun "lain-lain"
        static::creating(function ($c) {
            if (! $c->account_id) {
                $c->account_id = Account::where('code', $c->type === 'in' ? '4199' : '6199')->value('id');
            }
        });

        // ganti akun kategori: jurnal lama ikut dihitung ulang
        static::updated(function ($c) {
            if ($c->wasChanged('account_id')) {
                $c->transactions()->get()->each(fn ($t) => JournalService::syncTransaction($t));
            }
        });
    }

    public function account()
    {
        return $this->belongsTo(Account::class);
    }

    public function transactions()
    {
        return $this->hasMany(Transaction::class);
    }
}
