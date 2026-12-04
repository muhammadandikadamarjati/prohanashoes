<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Services\InvoiceService;

class PaymentController extends Controller
{
    public function destroy(Payment $payment)
    {
        InvoiceService::deletePayment($payment);

        return back()->with('success', 'Pembayaran dihapus.');
    }
}
