import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
const inputCls = 'w-full rounded-md border-gray-300 text-sm';
const kecil = (u) => u.replace(/^\/foto\/(\d+)/, '/foto/$1/kecil');

async function ubahUkuran(file, sisi, mutu) {
    const bmp = await createImageBitmap(file);
    const skala = Math.min(1, sisi / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * skala));
    c.height = Math.max(1, Math.round(bmp.height * skala));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', mutu);
}

function FormModal({ open, onClose, editing, kategori }) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '', category: '', description: '', price: '', is_active: true, is_featured: false,
        image_data: '', thumb_data: '', remove_image: false,
    });
    const [galat, setGalat] = useState('');
    const [sedang, setSedang] = useState(false);
    const berkas = useRef(null);

    useEffect(() => {
        clearErrors();
        setGalat('');
        if (editing) {
            setData({
                name: editing.name, category: editing.category ?? '', description: editing.description ?? '', price: Number(editing.price),
                is_active: !!editing.is_active, is_featured: !!editing.is_featured, image_data: '', thumb_data: '', remove_image: false,
            });
        } else reset();
    }, [editing, open]);

    if (!open) return null;

    const pratinjau = data.thumb_data || (editing?.image_url && !data.remove_image ? kecil(editing.image_url) : '');

    const pilih = async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        if (!f.type.startsWith('image/')) return setGalat('File harus berupa gambar.');
        if (f.size > 15 * 1024 * 1024) return setGalat('Ukuran foto maksimal 15 MB.');
        setGalat('');
        setSedang(true);
        try {
            const besar = await ubahUkuran(f, 900, 0.82);
            const mungil = await ubahUkuran(f, 240, 0.8);
            setData((d) => ({ ...d, image_data: besar, thumb_data: mungil, remove_image: false }));
        } catch {
            setGalat('Foto tidak bisa dibaca. Gunakan format JPG atau PNG.');
        } finally {
            setSedang(false);
        }
    };

    const hapusFoto = () => setData((d) => ({ ...d, image_data: '', thumb_data: '', remove_image: !!editing?.image_url }));

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => { reset(); onClose(); } };
        editing ? put(route('products.update', editing.id), opts) : post(route('products.store'), opts);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="max-h-[92vh] w-full max-w-md space-y-4 overflow-y-auto rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">{editing ? 'Edit produk' : 'Tambah produk'}</h3>

                <div>
                    <label className="text-sm text-gray-600">Foto</label>
                    <div className="mt-1 flex items-center gap-4">
                        <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-md bg-[#F2F3EF] text-xs text-gray-400">
                            {pratinjau ? <img src={pratinjau} alt="" className="h-full w-full object-cover" /> : (sedang ? 'Memproses...' : 'Belum ada')}
                        </div>
                        <div className="space-y-2 text-sm">
                            <input ref={berkas} type="file" accept="image/*" className="hidden" onChange={pilih} />
                            <button type="button" disabled={sedang} onClick={() => berkas.current?.click()} className="rounded-md border px-3 py-1.5 disabled:opacity-50">{pratinjau ? 'Ganti foto' : 'Pilih foto'}</button>
                            {pratinjau && !sedang && <button type="button" className="ml-2 text-[#B3261E] hover:underline" onClick={hapusFoto}>Hapus foto</button>}
                            <p className="text-xs text-gray-400">JPG atau PNG, diperkecil otomatis.</p>
                        </div>
                    </div>
                    {galat && <p className="mt-1 text-sm text-red-600">{galat}</p>}
                    {(errors.image_data || errors.thumb_data) && <p className="mt-1 text-sm text-red-600">{errors.image_data || errors.thumb_data}</p>}
                </div>

                <div><label className="text-sm text-gray-600">Nama</label>
                    <input className={inputCls} value={data.name} onChange={(e) => setData('name', e.target.value)} />
                    {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}</div>
                <div><label className="text-sm text-gray-600">Kategori</label>
                    <input list="kat-produk" className={inputCls} value={data.category} onChange={(e) => setData('category', e.target.value)} placeholder="Contoh: Sepatu, Sandal, Tas" />
                    <datalist id="kat-produk">{kategori.map((k) => <option key={k} value={k} />)}</datalist>
                    {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category}</p>}</div>
                <div><label className="text-sm text-gray-600">Keterangan singkat</label>
                    <input className={inputCls} value={data.description} onChange={(e) => setData('description', e.target.value)} />
                    {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}</div>
                <div><label className="text-sm text-gray-600">Harga (Rp)</label>
                    <input type="number" className={inputCls} value={data.price} onChange={(e) => setData('price', e.target.value)} />
                    {errors.price && <p className="mt-1 text-sm text-red-600">{errors.price}</p>}</div>

                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} /> Tampilkan di website
                </label>
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={data.is_featured} onChange={(e) => setData('is_featured', e.target.checked)} /> Tandai sebagai unggulan (tampil lebih dulu)
                </label>

                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing || sedang} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan</button>
                </div>
            </form>
        </div>
    );
}

export default function Index({ products }) {
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const kategori = [...new Set(products.map((p) => p.category).filter(Boolean))];

    const hapus = (p) => {
        if (confirm(`Hapus produk "${p.name}"?`)) router.delete(route('products.destroy', p.id), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>Produk</h2>}>
            <Head title="Produk" />
            <div className="mx-auto max-w-7xl space-y-4 p-6">
                <div className="flex items-center justify-between">
                    <a href="/produk" target="_blank" className="text-sm text-[#123B33] underline">Lihat di website</a>
                    <button onClick={() => { setEditing(null); setModal(true); }} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">+ Tambah produk</button>
                </div>

                <div className="rk-panel overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F7F8F5] text-left text-gray-600">
                            <tr><th className="p-3">Produk</th><th className="p-3 text-right">Harga</th><th className="p-3">Status</th><th className="p-3"></th></tr>
                        </thead>
                        <tbody>
                            {products.map((p) => (
                                <tr key={p.id} className="border-t">
                                    <td className="p-3">
                                        <div className="flex items-center gap-3">
                                            {p.image_url
                                                ? <img src={kecil(p.image_url)} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" />
                                                : <span className="h-10 w-10 shrink-0 rounded-md bg-[#F2F3EF]" />}
                                            <div>{p.name}<p className="text-xs text-gray-400">{[p.category, p.description].filter(Boolean).join(' · ')}</p></div>
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap p-3 text-right">{rupiah(p.price)}</td>
                                    <td className="space-x-1 whitespace-nowrap p-3">
                                        <span className={`rounded-full px-2 py-0.5 text-xs ${p.is_active ? 'bg-[#E3F0EA] text-[#17735A]' : 'bg-gray-100 text-gray-500'}`}>{p.is_active ? 'Tampil' : 'Disembunyikan'}</span>
                                        {!!p.is_featured && <span className="rounded-full bg-[#F4E9CF] px-2 py-0.5 text-xs text-[#8A6D2B]">Unggulan</span>}
                                    </td>
                                    <td className="space-x-3 whitespace-nowrap p-3 text-right">
                                        <button className="text-[#123B33] hover:underline" onClick={() => { setEditing(p); setModal(true); }}>Edit</button>
                                        <button className="text-[#B3261E] hover:underline" onClick={() => hapus(p)}>Hapus</button>
                                    </td>
                                </tr>
                            ))}
                            {products.length === 0 && <tr><td colSpan="4" className="p-10 text-center text-gray-400">Belum ada produk.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>
            <FormModal open={modal} onClose={() => setModal(false)} editing={editing} kategori={kategori} />
        </AuthenticatedLayout>
    );
}
