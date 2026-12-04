import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const inputCls = 'w-full rounded-md border-gray-300 text-sm';

function FormModal({ open, onClose, editing, accounts }) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '', type: 'in', account_id: '',
    });

    useEffect(() => {
        clearErrors();
        if (editing) setData({ name: editing.name, type: editing.type, account_id: editing.account_id ?? '' });
        else reset();
    }, [editing, open]);

    if (!open) return null;

    const tipeAkun = data.type === 'in' ? ['revenue'] : ['cogs', 'expense'];
    const pilihan = accounts.filter((a) => tipeAkun.includes(a.type));

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => { reset(); onClose(); } };
        editing ? put(route('categories.update', editing.id), opts) : post(route('categories.store'), opts);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">{editing ? 'Edit kategori' : 'Tambah kategori'}</h3>

                <div>
                    <label className="text-sm text-gray-600">Nama</label>
                    <input className={inputCls} value={data.name} onChange={(e) => setData('name', e.target.value)} />
                    {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
                </div>

                <div>
                    <label className="text-sm text-gray-600">Tipe</label>
                    <select className={inputCls} value={data.type}
                        onChange={(e) => setData((d) => ({ ...d, type: e.target.value, account_id: '' }))}>
                        <option value="in">Pemasukan</option>
                        <option value="out">Pengeluaran</option>
                    </select>
                    {errors.type && <p className="mt-1 text-sm text-red-600">{errors.type}</p>}
                </div>

                <div>
                    <label className="text-sm text-gray-600">Akun pembukuan</label>
                    <select className={inputCls} value={data.account_id}
                        onChange={(e) => setData('account_id', e.target.value)}>
                        <option value="">Otomatis (akun lain-lain)</option>
                        {pilihan.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
                    </select>
                    {errors.account_id && <p className="mt-1 text-sm text-red-600">{errors.account_id}</p>}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan</button>
                </div>
            </form>
        </div>
    );
}

export default function Index({ categories, accounts }) {
    const { errors, auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);

    const hapus = (c) => {
        if (confirm(`Hapus kategori "${c.name}"?`)) router.delete(route('categories.destroy', c.id), { preserveScroll: true });
    };

    const grup = (type, label, warna) => (
        <div className="rk-panel p-5">
            <h3 className={`rk-display mb-3 font-semibold ${warna}`}>{label}</h3>
            <table className="w-full text-sm">
                <tbody>
                    {categories.filter((c) => c.type === type).map((c) => (
                        <tr key={c.id} className="border-t">
                            <td className="py-2">{c.name}
                                <p className="text-xs text-gray-400">
                                    {c.account ? `${c.account.code} ${c.account.name}` : 'Belum ada akun'} · {c.transactions_count} transaksi
                                </p>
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
                    {categories.filter((c) => c.type === type).length === 0 && (
                        <tr><td className="py-4 text-center text-gray-400">Belum ada kategori.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );

    return (
        <AuthenticatedLayout header={<h2>Kategori</h2>}>
            <Head title="Kategori" />
            <div className="mx-auto max-w-7xl space-y-4 p-6">
                {isAdmin && (
                    <div className="flex justify-end">
                        <button onClick={() => { setEditing(null); setModal(true); }}
                            className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">+ Tambah kategori</button>
                    </div>
                )}
                {errors.delete && <div className="rounded-md bg-[#F6E4E2] p-3 text-sm text-[#B3261E]">{errors.delete}</div>}
                <div className="grid gap-4 md:grid-cols-2">
                    {grup('in', 'Pemasukan', 'text-[#17735A]')}
                    {grup('out', 'Pengeluaran', 'text-[#B3261E]')}
                </div>
            </div>
            {isAdmin && <FormModal open={modal} onClose={() => setModal(false)} editing={editing} accounts={accounts} />}
        </AuthenticatedLayout>
    );
}
