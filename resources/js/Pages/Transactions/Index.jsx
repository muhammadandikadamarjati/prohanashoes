import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/Pagination';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState, useEffect, useRef } from 'react';

const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
const tanggal = (d) =>
    new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

const inputCls = 'w-full rounded-md border-gray-300 text-sm';
const filterCls = 'rounded-md border-gray-300 text-sm';

function FormModal({ open, onClose, onSaved, categories, cashAccounts, editing }) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        category_id: '',
        cash_account_id: cashAccounts[0]?.id ?? '',
        amount: '',
        transaction_date: new Date().toISOString().slice(0, 10),
        description: '',
    });

    useEffect(() => {
        clearErrors();
        if (editing) {
            setData({
                category_id: editing.category_id,
                cash_account_id: editing.cash_account_id ?? cashAccounts[0]?.id ?? '',
                amount: Number(editing.amount),
                transaction_date: editing.transaction_date.slice(0, 10),
                description: editing.description ?? '',
            });
        } else {
            reset();
        }
    }, [editing, open]);

    if (!open) return null;

    const submit = (e) => {
        e.preventDefault();
        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onSaved(editing ? 'Transaksi diperbarui.' : 'Transaksi ditambahkan.');
                onClose();
            },
        };
        editing ? put(route('transactions.update', editing.id), opts) : post(route('transactions.store'), opts);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-[10px] bg-white p-6 shadow-xl">
                <h3 className="text-lg font-semibold">{editing ? 'Edit Transaksi' : 'Tambah Transaksi'}</h3>

                <div>
                    <label className="text-sm text-gray-600">Kategori</label>
                    <select className={inputCls} value={data.category_id}
                        onChange={(e) => setData('category_id', e.target.value)}>
                        <option value="">Pilih kategori</option>
                        <optgroup label="Pemasukan">
                            {categories.filter((c) => c.type === 'in').map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </optgroup>
                        <optgroup label="Pengeluaran">
                            {categories.filter((c) => c.type === 'out').map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </optgroup>
                    </select>
                    {errors.category_id && <p className="mt-1 text-sm text-[#B3261E]">{errors.category_id}</p>}
                </div>

                <div>
                    <label className="text-sm text-gray-600">Rekening</label>
                    <select className={inputCls} value={data.cash_account_id}
                        onChange={(e) => setData('cash_account_id', e.target.value)}>
                        {cashAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                    {errors.cash_account_id && <p className="mt-1 text-sm text-red-600">{errors.cash_account_id}</p>}
                </div>

                <div>
                    <label className="text-sm text-gray-600">Nominal (Rp)</label>
                    <input type="number" className={inputCls} value={data.amount}
                        onChange={(e) => setData('amount', e.target.value)} />
                    {errors.amount && <p className="mt-1 text-sm text-[#B3261E]">{errors.amount}</p>}
                </div>

                <div>
                    <label className="text-sm text-gray-600">Tanggal</label>
                    <input type="date" className={inputCls} value={data.transaction_date}
                        onChange={(e) => setData('transaction_date', e.target.value)} />
                    {errors.transaction_date && <p className="mt-1 text-sm text-[#B3261E]">{errors.transaction_date}</p>}
                </div>

                <div>
                    <label className="text-sm text-gray-600">Keterangan</label>
                    <input type="text" className={inputCls} value={data.description}
                        onChange={(e) => setData('description', e.target.value)} />
                    {errors.description && <p className="mt-1 text-sm text-[#B3261E]">{errors.description}</p>}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-md border px-4 py-2 text-sm">Batal</button>
                    <button disabled={processing}
                        className="rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">
                        Simpan
                    </button>
                </div>
            </form>
        </div>
    );
}

function Stat({ label, value, color }) {
    return (
        <div className="rounded-[10px] bg-white px-4 py-3 border border-[#DFE2DA]">
            <p className="text-xs text-gray-500">{label}</p>
            <p className={`rk-display text-xl font-semibold ${color}`}>{rupiah(value)}</p>
        </div>
    );
}

export default function Index({ transactions, totals, categories, cashAccounts, filters }) {
    const isAdmin = usePage().props.auth.user.role === 'admin';

    const [f, setF] = useState({
        search: filters.search ?? '',
        type: filters.type ?? '',
        category_id: filters.category_id ?? '',
        from: filters.from ?? '',
        to: filters.to ?? '',
        sort: filters.sort ?? 'transaction_date',
        dir: filters.dir ?? 'desc',
        per_page: filters.per_page ?? '10',
    });
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState('');
    const pertama = useRef(true);

    // kirim filter ke server (debounce 300ms), lewati render pertama
    useEffect(() => {
        if (pertama.current) {
            pertama.current = false;
            return;
        }
        const t = setTimeout(() => {
            const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
            router.get(route('transactions.index'), params, {
                preserveState: true, preserveScroll: true, replace: true,
            });
        }, 300);
        return () => clearTimeout(t);
    }, [f]);

    // indikator loading
    useEffect(() => {
        const off1 = router.on('start', () => setLoading(true));
        const off2 = router.on('finish', () => setLoading(false));
        return () => { off1(); off2(); };
    }, []);

    // toast hilang otomatis
    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(''), 3000);
        return () => clearTimeout(t);
    }, [toast]);

    const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
    const toggleSort = (col) =>
        setF((p) => ({ ...p, sort: col, dir: p.sort === col && p.dir === 'desc' ? 'asc' : 'desc' }));
    const ikon = (col) => (f.sort === col ? (f.dir === 'asc' ? '▲' : '▼') : '↕');

    const adaFilter = ['search', 'type', 'category_id', 'from', 'to'].some((k) => f[k] !== '');
    const resetFilter = () =>
        setF((p) => ({ ...p, search: '', type: '', category_id: '', from: '', to: '' }));

    const hapus = (t) => {
        if (confirm('Hapus transaksi ini?')) {
            router.delete(route('transactions.destroy', t.id), {
                preserveScroll: true,
                onSuccess: () => setToast('Transaksi dihapus.'),
            });
        }
    };

    const th = (col, label, extra = '') => (
        <th className={`cursor-pointer select-none p-3 hover:text-gray-900 ${extra}`} onClick={() => toggleSort(col)}>
            {label} <span className={f.sort === col ? 'text-[#123B33]' : 'text-gray-300'}>{ikon(col)}</span>
        </th>
    );

    return (
        <AuthenticatedLayout header={<h2 className="text-xl font-semibold text-gray-800">Transaksi Kas</h2>}>
            <Head title="Transaksi" />

            {toast && (
                <div className="fixed right-4 top-4 z-50 rounded-md bg-[#17735A] px-4 py-2 text-sm text-white shadow-lg">
                    {toast}
                </div>
            )}

            <div className="mx-auto max-w-7xl space-y-4 p-6">
                <div className="grid gap-3 sm:grid-cols-3">
                    <Stat label="Total Masuk (sesuai filter)" value={totals.masuk} color="text-[#17735A]" />
                    <Stat label="Total Keluar (sesuai filter)" value={totals.keluar} color="text-[#B3261E]" />
                    <Stat label="Selisih" value={totals.masuk - totals.keluar}
                        color={totals.masuk - totals.keluar >= 0 ? 'text-gray-900' : 'text-[#B3261E]'} />
                </div>

                <div className="flex flex-wrap items-end gap-3 rounded-[10px] bg-white p-4 border border-[#DFE2DA]">
                    <input placeholder="Cari keterangan..." className={`w-48 ${filterCls}`}
                        value={f.search} onChange={(e) => set('search', e.target.value)} />
                    <select className={filterCls} value={f.type} onChange={(e) => set('type', e.target.value)}>
                        <option value="">Semua tipe</option>
                        <option value="in">Pemasukan</option>
                        <option value="out">Pengeluaran</option>
                    </select>
                    <select className={filterCls} value={f.category_id} onChange={(e) => set('category_id', e.target.value)}>
                        <option value="">Semua kategori</option>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <input type="date" className={filterCls} value={f.from} onChange={(e) => set('from', e.target.value)} />
                    <span className="text-sm text-gray-400">s/d</span>
                    <input type="date" className={filterCls} value={f.to} onChange={(e) => set('to', e.target.value)} />
                    {adaFilter && (
                        <button onClick={resetFilter} className="text-sm text-gray-500 underline hover:text-gray-800">
                            Reset filter
                        </button>
                    )}
                    {isAdmin && (
                        <button onClick={() => { setEditing(null); setModal(true); }}
                            className="ml-auto rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">
                            + Tambah
                        </button>
                    )}
                </div>

                <div className={`overflow-x-auto rounded-[10px] bg-white border border-[#DFE2DA] transition-opacity ${loading ? 'opacity-60' : ''}`}>
                    <table className="w-full min-w-[640px] text-sm">
                        <thead className="bg-[#F7F8F5] text-left text-gray-600">
                            <tr>
                                {th('transaction_date', 'Tanggal')}
                                <th className="p-3">Kategori</th>
                                <th className="hidden p-3 md:table-cell">Keterangan</th>
                                {th('type', 'Tipe')}
                                {th('amount', 'Nominal', 'text-right')}
                                <th className="p-3"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.data.map((t) => (
                                <tr key={t.id} className={`border-t border-l-[3px] hover:bg-[#F7F8F5] ${t.type === 'in' ? 'border-l-[#17735A]' : 'border-l-[#B3261E]'}`}>
                                    <td className="whitespace-nowrap p-3">{tanggal(t.transaction_date)}</td>
                                    <td className="p-3">{t.category?.name}</td>
                                    <td className="hidden p-3 text-gray-500 md:table-cell">{t.description}</td>
                                    <td className="p-3">
                                        <span className={`rounded-full px-2 py-0.5 text-xs ${
                                            t.type === 'in' ? 'bg-[#E3F0EA] text-[#17735A]' : 'bg-[#F6E4E2] text-[#B3261E]'}`}>
                                            {t.type === 'in' ? 'Masuk' : 'Keluar'}
                                        </span>
                                    </td>
                                    <td className={`whitespace-nowrap p-3 text-right font-medium ${
                                        t.type === 'in' ? 'text-[#17735A]' : 'text-[#B3261E]'}`}>
                                        {t.type === 'in' ? '+' : '-'} {rupiah(t.amount)}
                                    </td>
                                    <td className="space-x-3 whitespace-nowrap p-3 text-right">
                                        {isAdmin && (
                                            <>
                                                <button className="text-[#123B33] hover:underline"
                                                    onClick={() => { setEditing(t); setModal(true); }}>Edit</button>
                                                <button className="text-[#B3261E] hover:underline"
                                                    onClick={() => hapus(t)}>Hapus</button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {transactions.data.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="p-10 text-center text-gray-400">
                                        {adaFilter ? 'Tidak ada transaksi yang cocok dengan filter.' : 'Belum ada transaksi.'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                        <span>
                            {transactions.from ?? 0}–{transactions.to ?? 0} dari {transactions.total} transaksi
                        </span>
                        <label className="flex items-center gap-1">
                            Tampilkan
                            <select className="rounded-md border-gray-300 py-1 text-sm" value={f.per_page}
                                onChange={(e) => set('per_page', e.target.value)}>
                                <option value="10">10</option>
                                <option value="25">25</option>
                                <option value="50">50</option>
                            </select>
                        </label>
                    </div>
                    <Pagination links={transactions.links} />
                </div>
            </div>

            {isAdmin && (
                <FormModal open={modal} onClose={() => setModal(false)} onSaved={setToast}
                    categories={categories} cashAccounts={cashAccounts} editing={editing} />
            )}
        </AuthenticatedLayout>
    );
}
