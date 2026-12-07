<?php

namespace App\Http\Controllers;

use App\Http\Requests\TransactionRequest;
use App\Models\Account;
use App\Models\Category;
use App\Models\Transaction;
use Illuminate\Http\Request;
use Inertia\Inertia;

class TransactionController extends Controller
{
    public function index(Request $request)
    {
        $sorts   = ['transaction_date', 'amount', 'type'];
        $sort    = in_array($request->get('sort'), $sorts) ? $request->get('sort') : 'transaction_date';
        $dir     = $request->get('dir') === 'asc' ? 'asc' : 'desc';
        $perPage = in_array((int) $request->get('per_page'), [10, 25, 50]) ? (int) $request->get('per_page') : 10;

        $base = Transaction::query()
            ->when($request->search, fn ($q, $s) => $q->where('description', 'like', "%{$s}%"))
            ->when($request->type, fn ($q, $t) => $q->where('type', $t))
            ->when($request->category_id, fn ($q, $c) => $q->where('category_id', $c))
            ->when($request->from, fn ($q, $d) => $q->whereDate('transaction_date', '>=', $d))
            ->when($request->to, fn ($q, $d) => $q->whereDate('transaction_date', '<=', $d));

        // total mengikuti filter, bukan hanya halaman yang tampil
        $totals = (clone $base)->selectRaw("
            COALESCE(SUM(CASE WHEN type='in'  THEN amount END), 0) as masuk,
            COALESCE(SUM(CASE WHEN type='out' THEN amount END), 0) as keluar
        ")->first();

        $transactions = (clone $base)
            ->with('category:id,name')
            ->orderBy($sort, $dir)
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Transactions/Index', [
            'transactions' => $transactions,
            'totals'       => ['masuk' => (float) $totals->masuk, 'keluar' => (float) $totals->keluar],
            'categories'   => Category::with('account:id,code,name')->orderBy('type')->orderBy('name')->get(['id', 'name', 'type', 'account_id']),
            'cashAccounts' => Account::where('is_cash', true)->where('is_active', true)->orderBy('code')->get(['id', 'code', 'name']),
            'filters'      => $request->only(['search', 'type', 'category_id', 'from', 'to', 'sort', 'dir', 'per_page']),
        ]);
    }

    public function store(TransactionRequest $request)
    {
        Transaction::create([
            ...$request->validated(),
            'type'    => $request->category()->type,
            'user_id' => $request->user()->id,
        ]);

        return back()->with('success', 'Transaksi ditambahkan.');
    }

    public function update(TransactionRequest $request, Transaction $transaction)
    {
        $transaction->update([
            ...$request->validated(),
            'type' => $request->category()->type,
        ]);

        return back()->with('success', 'Transaksi diperbarui.');
    }

    public function destroy(Transaction $transaction)
    {
        $transaction->delete(); // soft delete

        return back()->with('success', 'Transaksi dihapus.');
    }
}
