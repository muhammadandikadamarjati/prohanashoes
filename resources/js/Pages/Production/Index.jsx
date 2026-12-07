import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/Pagination';
import { angka, rupiah, tanggal } from '@/lib/format';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

const inputCls = 'w-full rounded-md border-gray-300 text-sm';
const hari = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const jml = (n) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });

function Modal({ items, onClose }) {
    const hasil = items.filter((i) => i.type === 'finished');
    const bahan = items.filter((i) => i.type === 'material');
    const { data, setData, post, processing, errors } = useForm({
        date: hari(), item_id: hasil[0]?.id ?? '', qty: '', note: '', lines: [{ item_id: '', qty: '' }],
    });

    const ubah = (i, k, v) => setData('lines', data.lines.map((l, x) => (x === i ? { ...l, [k]: v } : l)));
    const cari = (id) => bahan.find((b) => String(b.id) === String(id));
    const biaya = data.lines.reduce((a, l) => a + Number(l.qty || 0) * (cari(l.item_id)?.rata ?? 0), 0);
    const errBaris = Object.keys(errors).filter((k) => k.startsWith('lines.')).map((k) => errors[k])[0];

    const submit = (e) => {
        e.preventDefault();
        post(route('production.store'), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">Catat produksi</h3>

                {hasil.length === 0 ? (
                    <p className="rounded-md bg-[#F4E9CF] p-3 text-sm text-[#8A6D2B]">Belum ada barang jadi aktif. Tambahkan dulu di Barang &amp; Stok dengan jenis Barang jadi.</p>
                ) : (
                    <>
                        <div className="grid gap-3 sm:grid-cols-[1fr_8rem_10rem]">
                            <div><label className="text-sm text-gray-600">Barang jadi yang dihasilkan</label>
                                <select className={inputCls} value={data.item_id} onChange={(e) => setData('item_id', e.target.value)}>
                                    {hasil.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                                </select>{errors.item_id && <p className="mt-1 text-sm text-red-600">{errors.item_id}</p>}</div>
                            <div><label className="text-sm text-gray-600">Jumlah</label>
                                <input type="number" step="any" className={inputCls} value={data.qty} onChange={(e) => setData('qty', e.target.value)} />
                                {errors.qty && <p className="mt-1 text-sm text-red-600">{errors.qty}</p>}</div>
                            <div><label className="text-sm text-gray-600">Tanggal</label>
                                <input type="date" className={inputCls} value={data.date} onChange={(e) => setData('date', e.target.value)} />
                                {errors.date && <p className="mt-1 text-sm text-red-600">{errors.date}</p>}</div>
                        </div>

                        <div className="space-y-2">
                            <p className="text-sm text-gray-600">Bahan yang dipakai</p>
                            {data.lines.map((l, i) => {
                                const b = cari(l.item_id);
                                return (
                                    <div key={i} className="grid grid-cols-[1fr_7rem_1.5rem] items-center gap-2">
                                        <select className="rounded-md border-gray-300 text-sm" value={l.item_id} onChange={(e) => ubah(i, 'item_id', e.target.value)}>
                                            <option value="">Pilih bahan</option>
                                            {bahan.map((m) => <option key={m.id} value={m.id}>{m.name} (stok {jml(m.stok)} {m.unit})</option>)}
                                        </select>
                                        <input type="number" step="any" placeholder={b ? b.unit : 'Jumlah'} className="rounded-md border-gray-300 text-sm"
                                            value={l.qty} onChange={(e) => ubah(i, 'qty', e.target.value)} />
                                        {data.lines.length > 1 ? (
                                            <button type="button" aria-label="Hapus baris" className="text-gray-400 hover:text-[#B3261E]"
                                                onClick={() => setData('lines', data.lines.filter((_, x) => x !== i))}>×</button>
                                        ) : <span />}
                                    </div>
                                );
                            })}
                            <button type="button" className="text-sm text-[#123B33] underline" onClick={() => setData('lines', [...data.lines, { item_id: '', qty: '' }])}>+ Tambah bahan</button>
                        </div>

                        <div className="rounded-md bg-[#F7F8F5] px-3 py-2 text-sm text-[#6B7570]">
                            Perkiraan biaya bahan {rupiah(biaya)}
                            {Number(data.qty) > 0 && biaya > 0 && <> · sekitar {rupiah(biaya / Number(data.qty))} per unit</>}
                        </div>
                        {(errors.lines || errBaris) && <p className="text-sm text-red-600">{errors.lines || errBaris}</p>}
                        <div><label className="text-sm text-gray-600">Catatan (boleh kosong)</label>
                            <input className={inputCls} value={data.note} onChange={(e) => setData('note', e.target.value)} /></div>
                    </>
                )}

                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing || hasil.length === 0} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan produksi</button>
                </div>
            </form>
        </div>
    );
}

export default function Index({ productions, items }) {
    const { errors, auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const [modal, setModal] = useState(false);

    const hapus = (p) => {
        if (confirm(`Hapus produksi ${p.number}?`)) router.delete(route('production.destroy', p.id), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>Produksi</h2>}>
            <Head title="Produksi" />
            <div className="mx-auto max-w-5xl space-y-4 p-6">
                {isAdmin && (
                    <div className="flex justify-end">
                        <button onClick={() => setModal(true)} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">+ Catat produksi</button>
                    </div>
                )}
                {errors.delete && <div className="rounded-md bg-[#F6E4E2] p-3 text-sm text-[#B3261E]">{errors.delete}</div>}

                {productions.data.map((p) => (
                    <div key={p.id} className="rk-panel overflow-hidden">
                        <div className="flex flex-wrap items-baseline gap-x-4 border-b border-[#DFE2DA] bg-[#F7F8F5] px-4 py-2 text-sm">
                            <span className="font-medium">{p.number}</span>
                            <span className="text-[#6B7570]">{tanggal(p.date)}</span>
                            <span className="flex-1 truncate">{p.note}</span>
                            {isAdmin && <button className="text-[#B3261E] hover:underline" onClick={() => hapus(p)}>Hapus</button>}
                        </div>
                        <div className="grid gap-4 p-4 text-sm md:grid-cols-2">
                            <div>
                                <p className="text-[#6B7570]">Dihasilkan</p>
                                <p className="rk-display text-lg font-semibold">{p.item}, {jml(p.qty)} {p.unit}</p>
                                <p className="text-[#6B7570]">Biaya {rupiah(p.total_cost)} ({rupiah(Math.round(p.unit_cost))} per {p.unit})</p>
                            </div>
                            <div>
                                <p className="mb-1 text-[#6B7570]">Bahan dipakai</p>
                                {p.bahan.map((b, i) => (
                                    <div key={i} className="flex justify-between py-0.5">
                                        <span>{b.name} · {jml(b.qty)} {b.unit}</span><span>{angka(b.amount)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
                {productions.data.length === 0 && <p className="rk-panel p-10 text-center text-gray-400">Belum ada produksi.</p>}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-gray-500">{productions.from ?? 0}–{productions.to ?? 0} dari {productions.total} produksi</p>
                    <Pagination links={productions.links} />
                </div>
            </div>
            {isAdmin && modal && <Modal items={items} onClose={() => setModal(false)} />}
        </AuthenticatedLayout>
    );
}
