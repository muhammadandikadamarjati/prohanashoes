import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
    PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';

const IN = '#17735A', OUT = '#B3261E', PINE = '#123B33', BRASS = '#C79A3B';
const warna = [PINE, BRASS, '#5E8C80', OUT, '#8E9A94', '#D9C08A', '#2F5D52'];
const namaBulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
const jt = (v) => (v === 0 ? '0' : `${+(v / 1e6).toFixed(1)} jt`);
const sumbu = { tick: { fill: '#6B7570', fontSize: 12 }, axisLine: false, tickLine: false };
const tip = {
    contentStyle: { borderRadius: 8, border: '1px solid #DFE2DA', boxShadow: 'none', fontSize: 13 },
    formatter: (v) => rupiah(v),
};

const Judul = ({ children }) => <h3 className="rk-display text-base font-semibold">{children}</h3>;

export default function Dashboard({ year, years, monthly, perAkun, saldoTren, summary }) {
    const dataBulanan = monthly.map((m) => ({
        bulan: namaBulan[m.bulan - 1],
        pendapatan: Number(m.pendapatan),
        biaya: Number(m.biaya),
    }));
    const dataAkun = perAkun.map((k) => ({ name: k.name, total: Number(k.total) }));
    const totalBiaya = dataAkun.reduce((a, k) => a + k.total, 0);
    const dataTren = saldoTren.map((s) => ({
        bulan: namaBulan[s.bulan - 1],
        saldo: s.saldo === null ? null : Number(s.saldo),
    }));
    const laba = summary.pendapatan_bulan - summary.biaya_bulan;

    const gantiTahun = (e) =>
        router.get(route('dashboard'), { year: e.target.value }, {
            preserveState: true,
            preserveScroll: true,
            only: ['monthly', 'perAkun', 'saldoTren', 'year'],
        });

    return (
        <AuthenticatedLayout header={<h2>Dashboard Keuangan</h2>}>
            <Head title="Dashboard" />

            <div className="mx-auto max-w-7xl space-y-6 p-6">
                <div className="rk-panel">
                    <div className="grid md:grid-cols-[1.4fr_1fr_1fr]">
                        <div className="p-6">
                            <p className="text-sm text-[#6B7570]">Saldo kas dan bank</p>
                            <p className="rk-display mt-1 text-4xl font-semibold">{rupiah(summary.saldo_kas)}</p>
                        </div>
                        <div className="border-t border-[#DFE2DA] p-6 md:border-l md:border-t-0">
                            <p className="text-sm text-[#6B7570]">Pendapatan bulan ini</p>
                            <p className="rk-display mt-1 text-2xl font-semibold" style={{ color: IN }}>{rupiah(summary.pendapatan_bulan)}</p>
                        </div>
                        <div className="border-t border-[#DFE2DA] p-6 md:border-l md:border-t-0">
                            <p className="text-sm text-[#6B7570]">Biaya bulan ini</p>
                            <p className="rk-display mt-1 text-2xl font-semibold" style={{ color: OUT }}>{rupiah(summary.biaya_bulan)}</p>
                            <p className="mt-1 text-sm text-[#6B7570]">
                                {laba >= 0 ? 'Laba' : 'Rugi'} bulan ini{' '}
                                <span className="font-medium" style={{ color: laba >= 0 ? IN : OUT }}>{rupiah(Math.abs(laba))}</span>
                            </p>
                        </div>
                    </div>
                    <div className="grid border-t border-[#DFE2DA] sm:grid-cols-3">
                        <div className="px-6 py-4">
                            <p className="text-sm text-[#6B7570]">Piutang usaha</p>
                            <p className="rk-display mt-0.5 text-lg font-semibold">{rupiah(summary.piutang)}</p>
                        </div>
                        <div className="border-t border-[#DFE2DA] px-6 py-4 sm:border-l sm:border-t-0">
                            <p className="text-sm text-[#6B7570]">Hutang usaha</p>
                            <p className="rk-display mt-0.5 text-lg font-semibold">{rupiah(summary.hutang)}</p>
                        </div>
                        <div className="border-t border-[#DFE2DA] px-6 py-4 sm:border-l sm:border-t-0">
                            <p className="text-sm text-[#6B7570]">Nilai persediaan</p>
                            <p className="rk-display mt-0.5 text-lg font-semibold">{rupiah(summary.persediaan)}</p>
                        </div>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="rk-panel p-5 lg:col-span-2">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <Judul>Pendapatan dan biaya per bulan</Judul>
                            <div className="flex items-center gap-4 text-sm text-[#6B7570]">
                                <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: IN }} />Pendapatan</span>
                                <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: OUT }} />Biaya</span>
                                <select value={year} onChange={gantiTahun} className="rounded-md border-[#DFE2DA] py-1 text-sm">
                                    {years.map((y) => <option key={y} value={y}>{y}</option>)}
                                </select>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={dataBulanan} barGap={2}>
                                <CartesianGrid stroke="#ECEEE8" vertical={false} />
                                <XAxis dataKey="bulan" {...sumbu} />
                                <YAxis tickFormatter={jt} width={56} {...sumbu} />
                                <Tooltip {...tip} cursor={{ fill: '#F2F3EF' }} />
                                <Bar dataKey="pendapatan" name="Pendapatan" fill={IN} radius={[3, 3, 0, 0]} />
                                <Bar dataKey="biaya" name="Biaya" fill={OUT} radius={[3, 3, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="rk-panel p-5">
                        <Judul>Biaya per akun</Judul>
                        {dataAkun.length === 0 ? (
                            <p className="py-16 text-center text-sm text-[#6B7570]">Belum ada biaya di {year}.</p>
                        ) : (
                            <>
                                <ResponsiveContainer width="100%" height={190}>
                                    <PieChart>
                                        <Pie data={dataAkun} dataKey="total" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="#fff">
                                            {dataAkun.map((_, i) => <Cell key={i} fill={warna[i % warna.length]} />)}
                                        </Pie>
                                        <Tooltip {...tip} />
                                    </PieChart>
                                </ResponsiveContainer>
                                <ul className="mt-2 space-y-2 text-sm">
                                    {dataAkun.map((k, i) => (
                                        <li key={k.name} className="flex items-center gap-2">
                                            <i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: warna[i % warna.length] }} />
                                            <span className="flex-1 truncate">{k.name}</span>
                                            <span className="text-[#6B7570]">{Math.round((k.total / totalBiaya) * 100)}%</span>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </div>
                </div>

                <div className="rk-panel p-5">
                    <div className="mb-4"><Judul>Tren saldo kas dan bank {year}</Judul></div>
                    <ResponsiveContainer width="100%" height={260}>
                        <AreaChart data={dataTren}>
                            <CartesianGrid stroke="#ECEEE8" vertical={false} />
                            <XAxis dataKey="bulan" {...sumbu} />
                            <YAxis tickFormatter={jt} width={56} {...sumbu} />
                            <Tooltip {...tip} cursor={{ stroke: BRASS }} />
                            <Area type="monotone" dataKey="saldo" name="Saldo" stroke={PINE} strokeWidth={2}
                                fill={PINE} fillOpacity={0.08} connectNulls={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
