import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { angka, rupiah, tanggal } from '@/lib/format';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

const inputCls = 'w-full rounded-md border-gray-300 text-sm';
const hari = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const bulan = (ym) => new Date(ym + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
const Err = ({ e }) => (e ? <p className="mt-1 text-sm text-red-600">{e}</p> : null);
const status = {
    active: ['Aktif', 'bg-[#E3F0EA] text-[#17735A]'],
    full: ['Habis disusutkan', 'bg-[#F4E9CF] text-[#8A6D2B]'],
    disposed: ['Dilepas', 'bg-gray-100 text-gray-500'],
};

function AssetModal({ editing, cashAccounts, onClose }) {
    const { data, setData, post, put, processing, errors } = useForm({
        code: editing?.code ?? '', name: editing?.name ?? '', acquired_at: hari(), cost: '', salvage: '',
        life_months: '', paid_from: cashAccounts[0]?.id ?? 'equity',
    });
    const perBulan = (Number(data.cost || 0) - Number(data.salvage || 0)) / Number(data.life_months || 0);

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: onClose };
        editing ? put(route('assets.update', editing.id), opts) : post(route('assets.store'), opts);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">{editing ? 'Edit aset' : 'Tambah aset tetap'}</h3>
                <div className="grid grid-cols-[8rem_1fr] gap-3">
                    <div><label className="text-sm text-gray-600">Kode</label>
                        <input className={inputCls} value={data.code} onChange={(e) => setData('code', e.target.value)} /><Err e={errors.code} /></div>
                    <div><label className="text-sm text-gray-600">Nama aset</label>
                        <input className={inputCls} value={data.name} onChange={(e) => setData('name', e.target.value)} /><Err e={errors.name} /></div>
                </div>

                {!editing && (
                    <>
                        <div><label className="text-sm text-gray-600">Tanggal perolehan</label>
                            <input type="date" className={inputCls} value={data.acquired_at} onChange={(e) => setData('acquired_at', e.target.value)} /><Err e={errors.acquired_at} /></div>
                        <div className="grid grid-cols-2 gap-3">
                            <div><label className="text-sm text-gray-600">Harga perolehan (Rp)</label>
                                <input type="number" className={inputCls} value={data.cost} onChange={(e) => setData('cost', e.target.value)} /><Err e={errors.cost} /></div>
                            <div><label className="text-sm text-gray-600">Nilai sisa (Rp)</label>
                                <input type="number" className={inputCls} value={data.salvage} onChange={(e) => setData('salvage', e.target.value)} placeholder="0" /><Err e={errors.salvage} /></div>
                        </div>
                        <div><label className="text-sm text-gray-600">Umur ekonomis (bulan)</label>
                            <input type="number" className={inputCls} value={data.life_months} onChange={(e) => setData('life_months', e.target.value)} placeholder="contoh: 60 untuk 5 tahun" /><Err e={errors.life_months} /></div>
                        {perBulan > 0 && isFinite(perBulan) && (
                            <p className="rounded-md bg-[#F7F8F5] px-3 py-2 text-sm text-[#6B7570]">Penyusutan sekitar {rupiah(perBulan)} per bulan.</p>
                        )}
                        <div><label className="text-sm text-gray-600">Dibayar dari</label>
                            <select className={inputCls} value={data.paid_from} onChange={(e) => setData('paid_from', e.target.value)}>
                                {cashAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                                <option value="equity">Aset yang sudah dimiliki (dicatat sebagai modal)</option>
                            </select><Err e={errors.paid_from} /></div>
                    </>
                )}

                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan</button>
                </div>
            </form>
        </div>
    );
}

function DisposeModal({ asset, onClose }) {
    const { data, setData, post, processing, errors } = useForm({ date: hari() < asset.acquired_at ? asset.acquired_at : hari() });

    const submit = (e) => {
        e.preventDefault();
        post(route('assets.dispose', asset.id), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">Lepas aset</h3>
                <p className="text-sm text-[#6B7570]">{asset.name}. Sisa nilai buku {rupiah(asset.book)} akan dicatat sebagai Beban Lain-lain. Untuk aset yang dijual, catat hasil penjualannya dengan jurnal manual.</p>
                <div><label className="text-sm text-gray-600">Tanggal pelepasan</label>
                    <input type="date" className={inputCls} value={data.date} onChange={(e) => setData('date', e.target.value)} /><Err e={errors.date} /></div>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing} className="rounded-md bg-[#B3261E] px-4 py-2 text-sm text-white disabled:opacity-50">Lepas aset</button>
                </div>
            </form>
        </div>
    );
}

