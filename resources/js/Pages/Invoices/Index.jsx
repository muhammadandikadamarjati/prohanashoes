import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { angka, rupiah, tanggal } from '@/lib/format';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

const teks = {
    sales: { judul: 'Penjualan', tagih: 'Piutang belum dibayar', tombol: '+ Faktur penjualan', kontak: 'Pelanggan' },
    purchases: { judul: 'Pembelian', tagih: 'Hutang belum dibayar', tombol: '+ Faktur pembelian', kontak: 'Pemasok' },
};

export default function Index({ kind, invoices, summary, filters }) {
    const t = teks[kind];
    const isAdmin = usePage().props.auth.user.role === 'admin';
    const [f, setF] = useState({ search: filters.search ?? '', status: filters.status ?? '' });

    const kirim = (next) => {
        setF(next);
        router.get(route(`${kind}.index`), Object.fromEntries(Object.entries(next).filter(([, v]) => v !== '')),
            { preserveState: true, preserveScroll: true, replace: true });
    };

    return (
        <AuthenticatedLayout header={<h2>{t.judul}</h2>}>
            <Head title={t.judul} />
            <div className="mx-auto max-w-7xl space-y-4 p-6">
                <div className="rk-panel grid md:grid-cols-3">
                    <div className="p-6">
                        <p className="text-sm text-[#6B7570]">{t.tagih}</p>
                        <p className="rk-display mt-1 text-3xl font-semibold">{rupiah(summary.sisa)}</p>
                    </div>
                    <div className="border-t border-[#DFE2DA] p-6 md:border-l md:border-t-0">
                        <p className="text-sm text-[#6B7570]">Sudah lewat jatuh tempo</p>
                        <p className="rk-display mt-1 text-2xl font-semibold text-[#B3261E]">{rupiah(summary.jatuh_tempo)}</p>
                    </div>
                    <div className="border-t border-[#DFE2DA] p-6 md:border-l md:border-t-0">
                        <p className="text-sm text-[#6B7570]">Faktur belum lunas</p>
                        <p className="rk-display mt-1 text-2xl font-semibold">{summary.belum_lunas}</p>
                    </div>
                </div>

                <div className="rk-panel flex flex-wrap items-end gap-3 p-4">
                    <input placeholder={`Cari nomor atau ${t.kontak.toLowerCase()}, lalu Enter`} className="w-72 rounded-md border-gray-300 text-sm"
                        value={f.search} onChange={(e) => setF({ ...f, search: e.target.value })}
                        onKeyDown={(e) => e.key === 'Enter' && kirim(f)} />
                    <select className="rounded-md border-gray-300 text-sm" value={f.status} onChange={(e) => kirim({ ...f, status: e.target.value })}>
                        <option value="">Semua status</option>
                        <option value="open">Belum lunas</option>
                        <option value="paid">Lunas</option>
                    </select>
                    {isAdmin && (
                        <Link href={route(`${kind}.create`)} className="ml-auto rounded-md bg-[#123B33] px-4 py-2 text-sm text-white">{t.tombol}</Link>
                    )}
                </div>

                <div className="rk-panel overflow-x-auto">
                    <table className="w-full min-w-[760px] text-sm">
                        <thead className="bg-[#F7F8F5] text-left text-gray-600">
                            <tr>
                                <th className="p-3">Nomor</th><th className="p-3">Tanggal</th><th className="p-3">Jatuh tempo</th>
                                <th className="p-3">{t.kontak}</th><th className="p-3 text-right">Total</th>
                                <th className="p-3 text-right">Sisa</th><th className="p-3">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoices.data.map((i) => (
                                <tr key={i.id} className="border-t hover:bg-[#F7F8F5]">
                                    <td className="whitespace-nowrap p-3"><Link className="font-medium text-[#123B33] hover:underline" href={route(`${kind}.show`, i.id)}>{i.number}</Link></td>
                                    <td className="whitespace-nowrap p-3">{tanggal(i.date)}</td>
                                    <td className="whitespace-nowrap p-3 text-[#6B7570]">{i.due_date ? tanggal(i.due_date) : '-'}</td>
                                    <td className="p-3">{i.contact}</td>
                                    <td className="whitespace-nowrap p-3 text-right">{angka(i.total)}</td>
                                    <td className="whitespace-nowrap p-3 text-right font-medium">{angka(i.sisa)}</td>
                                    <td className="p-3"><StatusBadge status={i.status} overdue={i.overdue} /></td>
                                </tr>
                            ))}
                            {invoices.data.length === 0 && <tr><td colSpan="7" className="p-10 text-center text-gray-400">Belum ada faktur.</td></tr>}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-gray-500">{invoices.from ?? 0}–{invoices.to ?? 0} dari {invoices.total} faktur</p>
                    <Pagination links={invoices.links} />
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
