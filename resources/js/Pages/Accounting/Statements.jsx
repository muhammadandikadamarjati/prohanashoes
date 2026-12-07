import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { angka, tanggal } from '@/lib/format';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

function Baris({ label, value, tebal, indent }) {
    return (
        <div className={`flex justify-between py-1.5 text-sm ${tebal ? 'mt-1 border-t border-[#DFE2DA] font-semibold' : ''}`}>
            <span className={indent ? 'pl-4' : ''}>{label}</span>
            <span>{angka(value)}</span>
        </div>
    );
}

const Judul = ({ children }) => <h3 className="rk-display mb-2 mt-4 font-semibold first:mt-0">{children}</h3>;

function Daftar({ rows }) {
    if (!rows.length) return <p className="py-1.5 pl-4 text-sm text-gray-400">Tidak ada.</p>;
    return rows.map((r) => <Baris key={r.code} indent label={`${r.code} ${r.name}`} value={r.saldo} />);
}

export default function Statements({ filters, trial, labaRugi: lr, neraca: n }) {
    const [f, setF] = useState(filters);
    const [tab, setTab] = useState('laba');

    const kirim = (next) => {
        setF(next);
        router.get(route('statements.index'), next, { preserveState: true, preserveScroll: true, replace: true });
    };

    const tabs = [['laba', 'Laba rugi'], ['neraca', 'Neraca'], ['saldo', 'Neraca saldo']];

    return (
        <AuthenticatedLayout header={<h2>Laporan Keuangan</h2>}>
            <Head title="Laporan Keuangan" />
            <div className="mx-auto max-w-4xl space-y-4 p-6">
                <div className="rk-panel flex flex-wrap items-end gap-3 p-4">
                    <input type="date" className="rounded-md border-gray-300 text-sm" value={f.from} onChange={(e) => kirim({ ...f, from: e.target.value })} />
                    <span className="text-sm text-gray-400">s/d</span>
                    <input type="date" className="rounded-md border-gray-300 text-sm" value={f.to} onChange={(e) => kirim({ ...f, to: e.target.value })} />
                    <a href={route('pdf.statements', { ...f, tab })} className="rounded-md border px-3 py-2 text-sm hover:bg-[#F7F8F5]">Unduh PDF</a>
                    <div className="ml-auto flex gap-1">
                        {tabs.map(([k, label]) => (
                            <button key={k} onClick={() => setTab(k)}
                                className={`rounded-md px-3 py-1.5 text-sm ${tab === k ? 'bg-[#123B33] text-white' : 'border bg-white'}`}>{label}</button>
                        ))}
                    </div>
                </div>

                {tab === 'laba' && (
                    <div className="rk-panel p-6">
                        <p className="mb-4 text-sm text-[#6B7570]">Periode {tanggal(f.from)} sampai {tanggal(f.to)}</p>
                        <Judul>Pendapatan</Judul><Daftar rows={lr.pendapatan} />
                        <Baris tebal label="Total pendapatan" value={lr.total_pendapatan} />
                        <Judul>Harga pokok penjualan</Judul><Daftar rows={lr.hpp} />
                        <Baris tebal label="Laba kotor" value={lr.laba_kotor} />
                        <Judul>Beban</Judul><Daftar rows={lr.beban} />
                        <Baris tebal label="Total beban" value={lr.total_beban} />
                        <div className={`mt-4 flex justify-between border-t-2 border-[#123B33] pt-3 font-semibold ${lr.laba_bersih < 0 ? 'text-[#B3261E]' : 'text-[#123B33]'}`}>
                            <span className="rk-display text-lg">{lr.laba_bersih < 0 ? 'Rugi bersih' : 'Laba bersih'}</span>
                            <span className="rk-display text-lg">{angka(lr.laba_bersih)}</span>
                        </div>
                    </div>
                )}

                {tab === 'neraca' && (
                    <div className="rk-panel p-6">
                        <p className="mb-4 text-sm text-[#6B7570]">Per {tanggal(f.to)}</p>
                        <div className="grid gap-8 md:grid-cols-2">
                            <div>
                                <Judul>Aset</Judul><Daftar rows={n.aset} />
                                <Baris tebal label="Total aset" value={n.total_aset} />
                            </div>
                            <div>
                                <Judul>Kewajiban</Judul><Daftar rows={n.kewajiban} />
                                <Judul>Modal</Judul><Daftar rows={n.modal} />
                                <Baris indent label="Laba (rugi) berjalan" value={n.laba_berjalan} />
                                <Baris tebal label="Total kewajiban dan modal" value={n.total_pasiva} />
                            </div>
                        </div>
                        <p className={`mt-6 text-sm ${n.seimbang ? 'text-[#17735A]' : 'text-[#B3261E]'}`}>
                            {n.seimbang ? 'Neraca seimbang: total aset sama dengan total kewajiban dan modal.' : 'Neraca tidak seimbang. Periksa jurnal yang dibuat manual.'}
                        </p>
                    </div>
                )}

                {tab === 'saldo' && (
                    <div className="rk-panel overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-[#F7F8F5] text-left text-gray-600">
                                <tr><th className="p-3">Akun</th><th className="p-3 text-right">Debit</th><th className="p-3 text-right">Kredit</th></tr>
                            </thead>
                            <tbody>
                                {trial.rows.map((r) => (
                                    <tr key={r.code} className="border-t">
                                        <td className="p-3">{r.code} {r.name}</td>
                                        <td className="p-3 text-right">{angka(r.debit)}</td>
                                        <td className="p-3 text-right">{angka(r.credit)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="border-t bg-[#F7F8F5] font-semibold">
                                    <td className="p-3">Total (per {tanggal(f.to)})</td>
                                    <td className="p-3 text-right">{angka(trial.debit)}</td>
                                    <td className="p-3 text-right">{angka(trial.credit)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
