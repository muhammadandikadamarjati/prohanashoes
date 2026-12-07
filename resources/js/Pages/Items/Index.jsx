import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { angka, rupiah, tanggal } from '@/lib/format';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const inputCls = 'w-full rounded-md border-gray-300 text-sm';
const hari = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const jml = (n) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });
const jenis = { material: 'Bahan baku', finished: 'Barang jadi' };
const Err = ({ e }) => (e ? <p className="mt-1 text-sm text-red-600">{e}</p> : null);

function ItemModal({ open, onClose, editing }) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        code: '', name: '', type: 'material', unit: 'pcs', is_active: true,
    });

    useEffect(() => {
        clearErrors();
        if (editing) setData({ code: editing.code, name: editing.name, type: editing.type, unit: editing.unit, is_active: editing.is_active });
        else reset();
    }, [editing, open]);

    if (!open) return null;

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => { reset(); onClose(); } };
        editing ? put(route('items.update', editing.id), opts) : post(route('items.store'), opts);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">{editing ? 'Edit barang' : 'Tambah barang'}</h3>
                <div><label className="text-sm text-gray-600">Kode</label>
                    <input className={inputCls} value={data.code} onChange={(e) => setData('code', e.target.value)} /><Err e={errors.code} /></div>
                <div><label className="text-sm text-gray-600">Nama barang</label>
                    <input className={inputCls} value={data.name} onChange={(e) => setData('name', e.target.value)} /><Err e={errors.name} /></div>
                <div className="grid grid-cols-2 gap-3">
                    <div><label className="text-sm text-gray-600">Jenis</label>
                        <select className={inputCls} value={data.type} onChange={(e) => setData('type', e.target.value)}>
                            <option value="material">Bahan baku</option><option value="finished">Barang jadi</option>
                        </select><Err e={errors.type} /></div>
                    <div><label className="text-sm text-gray-600">Satuan</label>
                        <input className={inputCls} value={data.unit} onChange={(e) => setData('unit', e.target.value)} placeholder="pcs, pasang, m2" /><Err e={errors.unit} /></div>
                </div>
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} /> Aktif
                </label>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan</button>
                </div>
            </form>
        </div>
    );
}

