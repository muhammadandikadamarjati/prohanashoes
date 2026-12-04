<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\Item;
use App\Services\InvoiceService;
use App\Services\StockService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class InvoiceController extends Controller
{
    private function contactType(string $kind): string
    {
        return $kind === 'sales' ? 'customer' : 'supplier';
    }

    private function lineAccounts(string $kind)
    {
        $types = $kind === 'sales' ? ['revenue'] : ['asset', 'cogs', 'expense'];

        return Account::where('is_active', true)->where('is_cash', false)
            ->whereIn('type', $types)->whereNotIn('code', ['1201', '2101'])
            ->orderBy('code')->get(['id', 'code', 'name']);
    }

    private function row(Invoice $i): array
    {
        $paid = round((float) ($i->paid ?? 0), 2);
        $sisa = round((float) $i->total - $paid, 2);

        return [
            'id'       => $i->id,
            'number'   => $i->number,
            'date'     => $i->date->toDateString(),
            'due_date' => $i->due_date?->toDateString(),
            'contact'  => $i->contact?->name,
            'description' => $i->description,
            'total'    => (float) $i->total,
            'paid'     => $paid,
            'sisa'     => $sisa,
            'status'   => $sisa <= 0.004 ? 'paid' : ($paid > 0 ? 'partial' : 'open'),
            'overdue'  => $sisa > 0.004 && $i->due_date && $i->due_date->lt(today()),
        ];
    }

    public function index(Request $request, string $kind)
    {
        $sumPay = '(select COALESCE(sum(amount),0) from payments where payments.invoice_id = invoices.id)';

        $invoices = Invoice::where('kind', $kind)->with('contact:id,name')->withSum('payments as paid', 'amount')
            ->when($request->search, fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('number', 'like', "%{$s}%")
                ->orWhereHas('contact', fn ($c) => $c->where('name', 'like', "%{$s}%"))))
            ->when($request->status === 'open', fn ($q) => $q->whereRaw("invoices.total > {$sumPay}"))
            ->when($request->status === 'paid', fn ($q) => $q->whereRaw("invoices.total <= {$sumPay}"))
            ->orderByDesc('date')->orderByDesc('id')
            ->paginate(15)->withQueryString()
            ->through(fn ($i) => $this->row($i));

        $all = Invoice::where('kind', $kind)->with('contact:id,name')->withSum('payments as paid', 'amount')
            ->get()->map(fn ($i) => $this->row($i));

        return Inertia::render('Invoices/Index', [
            'kind'     => $kind,
            'invoices' => $invoices,
            'filters'  => $request->only(['search', 'status']),
            'summary'  => [
                'sisa'        => $all->sum('sisa'),
                'jatuh_tempo' => $all->where('overdue', true)->sum('sisa'),
                'belum_lunas' => $all->where('status', '!=', 'paid')->count(),
            ],
        ]);
    }

    public function create(string $kind)
    {
        return Inertia::render('Invoices/Create', [
            'kind'     => $kind,
            'contacts' => Contact::where('type', $this->contactType($kind))->orderBy('name')->get(['id', 'name']),
            'accounts' => $this->lineAccounts($kind),
            'items'    => StockService::withStock(Item::where('is_active', true)->orderBy('name')->get()),
        ]);
    }

    public function store(Request $request, string $kind)
    {
        $data = $request->validate([
            'contact_id'          => ['required', Rule::exists('contacts', 'id')->where('type', $this->contactType($kind))],
            'date'                => ['required', 'date'],
            'due_date'            => ['nullable', 'date', 'after_or_equal:date'],
            'description'         => ['nullable', 'string', 'max:200'],
            'lines'               => ['required', 'array', 'min:1', 'max:30'],
            'lines.*.description' => ['required', 'string', 'max:200'],
            'lines.*.qty'         => ['required', 'numeric', 'min:0.01', 'max:1000000'],
            'lines.*.price'       => ['required', 'numeric', 'min:0', 'max:999999999'],
            'lines.*.account_id'  => ['required', Rule::in($this->lineAccounts($kind)->pluck('id')->all())],
            'lines.*.item_id'     => ['nullable', 'exists:items,id'],
        ], [
            'contact_id.required'         => 'Kontak wajib dipilih.',
            'contact_id.exists'           => 'Kontak tidak sesuai jenis faktur.',
            'due_date.after_or_equal'     => 'Jatuh tempo tidak boleh sebelum tanggal faktur.',
            'lines.*.description.required' => 'Setiap baris harus punya uraian.',
            'lines.*.qty.required'        => 'Jumlah wajib diisi.',
            'lines.*.price.required'      => 'Harga wajib diisi.',
            'lines.*.account_id.in'       => 'Akun pada salah satu baris tidak valid.',
        ]);

        $lines = collect($data['lines'])->map(fn ($l) => [
            'description' => $l['description'], 'qty' => $l['qty'], 'price' => $l['price'],
            'account_id'  => $l['account_id'], 'item_id' => $l['item_id'] ?? null, 'amount' => round((float) $l['qty'] * (float) $l['price'], 2),
        ])->all();

        if (collect($lines)->sum('amount') <= 0) {
            return back()->withErrors(['lines' => 'Total faktur harus lebih dari 0.']);
        }

        unset($data['lines']);

        try {
            $inv = InvoiceService::create($kind, $data, $lines, Contact::findOrFail($data['contact_id'])->name);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['lines' => $e->getMessage()]);
        }

        return redirect()->route("{$kind}.show", $inv->id)->with('success', 'Faktur dibuat.');
    }

    public function show(string $kind, Invoice $invoice)
    {
        abort_unless($invoice->kind === $kind, 404);

        $invoice->load('contact:id,name', 'lines.account:id,code,name', 'payments.cashAccount:id,name');
        $invoice->loadSum('payments as paid', 'amount');

        return Inertia::render('Invoices/Show', [
            'kind'    => $kind,
            'invoice' => $this->row($invoice) + [
                'lines' => $invoice->lines->map(fn ($l) => [
                    'id' => $l->id, 'description' => $l->description, 'qty' => (float) $l->qty,
                    'price' => (float) $l->price, 'amount' => (float) $l->amount,
                    'account' => $l->account->code . ' ' . $l->account->name,
                ])->values(),
                'payments' => $invoice->payments->sortBy('date')->map(fn ($p) => [
                    'id' => $p->id, 'number' => $p->number, 'date' => $p->date->toDateString(),
                    'amount' => (float) $p->amount, 'account' => $p->cashAccount?->name, 'note' => $p->note,
                ])->values(),
            ],
            'cashAccounts' => Account::where('is_cash', true)->where('is_active', true)->orderBy('code')->get(['id', 'code', 'name']),
        ]);
    }

    public function pay(Request $request, Invoice $invoice)
    {
        $data = $request->validate([
            'date'            => ['required', 'date', 'after_or_equal:' . $invoice->date->toDateString()],
            'amount'          => ['required', 'numeric', 'min:0.01', 'max:999999999999'],
            'cash_account_id' => ['required', Rule::exists('accounts', 'id')->where('is_cash', true)->where('is_active', true)],
            'note'            => ['nullable', 'string', 'max:200'],
        ], [
            'date.after_or_equal' => 'Tanggal pembayaran tidak boleh sebelum tanggal faktur.',
            'cash_account_id.required' => 'Rekening wajib dipilih.',
        ]);

        $sisa = round((float) $invoice->total - (float) $invoice->payments()->sum('amount'), 2);
        if ((float) $data['amount'] > $sisa + 0.004) {
            return back()->withErrors(['amount' => 'Nominal melebihi sisa tagihan (Rp ' . number_format($sisa, 0, ',', '.') . ').']);
        }

        try {
            InvoiceService::pay($invoice, $data);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['amount' => $e->getMessage()]);
        }

        return back()->with('success', 'Pembayaran dicatat.');
    }

    public function destroy(string $kind, Invoice $invoice)
    {
        abort_unless($invoice->kind === $kind, 404);

        if ($invoice->payments()->exists()) {
            return back()->withErrors(['delete' => 'Faktur sudah punya pembayaran. Hapus pembayarannya dulu.']);
        }

        try {
            InvoiceService::delete($invoice);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['delete' => $e->getMessage()]);
        }

        return redirect()->route("{$kind}.index")->with('success', 'Faktur dihapus.');
    }
}