export default function Index({ assets, summary, months, cashAccounts }) {
    const { errors, auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [dispose, setDispose] = useState(null);
    const [bln, setBln] = useState(hari().slice(0, 7));

    const hitung = () => router.post(route('assets.depreciate'), { month: bln }, { preserveScroll: true });
    const hapus = (a) => {
        if (confirm(`Hapus aset "${a.name}"?`)) router.delete(route('assets.destroy', a.id), { preserveScroll: true });
    };
    const hapusBulan = (m) => {
        if (confirm(`Hapus penyusutan ${bulan(m.ym)}?`)) router.delete(route('assets.depreciation.undo', m.ym), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>Aset Tetap</h2>}>
            <Head title="Aset Tetap" />
            <div className="mx-auto max-w-7xl space-y-4 p-6">
                <div className="rk-panel grid md:grid-cols-3">
                    <div className="p-6"><p className="text-sm text-[#6B7570]">Nilai buku aset</p>
                        <p className="rk-display mt-1 text-3xl font-semibold">{rupiah(summary.book)}</p></div>
                    <div className="border-t border-[#DFE2DA] p-6 md:border-l md:border-t-0"><p className="text-sm text-[#6B7570]">Harga perolehan</p>
                        <p className="rk-display mt-1 text-2xl font-semibold">{rupiah(summary.cost)}</p></div>
                    <div className="border-t border-[#DFE2DA] p-6 md:border-l md:border-t-0"><p className="text-sm text-[#6B7570]">Akumulasi penyusutan</p>
                        <p className="rk-display mt-1 text-2xl font-semibold">{rupiah(summary.accumulated)}</p></div>
                </div>

                {(errors.delete || errors.month) && <div className="rounded-md bg-[#F6E4E2] p-3 text-sm text-[#B3261E]">{errors.delete || errors.month}</div>}

                {isAdmin && (
                    <div className="rk-panel flex flex-wrap items-end gap-3 p-4">
                        <div>
                            <label className="block text-xs text-gray-500">Hitung penyusutan sampai bulan</label>
                            <input type="month" className="rounded-md border-gray-300 text-sm" value={bln} onChange={(e) => setBln(e.target.value)} />
                        </div>
                        <button onClick={hitung} className="rounded-md border border-[#123B33] px-4 py-2 text-sm text-[#123B33] hover:bg-[#123B33] hover:text-white">Hitung penyusutan</button>
                        <p className="text-xs text-[#6B7570]">Mulai bulan setelah aset dibeli. Bulan yang terlewat ikut dihitung.</p>
                        <button onClick={() => { setEditing(null); setModal(true); }} className="ml-auto rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">+ Tambah aset</button>
                    </div>
                )}

                <div className="rk-panel overflow-x-auto">
                    <table className="w-full min-w-[900px] text-sm">
                        <thead className="bg-[#F7F8F5] text-left text-gray-600">
                            <tr>
                                <th className="p-3">Aset</th><th className="p-3">Dibeli</th><th className="p-3 text-right">Harga</th>
                                <th className="p-3 text-right">Per bulan</th><th className="p-3 text-right">Akumulasi</th>
                                <th className="p-3 text-right">Nilai buku</th><th className="p-3">Status</th><th />
                            </tr>
                        </thead>
                        <tbody>
                            {assets.map((a) => (
                                <tr key={a.id} className="border-t">
                                    <td className="p-3">{a.name}<p className="text-xs text-gray-400">{a.code} · {a.life_months} bulan</p></td>
                                    <td className="whitespace-nowrap p-3">{tanggal(a.acquired_at)}</td>
                                    <td className="p-3 text-right">{angka(a.cost)}</td>
                                    <td className="p-3 text-right">{angka(a.monthly)}</td>
                                    <td className="p-3 text-right">{angka(a.accumulated)}</td>
                                    <td className="p-3 text-right font-medium">{angka(a.book)}</td>
                                    <td className="p-3"><span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${status[a.status][1]}`}>{status[a.status][0]}</span></td>
                                    <td className="space-x-3 whitespace-nowrap p-3 text-right">
                                        {isAdmin && (
                                            <>
                                                <button className="text-[#123B33] hover:underline" onClick={() => { setEditing(a); setModal(true); }}>Edit</button>
                                                {a.status !== 'disposed' && <button className="text-[#123B33] hover:underline" onClick={() => setDispose(a)}>Lepas</button>}
                                                {a.can_delete && <button className="text-[#B3261E] hover:underline" onClick={() => hapus(a)}>Hapus</button>}
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {assets.length === 0 && <tr><td colSpan="8" className="p-10 text-center text-gray-400">Belum ada aset tetap.</td></tr>}
                        </tbody>
                    </table>
                </div>

                <div>
                    <h3 className="rk-display mb-2 font-semibold">Penyusutan yang sudah dicatat</h3>
                    <div className="rk-panel">
                        <table className="w-full text-sm">
                            <tbody>
                                {months.map((m, i) => (
                                    <tr key={m.ym} className="border-t first:border-t-0">
                                        <td className="px-4 py-2.5">{bulan(m.ym)}</td>
                                        <td className="px-4 py-2.5 text-[#6B7570]">{m.jumlah} aset</td>
                                        <td className="px-4 py-2.5 text-right">{angka(m.total)}</td>
                                        <td className="w-16 px-4 py-2.5 text-right">
                                            {isAdmin && i === 0 && <button className="text-[#B3261E] hover:underline" onClick={() => hapusBulan(m)}>Hapus</button>}
                                        </td>
                                    </tr>
                                ))}
                                {months.length === 0 && <tr><td className="p-8 text-center text-gray-400">Belum ada penyusutan.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            {isAdmin && modal && <AssetModal key={editing?.id ?? 'baru'} editing={editing} cashAccounts={cashAccounts} onClose={() => setModal(false)} />}
            {isAdmin && dispose && <DisposeModal key={dispose.id} asset={dispose} onClose={() => setDispose(null)} />}
        </AuthenticatedLayout>
    );
}
