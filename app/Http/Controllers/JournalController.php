<?php

namespace App\Http\Controllers;

use App\Models\Journal;
use App\Services\JournalService;
use Illuminate\Http\Request;

class JournalController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'date'                 => ['required', 'date'],
            'description'          => ['required', 'string', 'max:255'],
            'lines'                => ['required', 'array', 'min:2', 'max:30'],
            'lines.*.account_id'   => ['required', 'exists:accounts,id'],
            'lines.*.debit'        => ['nullable', 'numeric', 'min:0', 'max:999999999999'],
            'lines.*.credit'       => ['nullable', 'numeric', 'min:0', 'max:999999999999'],
        ], ['lines.*.account_id.required' => 'Setiap baris harus punya akun.']);

        $lines = collect($data['lines'])->map(fn ($l) => [
            'account_id' => $l['account_id'],
            'debit'      => (float) ($l['debit'] ?? 0),
            'credit'     => (float) ($l['credit'] ?? 0),
        ]);

        if ($lines->contains(fn ($l) => ($l['debit'] > 0) === ($l['credit'] > 0))) {
            return back()->withErrors(['lines' => 'Setiap baris harus berisi debit atau kredit, salah satu saja.']);
        }

        $d = round($lines->sum('debit'), 2);
        $k = round($lines->sum('credit'), 2);
        if (abs($d - $k) > 0.004) {
            return back()->withErrors(['lines' => 'Jurnal tidak seimbang: debit Rp ' . number_format($d, 0, ',', '.') . ', kredit Rp ' . number_format($k, 0, ',', '.') . '.']);
        }

        JournalService::post($data['date'], $data['description'], $lines->all(), 'manual');

        return back()->with('success', 'Jurnal ditambahkan.');
    }

    public function destroy(Journal $journal)
    {
        if (in_array($journal->source_type, ['transaction', 'invoice', 'payment', 'cogs', 'production', 'stock', 'depreciation', 'asset', 'asset_out'])) {
            return back()->withErrors(['delete' => 'Jurnal ini dibuat otomatis dari transaksi, faktur, atau pembayaran. Ubah atau hapus lewat halamannya.']);
        }

        JournalService::remove($journal);

        return back()->with('success', 'Jurnal dihapus.');
    }
}
