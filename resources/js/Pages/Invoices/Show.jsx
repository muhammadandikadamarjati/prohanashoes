import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import StatusBadge from '@/Components/StatusBadge';
import { angka, rupiah, tanggal } from '@/lib/format';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

const inputCls = 'w-full rounded-md border-gray-300 text-sm';
const hari = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const teks = {
    sales: { kontak: 'Pelanggan', bayar: 'Terima pembayaran', rek: 'Masuk ke rekening', daftar: 'Penerimaan' },
    purchases: { kontak: 'Pemasok', bayar: 'Bayar hutang', rek: 'Dibayar dari rekening', daftar: 'Pembayaran' },
};

function PayModal({ kind, inv, cashAccounts, onClose }) {
    const t = teks[kind];
    const { data, setData, post, processing, errors } = useForm({
        date: hari() < inv.date ? inv.date : hari(),
        amount: inv.sisa,
        cash_account_id: cashAccounts[0]?.id ?? '',
        note: '',
    });
    const err = (k) => errors[k] && <p className="mt-1 text-sm text-red-600">{errors[k]}</p>;

    const submit = (e) => {
        e.preventDefault();
        post(route('invoices.pay', inv.id), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">{t.bayar}</h3>
                <p className="text-sm text-[#6B7570]">{inv.number}, sisa {rupiah(inv.sisa)}</p>
                <div><label className="text-sm text-gray-600">Nominal (Rp)</label>
                    <input type="number" step="any" className={inputCls} value={data.amount} onChange={(e) => setData('amount', e.target.value)} />{err('amount')}</div>
                <div><label className="text-sm text-gray-600">Tanggal</label>
                    <input type="date" className={inputCls} value={data.date} onChange={(e) => setData('date', e.target.value)} />{err('date')}</div>
                <div><label className="text-sm text-gray-600">{t.rek}</label>
                    <select className={inputCls} value={data.cash_account_id} onChange={(e) => setData('cash_account_id', e.target.value)}>
                        {cashAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>{err('cash_account_id')}</div>
                <div><label className="text-sm text-gray-600">Catatan (boleh kosong)</label>
                    <input className={inputCls} value={data.note} onChange={(e) => setData('note', e.target.value)} />{err('note')}</div>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan</button>
                </div>
            </form>
        </div>
    );
}

export default function Show({ kind, invoice: inv, cashAccounts }) {
    const { errors, auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const t = teks[kind];
    const [modal, setModal] = useState(false);

    const hapusFaktur = () => {
        if (confirm(`Hapus faktur ${inv.number}?`)) router.delete(route(`${kind}.destroy`, inv.id));
    };
    const hapusBayar = (p) => {
        if (confirm(`Hapus ${t.daftar.toLowerCase()} ${p.number}?`)) router.delete(route('payments.destroy', p.id), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>{inv.number}</h2>}>
            <Head title={inv.number} />
            <div className="mx-auto max-w-4xl space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-4"><Link href={route(`${kind}.index`)} className="text-sm text-[#123B33] underline">Kembali ke daftar</Link><a href={route('pdf.invoice', inv.id)} className="rounded-md border px-3 py-2 text-sm hover:bg-[#F7F8F5]">Unduh PDF</a></div>
                    {isAdmin && (
                        <div className="flex gap-2">
                            {inv.sisa > 0.004 && cashAccounts.length > 0 && (
                                <button onClick={() => setModal(true)} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">{t.bayar}</button>
                            )}
                            {inv.payments.length === 0 && (
                                <button onClick={hapusFaktur} className="rounded-md border border-[#B3261E] px-4 py-2 text-sm text-[#B3261E]">Hapus faktur</button>
                            )}
                        </div>
                    )}
                </div>
                {errors.delete && <div className="rounded-md bg-[#F6E4E2] p-3 text-sm text-[#B3261E]">{errors.delete}</div>}

                <div className="rk-panel grid gap-4 p-6 text-sm md:grid-cols-4">
                    <div><p className="text-[#6B7570]">{t.kontak}</p><p className="font-medium">{inv.contact}</p></div>
                    <div><p className="text-[#6B7570]">Tanggal</p><p>{tanggal(inv.date)}</p></div>
                    <div><p className="text-[#6B7570]">Jatuh tempo</p><p>{inv.due_date ? tanggal(inv.due_date) : '-'}</p></div>
                    <div><p className="text-[#6B7570]">Status</p><StatusBadge status={inv.status} overdue={inv.overdue} /></div>
                    {inv.description && <div className="md:col-span-4"><p className="text-[#6B7570]">Catatan</p><p>{inv.description}</p></div>}
                </div>

                <div className="rk-panel overflow-x-auto">
                    <table className="w-full min-w-[560px] text-sm">
                        <thead className="bg-[#F7F8F5] text-left text-gray-600">
                            <tr><th className="p-3">Uraian</th><th className="p-3">Akun</th><th className="p-3 text-right">Jumlah</th><th className="p-3 text-right">Harga</th><th className="p-3 text-right">Subtotal</th></tr>
                        </thead>
                        <tbody>
                            {inv.lines.map((l) => (
                                <tr key={l.id} className="border-t">
                                    <td className="p-3">{l.description}</td>
                                    <td className="p-3 text-[#6B7570]">{l.account}</td>
                                    <td className="p-3 text-right">{l.qty}</td>
                                    <td className="p-3 text-right">{angka(l.price)}</td>
                                    <td className="p-3 text-right">{angka(l.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="border-t bg-[#F7F8F5]">
                            <tr><td className="p-3 text-right" colSpan="4">Total</td><td className="p-3 text-right font-semibold">{angka(inv.total)}</td></tr>
                            <tr><td className="p-3 text-right" colSpan="4">Sudah dibayar</td><td className="p-3 text-right">{angka(inv.paid)}</td></tr>
                            <tr><td className="p-3 text-right font-semibold" colSpan="4">Sisa tagihan</td><td className="rk-display p-3 text-right text-lg font-semibold">{angka(inv.sisa)}</td></tr>
                        </tfoot>
                    </table>
                </div>

                <div>
                    <h3 className="rk-display mb-2 font-semibold">Riwayat {t.daftar.toLowerCase()}</h3>
                    <div className="rk-panel">
                        <table className="w-full text-sm">
                            <tbody>
                                {inv.payments.map((p) => (
                                    <tr key={p.id} className="border-t first:border-t-0">
                                        <td className="whitespace-nowrap px-4 py-2.5 text-[#6B7570]">{tanggal(p.date)}</td>
                                        <td className="px-4 py-2.5">{p.account}<p className="text-xs text-gray-400">{p.number}{p.note ? ` · ${p.note}` : ''}</p></td>
                                        <td className="whitespace-nowrap px-4 py-2.5 text-right">{angka(p.amount)}</td>
                                        <td className="w-16 px-4 py-2.5 text-right">
                                            {isAdmin && <button className="text-[#B3261E] hover:underline" onClick={() => hapusBayar(p)}>Hapus</button>}
                                        </td>
                                    </tr>
                                ))}
                                {inv.payments.length === 0 && <tr><td className="p-8 text-center text-gray-400">Belum ada {t.daftar.toLowerCase()}.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            {isAdmin && modal && <PayModal kind={kind} inv={inv} cashAccounts={cashAccounts} onClose={() => setModal(false)} />}
        </AuthenticatedLayout>
    );
}