function AdjustModal({ item, onClose }) {
    const { data, setData, post, processing, errors } = useForm({
        item_id: item.id, direction: 'in', qty: '', unit_cost: item.rata ? Math.round(item.rata) : '', date: hari(), note: '',
    });
    const masuk = data.direction === 'in';

    const submit = (e) => {
        e.preventDefault();
        post(route('items.adjust'), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">Stok {item.name}</h3>
                <p className="text-sm text-[#6B7570]">Stok sekarang {jml(item.stok)} {item.unit}</p>
                <div><label className="text-sm text-gray-600">Jenis</label>
                    <select className={inputCls} value={data.direction} onChange={(e) => setData('direction', e.target.value)}>
                        <option value="in">Tambah / stok awal</option>
                        <option value="out">Kurangi (rusak, hilang, selisih)</option>
                    </select></div>
                <div><label className="text-sm text-gray-600">Jumlah ({item.unit})</label>
                    <input type="number" step="any" className={inputCls} value={data.qty} onChange={(e) => setData('qty', e.target.value)} /><Err e={errors.qty} /></div>
                {masuk ? (
                    <div><label className="text-sm text-gray-600">Harga per {item.unit} (Rp)</label>
                        <input type="number" step="any" className={inputCls} value={data.unit_cost} onChange={(e) => setData('unit_cost', e.target.value)} /><Err e={errors.unit_cost} /></div>
                ) : (
                    <p className="rounded-md bg-[#F7F8F5] p-2 text-sm text-[#6B7570]">Nilainya dihitung dari harga rata-rata, dicatat sebagai Beban Lain-lain.</p>
                )}
                <div><label className="text-sm text-gray-600">Tanggal</label>
                    <input type="date" className={inputCls} value={data.date} onChange={(e) => setData('date', e.target.value)} /><Err e={errors.date} /></div>
                <div><label className="text-sm text-gray-600">Catatan (boleh kosong)</label>
                    <input className={inputCls} value={data.note} onChange={(e) => setData('note', e.target.value)} /></div>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan</button>
                </div>
            </form>
        </div>
    );
}

export default function Index({ items, total, recent }) {
    const { errors, auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [adjust, setAdjust] = useState(null);

    const hapus = (i) => {
        if (confirm(`Hapus barang "${i.name}"?`)) router.delete(route('items.destroy', i.id), { preserveScroll: true });
    };
    const hapusSa = (j) => {
        if (confirm(`Hapus ${j.number}?`)) router.delete(route('items.adjust.destroy', j.id), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>Barang &amp; Stok</h2>}>
            <Head title="Barang & Stok" />
            <div className="mx-auto max-w-7xl space-y-4 p-6">
                <div className="rk-panel flex flex-wrap items-center justify-between gap-4 p-6">
                    <div>
                        <p className="text-sm text-[#6B7570]">Nilai persediaan</p>
                        <p className="rk-display mt-1 text-3xl font-semibold">{rupiah(total)}</p>
                    </div>
                    {isAdmin && (
                        <button onClick={() => { setEditing(null); setModal(true); }} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">+ Tambah barang</button>
                    )}
                </div>
                {(errors.delete || errors.type) && <div className="rounded-md bg-[#F6E4E2] p-3 text-sm text-[#B3261E]">{errors.delete || errors.type}</div>}

                {Object.entries(jenis).map(([t, label]) => (
                    <div key={t} className="rk-panel overflow-x-auto">
                        <div className="rk-display border-b border-[#DFE2DA] px-4 py-3 font-semibold">{label}</div>
                        <table className="w-full min-w-[640px] text-sm">
                            <thead className="text-left text-xs text-[#6B7570]">
                                <tr><th className="px-4 py-2 font-normal">Kode</th><th className="px-4 py-2 font-normal">Nama</th>
                                    <th className="px-4 py-2 text-right font-normal">Stok</th><th className="px-4 py-2 text-right font-normal">Harga rata-rata</th>
                                    <th className="px-4 py-2 text-right font-normal">Nilai</th><th /></tr>
                            </thead>
                            <tbody>
                                {items.filter((i) => i.type === t).map((i) => (
                                    <tr key={i.id} className="border-t">
                                        <td className="px-4 py-2 text-[#6B7570]">{i.code}</td>
                                        <td className="px-4 py-2">{i.name}{!i.is_active && <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">Nonaktif</span>}</td>
                                        <td className={`whitespace-nowrap px-4 py-2 text-right ${i.stok <= 0 ? 'text-[#B3261E]' : ''}`}>{jml(i.stok)} {i.unit}</td>
                                        <td className="px-4 py-2 text-right">{angka(Math.round(i.rata))}</td>
                                        <td className="px-4 py-2 text-right">{angka(i.nilai)}</td>
                                        <td className="space-x-3 whitespace-nowrap px-4 py-2 text-right">
                                            {isAdmin && (
                                                <>
                                                    <button className="text-[#123B33] hover:underline" onClick={() => setAdjust(i)}>Stok</button>
                                                    <button className="text-[#123B33] hover:underline" onClick={() => { setEditing(i); setModal(true); }}>Edit</button>
                                                    <button className="text-[#B3261E] hover:underline" onClick={() => hapus(i)}>Hapus</button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {items.filter((i) => i.type === t).length === 0 && <tr><td colSpan="6" className="p-6 text-center text-gray-400">Belum ada barang.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                ))}

                <div>
                    <h3 className="rk-display mb-2 font-semibold">Penyesuaian stok terakhir</h3>
                    <div className="rk-panel">
                        <table className="w-full text-sm">
                            <tbody>
                                {recent.map((j) => (
                                    <tr key={j.id} className="border-t first:border-t-0">
                                        <td className="whitespace-nowrap px-4 py-2.5 text-[#6B7570]">{tanggal(j.date)}</td>
                                        <td className="px-4 py-2.5">{j.description}<p className="text-xs text-gray-400">{j.number}</p></td>
                                        <td className="whitespace-nowrap px-4 py-2.5 text-right">{angka(j.total)}</td>
                                        <td className="w-16 px-4 py-2.5 text-right">{isAdmin && <button className="text-[#B3261E] hover:underline" onClick={() => hapusSa(j)}>Hapus</button>}</td>
                                    </tr>
                                ))}
                                {recent.length === 0 && <tr><td className="p-8 text-center text-gray-400">Belum ada penyesuaian.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            {isAdmin && <ItemModal open={modal} onClose={() => setModal(false)} editing={editing} />}
            {isAdmin && adjust && <AdjustModal key={adjust.id} item={adjust} onClose={() => setAdjust(null)} />}
        </AuthenticatedLayout>
    );
}
