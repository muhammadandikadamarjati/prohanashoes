import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { angka, tanggal } from '@/lib/format';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

export default function Ledger({ accounts, account, opening, rows, totals, closing, filters }) {
    const [f, setF] = useState({ account_id: filters.account_id ?? '', from: filters.from, to: filters.to });

    const kirim = (next) => {
        setF(next);
        router.get(route('ledger.index'), next, { preserveState: true, preserveScroll: true, replace: true });
    };

    return (
        <AuthenticatedLayout header={<h2>Buku Besar</h2>}>
            <Head title="Buku Besar" />
            <div className="mx-auto max-w-7xl space-y-4 p-6">
                <div className="rk-panel flex flex-wrap items-end gap-3 p-4">
                    <select className="rounded-md border-gray-300 text-sm" value={f.account_id}
                        onChange={(e) => kirim({ ...f, account_id: e.target.value })}>
                        {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
                    </select>
                    <input type="date" className="rounded-md border-gray-300 text-sm" value={f.from} onChange={(e) => kirim({ ...f, from: e.target.value })} />
                    <span className="text-sm text-gray-400">s/d</span>
                    <input type="date" className="rounded-md border-gray-300 text-sm" value={f.to} onChange={(e) => kirim({ ...f, to: e.target.value })} />
                    <a href={route('pdf.ledger', f)} className="rounded-md border px-3 py-2 text-sm hover:bg-[#F7F8F5]">Unduh PDF</a>
                </div>

                <div className="rk-panel overflow-x-auto">
                    <table className="w-full min-w-[720px] text-sm">
                        <thead className="bg-[#F7F8F5] text-left text-gray-600">
                            <tr>
                                <th className="p-3">Tanggal</th><th className="p-3">Nomor</th><th className="p-3">Keterangan</th>
                                <th className="p-3 text-right">Debit</th><th className="p-3 text-right">Kredit</th><th className="p-3 text-right">Saldo</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="border-t text-[#6B7570]">
                                <td className="p-3" colSpan="5">Saldo awal sebelum {tanggal(f.from)}</td>
                                <td className="p-3 text-right">{angka(opening)}</td>
                            </tr>
                            {rows.map((r, i) => (
                                <tr key={i} className="border-t">
                                    <td className="whitespace-nowrap p-3">{tanggal(r.date)}</td>
                                    <td className="whitespace-nowrap p-3 text-[#6B7570]">{r.number}</td>
                                    <td className="p-3">{r.description}</td>
                                    <td className="p-3 text-right">{angka(r.debit)}</td>
                                    <td className="p-3 text-right">{angka(r.credit)}</td>
                                    <td className="p-3 text-right font-medium">{angka(r.saldo)}</td>
                                </tr>
                            ))}
                            {rows.length === 0 && <tr><td colSpan="6" className="p-10 text-center text-gray-400">Tidak ada mutasi pada periode ini.</td></tr>}
                        </tbody>
                        <tfoot>
                            <tr className="border-t bg-[#F7F8F5] font-semibold">
                                <td className="p-3" colSpan="3">Total dan saldo akhir {account?.name}</td>
                                <td className="p-3 text-right">{angka(totals.debit)}</td>
                                <td className="p-3 text-right">{angka(totals.credit)}</td>
                                <td className="p-3 text-right">{angka(closing)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
