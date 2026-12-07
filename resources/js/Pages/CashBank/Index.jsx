import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { angka, rupiah, tanggal } from '@/lib/format';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

const inputCls = 'w-full rounded-md border-gray-300 text-sm';
const hari = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function Modal({ mode, accounts, onClose }) {
    const tf = mode === 'transfer';
    const { data, setData, post, processing, errors } = useForm({
        from_account_id: accounts[0]?.id ?? '',
        to_account_id: accounts[1]?.id ?? accounts[0]?.id ?? '',
        account_id: accounts[0]?.id ?? '',
        amount: '', date: hari(), note: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route(tf ? 'cashbank.transfer' : 'cashbank.capital'), { preserveScroll: true, onSuccess: onClose });
    };

    const pilih = (k) => (
        <select className={inputCls} value={data[k]} onChange={(e) => setData(k, e.target.value)}>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
    );
    const err = (k) => errors[k] && <p className="mt-1 text-sm text-red-600">{errors[k]}</p>;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">{tf ? 'Transfer antar rekening' : 'Catat modal / saldo awal'}</h3>

                {tf ? (
                    <>
                        <div><label className="text-sm text-gray-600">Dari</label>{pilih('from_account_id')}{err('from_account_id')}</div>
                        <div><label className="text-sm text-gray-600">Ke</label>{pilih('to_account_id')}{err('to_account_id')}</div>
                    </>
                ) : (
                    <div><label className="text-sm text-gray-600">Masuk ke rekening</label>{pilih('account_id')}{err('account_id')}</div>
                )}
                <div>
                    <label className="text-sm text-gray-600">Nominal (Rp)</label>
                    <input type="number" className={inputCls} value={data.amount} onChange={(e) => setData('amount', e.target.value)} />
                    {err('amount')}
                </div>
                <div>
                    <label className="text-sm text-gray-600">Tanggal</label>
                    <input type="date" className={inputCls} value={data.date} onChange={(e) => setData('date', e.target.value)} />
                    {err('date')}
                </div>
                <div>
                    <label className="text-sm text-gray-600">Catatan (boleh kosong)</label>
                    <input className={inputCls} value={data.note} onChange={(e) => setData('note', e.target.value)} />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan</button>
                </div>
            </form>
        </div>
    );
}

export default function Index({ accounts, total, recent }) {
    const { errors, auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const [mode, setMode] = useState(null);

    const hapus = (j) => {
        if (confirm(`Hapus ${j.number}?`)) router.delete(route('journals.destroy', j.id), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>Kas &amp; Bank</h2>}>
            <Head title="Kas & Bank" />
            <div className="mx-auto max-w-4xl space-y-6 p-6">
                {isAdmin && (
                    <div className="flex flex-wrap justify-end gap-2">
                        <button onClick={() => setMode('capital')} className="rounded-md border bg-white px-4 py-2 text-sm">Catat modal</button>
                        <button onClick={() => setMode('transfer')} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">Transfer</button>
                    </div>
                )}
                {errors.delete && <div className="rounded-md bg-[#F6E4E2] p-3 text-sm text-[#B3261E]">{errors.delete}</div>}

                <div className="rk-panel">
                    <table className="w-full text-sm">
                        <tbody>
                            {accounts.map((a) => (
                                <tr key={a.id} className="border-t first:border-t-0">
                                    <td className="w-24 px-4 py-3 text-[#6B7570]">{a.code}</td>
                                    <td className="px-4 py-3">{a.name}</td>
                                    <td className={`rk-display px-4 py-3 text-right text-lg font-semibold ${a.saldo < 0 ? 'text-[#B3261E]' : ''}`}>{rupiah(a.saldo)}</td>
                                </tr>
                            ))}
                            {accounts.length === 0 && <tr><td className="p-10 text-center text-gray-400">Belum ada akun kas atau bank. Tambahkan di Daftar Akun.</td></tr>}
                        </tbody>
                        <tfoot>
                            <tr className="border-t bg-[#F7F8F5] font-semibold">
                                <td className="px-4 py-3" colSpan="2">Total kas dan bank</td>
                                <td className="px-4 py-3 text-right">{rupiah(total)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>

                <div>
                    <h3 className="rk-display mb-2 font-semibold">Transfer dan modal terakhir</h3>
                    <div className="rk-panel">
                        <table className="w-full text-sm">
                            <tbody>
                                {recent.map((j) => (
                                    <tr key={j.id} className="border-t first:border-t-0">
                                        <td className="whitespace-nowrap px-4 py-2.5 text-[#6B7570]">{tanggal(j.date)}</td>
                                        <td className="px-4 py-2.5">{j.description}<p className="text-xs text-gray-400">{j.number}</p></td>
                                        <td className="whitespace-nowrap px-4 py-2.5 text-right">{angka(j.total)}</td>
                                        <td className="w-16 px-4 py-2.5 text-right">
                                            {isAdmin && <button className="text-[#B3261E] hover:underline" onClick={() => hapus(j)}>Hapus</button>}
                                        </td>
                                    </tr>
                                ))}
                                {recent.length === 0 && <tr><td className="p-8 text-center text-gray-400">Belum ada transfer atau modal.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            {mode && <Modal key={mode} mode={mode} accounts={accounts} onClose={() => setMode(null)} />}
        </AuthenticatedLayout>
    );
}
