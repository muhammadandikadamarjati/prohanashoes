<?php

namespace App\Observers;

use App\Models\Transaction;
use App\Services\JournalService;

class TransactionObserver
{
    public function saved(Transaction $t): void
    {
        if (! $t->trashed()) {
            JournalService::syncTransaction($t);
        }
    }

    public function restored(Transaction $t): void
    {
        JournalService::syncTransaction($t);
    }

    public function deleted(Transaction $t): void
    {
        JournalService::removeTransaction($t->id);
    }
}
