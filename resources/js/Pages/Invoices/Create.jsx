import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { angka } from '@/lib/format';
import { Head, Link, useForm } from '@inertiajs/react';

const inputCls = 'w-full rounded-md border-gray-300 text-sm';
const hari = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const jml = (n) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });
const teks = {
    sales: { judul: 'Faktur penjualan baru', kontak: 'Pelanggan', akun: 'Akun pendapatan', utama: '4101' },
    purchases: { judul: 'Faktur pembelian baru', kontak: 'Pemasok', akun: 'Akun biaya / barang', utama: '5101' },
};

export default function Create({ kind, contacts, accounts, items }) {
    const t = teks[kind];
    const beli = kind === 'purchases';
    const akunAwal = accounts.find((a) => a.code === t.utama)?.id ?? accounts[0]?.id ?? '';
    const baris = () => ({ item_id: '', description: '', qty: 1, price: '', account_id: akunAwal });

    const { data, setData, post, processing, errors } = useForm({
        contact_id: '', date: hari(), due_date: '', description: '', lines: [baris()],
    });

    const ubah = (i, k, v) => setData('lines', data.lines.map((l, x) => (x === i ? { ...l, [k]: v } : l)));
    const pilihBarang = (i, id) => {
        const it = items.find((x) => String(x.id) === String(id));
        setData('lines', data.lines.map((l, x) => x !== i ? l : {
            ...l,
            item_id: id,
            description: it && !l.description ? it.name : l.description,
            account_id: it && beli ? it.account_id : l.account_id,
        }));
    };
    const jumlah = (l) => Number(l.qty || 0) * Number(l.price || 0);
    const total = data.lines.reduce((a, l) => a + jumlah(l), 0);
    const errBaris = Object.keys(errors).filter((k) => k.startsWith('lines.')).map((k) => errors[k])[0];
    const err = (k) => errors[k] && <p className="mt-1 text-sm text-red-600">{errors[k]}</p>;
    const kol = 'grid grid-cols-[12rem_1fr_5rem_8rem_11rem_6rem_1.5rem] gap-2';

    const submit = (e) => {
        e.preventDefault();
        post(route(`${kind}.store`), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>{t.judul}</h2>}>
            <Head title={t.judul} />
            <form onSubmit={submit} className="mx-auto max-w-6xl space-y-4 p-6">
                <div className="rk-panel grid gap-4 p-6 md:grid-cols-4">
                    <div className="md:col-span-2">
                        <label className="text-sm text-gray-600">{t.kontak}</label>
                        <select className={inputCls} value={data.contact_id} onChange={(e) => setData('contact_id', e.target.value)}>
                            <option value="">Pilih {t.kontak.toLowerCase()}</option>
                            {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        {contacts.length === 0 && <p className="mt-1 text-sm text-[#6B7570]">Belum ada data. <Link href={route('contacts.index')} className="underline">Tambah di Kontak</Link>.</p>}
                        {err('contact_id')}
                    </div>
                    <div><label className="text-sm text-gray-600">Tanggal</label>
                        <input type="date" className={inputCls} value={data.date} onChange={(e) => setData('date', e.target.value)} />{err('date')}</div>
                    <div><label className="text-sm text-gray-600">Jatuh tempo</label>
                        <input type="date" className={inputCls} value={data.due_date} onChange={(e) => setData('due_date', e.target.value)} />{err('due_date')}</div>
                    <div className="md:col-span-4"><label className="text-sm text-gray-600">Catatan (boleh kosong)</label>
                        <input className={inputCls} value={data.description} onChange={(e) => setData('description', e.target.value)} />{err('description')}</div>
                </div>

                <div className="rk-panel overflow-x-auto p-6">
                    <div className="min-w-[960px] space-y-2">
                        <div className={`${kol} text-xs text-[#6B7570]`}>
                            <span>Barang (stok)</span><span>Uraian</span><span>Jumlah</span><span>Harga</span><span>{t.akun}</span><span className="text-right">Subtotal</span><span />
                        </div>
                        {data.lines.map((l, i) => {
                            const it = items.find((x) => String(x.id) === String(l.item_id));
                            return (
                                <div key={i} className={`${kol} items-center`}>
                                    <select className="rounded-md border-gray-300 text-sm" value={l.item_id} onChange={(e) => pilihBarang(i, e.target.value)}>
                                        <option value="">Bukan barang</option>
                                        {items.map((x) => <option key={x.id} value={x.id}>{x.name} ({jml(x.stok)} {x.unit})</option>)}
                                    </select>
                                    <input className="rounded-md border-gray-300 text-sm" value={l.description} onChange={(e) => ubah(i, 'description', e.target.value)} />
                                    <input type="number" step="any" className="rounded-md border-gray-300 text-sm" value={l.qty} onChange={(e) => ubah(i, 'qty', e.target.value)} />
                                    <input type="number" step="any" className="rounded-md border-gray-300 text-sm" value={l.price} onChange={(e) => ubah(i, 'price', e.target.value)} />
                                    <select className="rounded-md border-gray-300 text-sm disabled:bg-gray-50" disabled={beli && !!it} value={l.account_id} onChange={(e) => ubah(i, 'account_id', e.target.value)}>
                                        {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
                                    </select>
                                    <span className="text-right text-sm">{angka(jumlah(l))}</span>
                                    {data.lines.length > 1 ? (
                                        <button type="button" aria-label="Hapus baris" className="text-gray-400 hover:text-[#B3261E]"
                                            onClick={() => setData('lines', data.lines.filter((_, x) => x !== i))}>×</button>
                                    ) : <span />}
                                </div>
                            );
                        })}
                        <button type="button" className="text-sm text-[#123B33] underline" onClick={() => setData('lines', [...data.lines, baris()])}>+ Tambah baris</button>
                    </div>
                    <p className="mt-3 text-xs text-[#6B7570]">
                        {beli ? 'Barang yang dipilih akan menambah stok, dan akunnya otomatis ke akun persediaan.'
                              : 'Barang yang dipilih akan mengurangi stok dan membuat jurnal HPP otomatis.'}
                    </p>
                    {(errors.lines || errBaris) && <p className="mt-3 text-sm text-red-600">{errors.lines || errBaris}</p>}
                    <div className="mt-4 flex justify-end border-t border-[#DFE2DA] pt-4">
                        <p className="rk-display text-xl font-semibold">Total Rp {angka(total)}</p>
                    </div>
                </div>

                <div className="flex justify-end gap-2">
                    <Link href={route(`${kind}.index`)} className="rounded-md border bg-white px-4 py-2 text-sm">Batal</Link>
                    <button disabled={processing || total <= 0} className="rounded-md bg-[#123B33] px-5 py-2 text-sm text-white disabled:opacity-50">Simpan faktur</button>
                </div>
            </form>
        </AuthenticatedLayout>
    );
}
