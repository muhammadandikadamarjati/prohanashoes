import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/Pagination';
import { angka, tanggal } from '@/lib/format';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

const sumber = { transaction: 'Kas', transfer: 'Transfer', capital: 'Modal', manual: 'Manual', invoice: 'Faktur', payment: 'Pembayaran', cogs: 'HPP', production: 'Produksi', stock: 'Stok', depreciation: 'Penyusutan', asset: 'Aset', asset_out: 'Pelepasan aset' };
const kosong = () => ({ account_id: '', debit: '', credit: '' });
const hari = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function ManualModal({ accounts, onClose }) {
    const { data, setData, post, processing, errors } = useForm({
        date: hari(), description: '', lines: [kosong(), kosong()],
    });

    const ubah = (i, kolom, nilai) =>
        setData('lines', data.lines.map((l, x) => (x === i ? { ...l, [kolom]: nilai } : l)));
    const totalD = data.lines.reduce((a, l) => a + Number(l.debit || 0), 0);
    const totalK = data.lines.reduce((a, l) => a + Number(l.credit || 0), 0);
    const seimbang = totalD > 0 && Math.abs(totalD - totalK) < 0.005;
    const errBaris = Object.keys(errors).filter((k) => k.startsWith('lines.')).map((k) => errors[k])[0];

    const submit = (e) => {
        e.preventDefault();
        post(route('journals.store'), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">Jurnal manual</h3>

                <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                    <div>
                        <label className="text-sm text-gray-600">Tanggal</label>
                        <input type="date" className="w-full rounded-md border-gray-300 text-sm" value={data.date} onChange={(e) => setData('date', e.target.value)} />
                        {errors.date && <p className="mt-1 text-sm text-red-600">{errors.date}</p>}
                    </div>
                    <div>
                        <label className="text-sm text-gray-600">Keterangan</label>
                        <input className="w-full rounded-md border-gray-300 text-sm" value={data.description} onChange={(e) => setData('description', e.target.value)} />
                        {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
                    </div>
                </div>

                <div className="space-y-2">
                    {data.lines.map((l, i) => (
                        <div key={i} className="grid grid-cols-[1fr_7rem_7rem_1.5rem] items-center gap-2">
                            <select className="rounded-md border-gray-300 text-sm" value={l.account_id} onChange={(e) => ubah(i, 'account_id', e.target.value)}>
                                <option value="">Pilih akun</option>
                                {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
                            </select>
                            <input type="number" placeholder="Debit" className="rounded-md border-gray-300 text-sm" value={l.debit} onChange={(e) => ubah(i, 'debit', e.target.value)} />
                            <input type="number" placeholder="Kredit" className="rounded-md border-gray-300 text-sm" value={l.credit} onChange={(e) => ubah(i, 'credit', e.target.value)} />
                            {data.lines.length > 2 ? (
                                <button type="button" aria-label="Hapus baris" className="text-gray-400 hover:text-[#B3261E]"
                                    onClick={() => setData('lines', data.lines.filter((_, x) => x !== i))}>×</button>
                            ) : <span />}
                        </div>
                    ))}
                    <button type="button" className="text-sm text-[#123B33] underline" onClick={() => setData('lines', [...data.lines, kosong()])}>+ Tambah baris</button>
                </div>

                <div className={`flex justify-between rounded-md px-3 py-2 text-sm ${seimbang ? 'bg-[#E3F0EA] text-[#17735A]' : 'bg-[#F7F8F5] text-[#6B7570]'}`}>
                    <span>Debit {angka(totalD)} / Kredit {angka(totalK)}</span>
                    <span>{seimbang ? 'Seimbang' : `Selisih ${angka(Math.abs(totalD - totalK))}`}</span>
                </div>
                {(errors.lines || errBaris) && <p className="text-sm text-red-600">{errors.lines || errBaris}</p>}

                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing || !seimbang} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan jurnal</button>
                </div>
            </form>
        </div>
    );
}

export default function Journals({ journals, filters, accounts }) {
    const { errors, auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const [f, setF] = useState({ from: filters.from ?? '', to: filters.to ?? '', search: filters.search ?? '' });
    const [modal, setModal] = useState(false);

    const kirim = (next) => {
        setF(next);
        router.get(route('journals.index'), Object.fromEntries(Object.entries(next).filter(([, v]) => v !== '')),
            { preserveState: true, preserveScroll: true, replace: true });
    };

    const hapus = (j) => {
        if (confirm(`Hapus jurnal ${j.number}?`)) router.delete(route('journals.destroy', j.id), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>Jurnal Umum</h2>}>
            <Head title="Jurnal Umum" />
            <div className="mx-auto max-w-7xl space-y-4 p-6">
                <div className="rk-panel flex flex-wrap items-end gap-3 p-4">
                    <input placeholder="Cari nomor atau keterangan, lalu Enter" className="w-72 rounded-md border-gray-300 text-sm"
                        value={f.search} onChange={(e) => setF({ ...f, search: e.target.value })}
                        onKeyDown={(e) => e.key === 'Enter' && kirim(f)} />
                    <input type="date" className="rounded-md border-gray-300 text-sm" value={f.from} onChange={(e) => kirim({ ...f, from: e.target.value })} />
                    <span className="text-sm text-gray-400">s/d</span>
                    <input type="date" className="rounded-md border-gray-300 text-sm" value={f.to} onChange={(e) => kirim({ ...f, to: e.target.value })} />
                    <a href={route('pdf.journals', Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '')))} className="rounded-md border px-3 py-2 text-sm hover:bg-[#F7F8F5]">Unduh PDF</a>
                    {isAdmin && (
                        <button onClick={() => setModal(true)} className="ml-auto rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">+ Jurnal manual</button>
                    )}
                </div>

                {errors.delete && <div className="rounded-md bg-[#F6E4E2] p-3 text-sm text-[#B3261E]">{errors.delete}</div>}

                {journals.data.map((j) => (
                    <div key={j.id} className="rk-panel overflow-hidden">
                        <div className="flex flex-wrap items-baseline gap-x-4 border-b border-[#DFE2DA] bg-[#F7F8F5] px-4 py-2 text-sm">
                            <span className="font-medium">{j.number}</span>
                            <span className="text-[#6B7570]">{tanggal(j.date)}</span>
                            <span className="rounded-full bg-white px-2 py-0.5 text-xs text-[#6B7570] ring-1 ring-[#DFE2DA]">{sumber[j.source_type] ?? 'Manual'}</span>
                            <span className="flex-1 truncate">{j.description}</span>
                            {isAdmin && !['transaction', 'invoice', 'payment', 'cogs', 'production', 'stock', 'depreciation', 'asset', 'asset_out'].includes(j.source_type) && (
                                <button className="text-[#B3261E] hover:underline" onClick={() => hapus(j)}>Hapus</button>
                            )}
                        </div>
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-xs text-[#6B7570]">
                                    <th className="px-4 py-1.5 text-left font-normal">Akun</th>
                                    <th className="w-36 px-4 py-1.5 text-right font-normal">Debit</th>
                                    <th className="w-36 px-4 py-1.5 text-right font-normal">Kredit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {[...j.lines].sort((a, b) => Number(b.debit) - Number(a.debit)).map((l) => (
                                    <tr key={l.id}>
                                        <td className={`px-4 py-1.5 ${Number(l.credit) > 0 ? 'pl-10' : ''}`}>{l.account.code} {l.account.name}</td>
                                        <td className="px-4 py-1.5 text-right">{angka(l.debit)}</td>
                                        <td className="px-4 py-1.5 text-right">{angka(l.credit)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ))}
                {journals.data.length === 0 && <p className="rk-panel p-10 text-center text-gray-400">Tidak ada jurnal pada filter ini.</p>}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-gray-500">{journals.from ?? 0}–{journals.to ?? 0} dari {journals.total} jurnal</p>
                    <Pagination links={journals.links} />
                </div>
            </div>
            {isAdmin && modal && <ManualModal accounts={accounts} onClose={() => setModal(false)} />}
        </AuthenticatedLayout>
    );
}
