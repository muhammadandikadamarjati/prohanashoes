import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');

function Card({ title, value, color }) {
    return (
        <div className="rounded-[10px] bg-white p-5 border border-[#DFE2DA]">
            <p className="text-sm text-gray-500">{title}</p>
            <p className={`mt-1 text-2xl font-semibold ${color}`}>{rupiah(value)}</p>
        </div>
    );
}

export default function Index({ filters, summary, perKategori }) {
    const [f, setF] = useState(filters);

    const apply = (next) => {
        setF(next);
        const params = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== ''));
        router.get(route('reports.index'), params, {
            preserveState: true, preserveScroll: true, replace: true,
            only: ['filters', 'summary', 'perKategori'],
        });
    };

    const exportParams = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));

    const grup = (type, label) => (
        <div className="rounded-[10px] bg-white p-5 border border-[#DFE2DA]">
            <h3 className="mb-3 font-semibold">{label}</h3>
            <table className="w-full text-sm">
                <tbody>
                    {perKategori.filter((k) => k.type === type).map((k) => (
                        <tr key={k.name} className="border-t">
                            <td className="py-2">{k.name}
                                <span className="ml-2 text-xs text-gray-400">{k.jumlah} transaksi</span>
                            </td>
                            <td className="py-2 text-right font-medium">{rupiah(k.total)}</td>
                        </tr>
                    ))}
                    {perKategori.filter((k) => k.type === type).length === 0 && (
                        <tr><td className="py-4 text-center text-gray-400">Tidak ada data.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );

    return (
        <AuthenticatedLayout header={<h2 className="text-xl font-semibold text-gray-800">Laporan Keuangan</h2>}>
            <Head title="Laporan" />

            <div className="mx-auto max-w-7xl space-y-6 p-6">
                <div className="flex flex-wrap items-end gap-3 rounded-[10px] bg-white p-4 border border-[#DFE2DA]">
                    <div>
                        <label className="block text-xs text-gray-500">Dari</label>
                        <input type="date" className="rounded-md border-gray-300 text-sm" value={f.from}
                            onChange={(e) => apply({ ...f, from: e.target.value })} />
                    </div>
                    <div>
                        <label className="block text-xs text-gray-500">Sampai</label>
                        <input type="date" className="rounded-md border-gray-300 text-sm" value={f.to}
                            onChange={(e) => apply({ ...f, to: e.target.value })} />
                    </div>
                    <div>
                        <label className="block text-xs text-gray-500">Tipe</label>
                        <select className="rounded-md border-gray-300 text-sm" value={f.type}
                            onChange={(e) => apply({ ...f, type: e.target.value })}>
                            <option value="">Semua</option>
                            <option value="in">Pemasukan</option>
                            <option value="out">Pengeluaran</option>
                        </select>
                    </div>

                    <div className="ml-auto flex gap-2">
                        <a href={route('reports.excel', exportParams)}
                            className="rounded-md bg-[#17735A] px-4 py-2 text-sm text-white">Export Excel</a>
                        <a href={route('reports.pdf', exportParams)}
                            className="rounded-md bg-[#B3261E] px-4 py-2 text-sm text-white">Export PDF</a>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <Card title="Total Pemasukan" value={summary.masuk} color="text-[#17735A]" />
                    <Card title="Total Pengeluaran" value={summary.keluar} color="text-[#B3261E]" />
                    <Card title="Selisih" value={summary.selisih}
                        color={summary.selisih >= 0 ? 'text-gray-900' : 'text-[#B3261E]'} />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    {grup('in', 'Pemasukan per Kategori')}
                    {grup('out', 'Pengeluaran per Kategori')}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
