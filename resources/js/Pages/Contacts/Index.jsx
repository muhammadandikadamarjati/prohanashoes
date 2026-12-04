import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const inputCls = 'w-full rounded-md border-gray-300 text-sm';

function FormModal({ open, onClose, editing }) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '', type: 'customer', phone: '', address: '',
    });

    useEffect(() => {
        clearErrors();
        if (editing) setData({ name: editing.name, type: editing.type, phone: editing.phone ?? '', address: editing.address ?? '' });
        else reset();
    }, [editing, open]);

    if (!open) return null;

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => { reset(); onClose(); } };
        editing ? put(route('contacts.update', editing.id), opts) : post(route('contacts.store'), opts);
    };
    const err = (k) => errors[k] && <p className="mt-1 text-sm text-red-600">{errors[k]}</p>;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">{editing ? 'Edit kontak' : 'Tambah kontak'}</h3>
                <div><label className="text-sm text-gray-600">Nama</label>
                    <input className={inputCls} value={data.name} onChange={(e) => setData('name', e.target.value)} />{err('name')}</div>
                <div><label className="text-sm text-gray-600">Jenis</label>
                    <select className={inputCls} value={data.type} onChange={(e) => setData('type', e.target.value)}>
                        <option value="customer">Pelanggan</option>
                        <option value="supplier">Pemasok</option>
                    </select>{err('type')}</div>
                <div><label className="text-sm text-gray-600">Telepon</label>
                    <input className={inputCls} value={data.phone} onChange={(e) => setData('phone', e.target.value)} />{err('phone')}</div>
                <div><label className="text-sm text-gray-600">Alamat</label>
                    <input className={inputCls} value={data.address} onChange={(e) => setData('address', e.target.value)} />{err('address')}</div>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan</button>
                </div>
            </form>
        </div>
    );
}

export default function Index({ contacts }) {
    const { errors, auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);

    const hapus = (c) => {
        if (confirm(`Hapus kontak "${c.name}"?`)) router.delete(route('contacts.destroy', c.id), { preserveScroll: true });
    };

    const grup = (type, label) => (
        <div className="rk-panel p-5">
            <h3 className="rk-display mb-3 font-semibold">{label}</h3>
            <table className="w-full text-sm">
                <tbody>
                    {contacts.filter((c) => c.type === type).map((c) => (
                        <tr key={c.id} className="border-t">
                            <td className="py-2">{c.name}
                                <p className="text-xs text-gray-400">{[c.phone, c.address].filter(Boolean).join(' · ') || 'Belum ada kontak'} · {c.invoices_count} faktur</p>
                            </td>
                            <td className="space-x-3 py-2 text-right">
                                {isAdmin && (
                                    <>
                                        <button className="text-[#123B33] hover:underline" onClick={() => { setEditing(c); setModal(true); }}>Edit</button>
                                        <button className="text-[#B3261E] hover:underline" onClick={() => hapus(c)}>Hapus</button>
                                    </>
                                )}
                            </td>
                        </tr>
                    ))}
                    {contacts.filter((c) => c.type === type).length === 0 && (
                        <tr><td className="py-4 text-center text-gray-400">Belum ada data.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );

    return (
        <AuthenticatedLayout header={<h2>Kontak</h2>}>
            <Head title="Kontak" />
            <div className="mx-auto max-w-7xl space-y-4 p-6">
                {isAdmin && (
                    <div className="flex justify-end">
                        <button onClick={() => { setEditing(null); setModal(true); }} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">+ Tambah kontak</button>
                    </div>
                )}
                {errors.delete && <div className="rounded-md bg-[#F6E4E2] p-3 text-sm text-[#B3261E]">{errors.delete}</div>}
                <div className="grid gap-4 md:grid-cols-2">
                    {grup('customer', 'Pelanggan')}
                    {grup('supplier', 'Pemasok')}
                </div>
            </div>
            {isAdmin && <FormModal open={modal} onClose={() => setModal(false)} editing={editing} />}
        </AuthenticatedLayout>
    );
}
