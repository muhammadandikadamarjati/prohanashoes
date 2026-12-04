<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Category;
use App\Models\JournalLine;
use App\Support\Ledger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class AccountController extends Controller
{
    private function rules(?Account $a = null): array
    {
        return [
            'code'      => ['required', 'string', 'max:20', Rule::unique('accounts', 'code')->ignore($a?->id)],
            'name'      => ['required', 'string', 'max:120'],
            'type'      => ['required', Rule::in(array_keys(Account::TIPE))],
            'is_cash'   => ['boolean'],
            'is_active' => ['boolean'],
        ];
    }

    public function index()
    {
        $rows = Ledger::balances('1900-01-01', '9999-12-31')->map(fn ($r) => [
            'id' => $r->id, 'code' => $r->code, 'name' => $r->name, 'type' => $r->type,
            'is_cash' => (bool) $r->is_cash, 'is_active' => (bool) $r->is_active, 'saldo' => $r->saldo,
        ]);

        return Inertia::render('Accounting/Accounts', ['accounts' => $rows->values(), 'tipe' => Account::TIPE]);
    }

    public function store(Request $request)
    {
        Account::create($request->validate($this->rules()));

        return back()->with('success', 'Akun ditambahkan.');
    }

    public function update(Request $request, Account $account)
    {
        $data = $request->validate($this->rules($account));

        if ($data['type'] !== $account->type && JournalLine::where('account_id', $account->id)->exists()) {
            return back()->withErrors(['type' => 'Tipe akun tidak bisa diubah karena sudah punya jurnal.']);
        }

        $account->update($data);

        return back()->with('success', 'Akun diperbarui.');
    }

    public function destroy(Account $account)
    {
        if (JournalLine::where('account_id', $account->id)->exists() || Category::where('account_id', $account->id)->exists()) {
            return back()->withErrors(['delete' => "Akun \"{$account->name}\" sudah dipakai jurnal atau kategori dan tidak bisa dihapus. Nonaktifkan saja."]);
        }

        $account->delete();

        return back()->with('success', 'Akun dihapus.');
    }
}
