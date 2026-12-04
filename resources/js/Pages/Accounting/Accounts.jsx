import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { angka } from '@/lib/format';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const inputCls = 'w-full rounded-md border-gray-300 text-sm';

function FormModal({ open, onClose, editing, tipe }) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        code: '', name: '', type: 'asset', is_cash: false, is_active: true,
    });

    useEffect(() => {
        clearErrors();
        if (editing) setData({ code: editing.code, name: editing.name, type: editing.type, is_cash: editing.is_cash, is_active: editing.is_active });
        else reset();
    }, [editing, open]);

    if (!open) return null;

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => { reset(); onClose(); } };
        editing ? put(route('accounts.update', editing.id), opts) : post(route('accounts.store'), opts);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="rk-display text-lg font-semibold">{editing ? 'Edit akun' : 'Tambah akun'}</h3>
                <div>
                    <label className="text-sm text-gray-600">Kode</label>
                    <input className={inputCls} value={data.code} onChange={(e) => setData('code', e.target.value)} />
                    {errors.code && <p className="mt-1 text-sm text-red-600">{errors.code}</p>}
                </div>
                <div>
                    <label className="text-sm text-gray-600">Nama akun</label>
                    <input className={inputCls} value={data.name} onChange={(e) => setData('name', e.target.value)} />
                    {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
                </div>
                <div>
                    <label className="text-sm text-gray-600">Tipe</label>
                    <select className={inputCls} value={data.type} onChange={(e) => setData('type', e.target.value)}>
                        {Object.entries(tipe).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    {errors.type && <p className="mt-1 text-sm text-red-600">{errors.type}</p>}
                </div>
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={data.is_cash} onChange={(e) => setData('is_cash', e.target.checked)} />
                    Akun kas atau bank
                </label>
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} />
                    Aktif
                </label>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing} className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Simpan</button>
                </div>
            </form>
        </div>
    );
}

export default function Accounts({ accounts, tipe }) {
    const { errors, auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);

    const hapus = (a) => {
        if (confirm(`Hapus akun "${a.name}"?`)) router.delete(route('accounts.destroy', a.id), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>Daftar Akun</h2>}>
            <Head title="Daftar Akun" />
            <div className="mx-auto max-w-7xl space-y-4 p-6">
                {isAdmin && (
                    <div className="flex justify-end">
                        <button onClick={() => { setEditing(null); setModal(true); }}
                            className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">+ Tambah akun</button>
                    </div>
                )}
                {(errors.delete || errors.type) && (
                    <div className="rounded-md bg-[#F6E4E2] p-3 text-sm text-[#B3261E]">{errors.delete || errors.type}</div>
                )}

                {Object.entries(tipe).map(([t, label]) => {
                    const rows = accounts.filter((a) => a.type === t);
                    if (!rows.length) return null;
                    return (
                        <div key={t} className="rk-panel overflow-x-auto">
                            <div className="rk-display border-b border-[#DFE2DA] px-4 py-3 font-semibold">{label}</div>
                            <table className="w-full text-sm">
                                <tbody>
                                    {rows.map((a) => (
                                        <tr key={a.id} className="border-t first:border-t-0">
                                            <td className="w-24 whitespace-nowrap px-4 py-2 text-[#6B7570]">{a.code}</td>
                                            <td className="px-4 py-2">
                                                {a.name}
                                                {a.is_cash && <span className="ml-2 rounded-full bg-[#E3F0EA] px-2 py-0.5 text-xs text-[#17735A]">Kas/Bank</span>}
                                                {!a.is_active && <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">Nonaktif</span>}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-2 text-right">{angka(a.saldo)}</td>
                                            <td className="w-28 space-x-3 whitespace-nowrap px-4 py-2 text-right">
                                                {isAdmin && (
                                                    <>
                                                        <button className="text-[#123B33] hover:underline" onClick={() => { setEditing(a); setModal(true); }}>Edit</button>
                                                        <button className="text-[#B3261E] hover:underline" onClick={() => hapus(a)}>Hapus</button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    );
                })}
            </div>
            {isAdmin && <FormModal open={modal} onClose={() => setModal(false)} editing={editing} tipe={tipe} />}
        </AuthenticatedLayout>
    );
}
