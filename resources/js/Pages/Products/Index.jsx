import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
const inputCls = 'w-full rounded-md border-gray-300 text-sm';

function FormModal({ open, onClose, editing }) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '', description: '', price: '', is_active: true,
    });

    useEffect(() => {
        clearErrors();
        if (editing) {
            setData({ name: editing.name, description: editing.description ?? '', price: Number(editing.price), is_active: !!editing.is_active });
        } else reset();
    }, [editing, open]);

    if (!open) return null;

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => { reset(); onClose(); } };
        editing ? put(route('products.update', editing.id), opts) : post(route('products.store'), opts);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">{editing ? 'Edit produk' : 'Tambah produk'}</h3>
                <div>
                    <label className="text-sm text-gray-600">Nama</label>
                    <input className={inputCls} value={data.name} onChange={(e) => setData('name', e.target.value)} />
                    {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
                </div>
                <div>
                    <label className="text-sm text-gray-600">Keterangan singkat</label>
                    <input className={inputCls} value={data.description} onChange={(e) => setData('description', e.target.value)} />
                    {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
                </div>
                <div>
                    <label className="text-sm text-gray-600">Harga (Rp)</label>
                    <input type="number" className={inputCls} value={data.price} onChange={(e) => setData('price', e.target.value)} />
                    {errors.price && <p className="mt-1 text-sm text-red-600">{errors.price}</p>}
                </div>
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} />
                    Tampilkan di website
                </label>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan</button>
                </div>
            </form>
        </div>
    );
}

export default function Index({ products }) {
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);

    const hapus = (p) => {
        if (confirm(`Hapus produk "${p.name}"?`)) router.delete(route('products.destroy', p.id), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>Produk</h2>}>
            <Head title="Produk" />
            <div className="mx-auto max-w-7xl space-y-4 p-6">
                <div className="flex items-center justify-between">
                    <a href="/produk" target="_blank" className="text-sm text-[#123B33] underline">Lihat di website</a>
                    <button onClick={() => { setEditing(null); setModal(true); }}
                        className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">+ Tambah produk</button>
                </div>

                <div className="rk-panel overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F7F8F5] text-left text-gray-600">
                            <tr><th className="p-3">Produk</th><th className="p-3 text-right">Harga</th><th className="p-3">Status</th><th className="p-3"></th></tr>
                        </thead>
                        <tbody>
                            {products.map((p) => (
                                <tr key={p.id} className="border-t">
                                    <td className="p-3">{p.name}<p className="text-xs text-gray-400">{p.description}</p></td>
                                    <td className="whitespace-nowrap p-3 text-right">{rupiah(p.price)}</td>
                                    <td className="p-3">
                                        <span className={`rounded-full px-2 py-0.5 text-xs ${p.is_active ? 'bg-[#E3F0EA] text-[#17735A]' : 'bg-gray-100 text-gray-500'}`}>
                                            {p.is_active ? 'Tampil' : 'Disembunyikan'}
                                        </span>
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
            <FormModal open={modal} onClose={() => setModal(false)} editing={editing} />
        </AuthenticatedLayout>
    );
}
