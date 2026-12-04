<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Journal;
use App\Services\JournalService;
use App\Support\Ledger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class CashBankController extends Controller
{
    private function cashRule()
    {
        return Rule::exists('accounts', 'id')->where('is_cash', true)->where('is_active', true);
    }

    private function saldo(int $accountId): float
    {
        $row = Ledger::balances('1900-01-01', '9999-12-31')->firstWhere('id', $accountId);

        return (float) ($row->saldo ?? 0);
    }

    public function index()
    {
        $accounts = Ledger::balances('1900-01-01', '9999-12-31')
            ->filter(fn ($r) => $r->is_cash && $r->is_active)
            ->map(fn ($r) => ['id' => $r->id, 'code' => $r->code, 'name' => $r->name, 'saldo' => $r->saldo])
            ->values();

        $recent = Journal::whereIn('source_type', ['transfer', 'capital'])
            ->withSum('lines as total', 'debit')
            ->orderByDesc('date')->orderByDesc('id')->take(15)->get();

        return Inertia::render('CashBank/Index', [
            'accounts' => $accounts,
            'total'    => $accounts->sum('saldo'),
            'recent'   => $recent,
        ]);
    }

    public function transfer(Request $request)
    {
        $data = $request->validate([
            'from_account_id' => ['required', $this->cashRule()],
            'to_account_id'   => ['required', 'different:from_account_id', $this->cashRule()],
            'amount'          => ['required', 'numeric', 'min:1', 'max:999999999999'],
            'date'            => ['required', 'date'],
            'note'            => ['nullable', 'string', 'max:200'],
        ], ['to_account_id.different' => 'Rekening tujuan harus berbeda dari rekening asal.']);

        $from = Account::findOrFail($data['from_account_id']);
        $to   = Account::findOrFail($data['to_account_id']);
        $amt  = (float) $data['amount'];

        $tersedia = $this->saldo($from->id);
        if ($tersedia + 0.004 < $amt) {
            return back()->withErrors(['amount' => "Saldo {$from->name} tidak cukup (tersedia Rp " . number_format($tersedia, 0, ',', '.') . ').']);
        }

        JournalService::post($data['date'], trim("Transfer {$from->name} ke {$to->name} " . ($data['note'] ?? '')), [
            ['account_id' => $to->id, 'debit' => $amt, 'credit' => 0],
            ['account_id' => $from->id, 'debit' => 0, 'credit' => $amt],
        ], 'transfer');

        return back()->with('success', 'Transfer dicatat.');
    }

    public function capital(Request $request)
    {
        $data = $request->validate([
            'account_id' => ['required', $this->cashRule()],
            'amount'     => ['required', 'numeric', 'min:1', 'max:999999999999'],
            'date'       => ['required', 'date'],
            'note'       => ['nullable', 'string', 'max:200'],
        ]);

        $modal = Account::where('code', '3101')->first();
        if (! $modal) {
            return back()->withErrors(['amount' => 'Akun 3101 Modal Pemilik tidak ditemukan. Tambahkan dulu di Daftar Akun.']);
        }

        $to  = Account::findOrFail($data['account_id']);
        $amt = (float) $data['amount'];

        JournalService::post($data['date'], trim('Modal / saldo awal ' . ($data['note'] ?? '')), [
            ['account_id' => $to->id, 'debit' => $amt, 'credit' => 0],
            ['account_id' => $modal->id, 'debit' => 0, 'credit' => $amt],
        ], 'capital');

        return back()->with('success', 'Modal dicatat.');
    }
}
