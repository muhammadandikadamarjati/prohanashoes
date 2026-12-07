import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { angka } from '@/lib/format';
import { Head, Link } from '@inertiajs/react';
import axios from 'axios';
import readXlsxFile from 'read-excel-file';
import { useRef, useState } from 'react';

const KOLOM = ['tanggal', 'kategori', 'rekening', 'nominal', 'keterangan'];

async function baca(file) {
    const data = await readXlsxFile(file);
    if (data.length < 2) throw new Error('File kosong. Isi data mulai dari baris ke-2.');
    const head = data[0].map((h) => String(h ?? '').trim().toLowerCase());
    const idx = Object.fromEntries(KOLOM.map((k) => [k, head.indexOf(k)]));
    const hilang = ['tanggal', 'kategori', 'nominal'].filter((k) => idx[k] < 0);
    if (hilang.length) throw new Error('Kolom tidak ditemukan: ' + hilang.join(', ') + '. Gunakan template dari tombol Unduh template.');

    const nilai = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v ?? '');
    return data.slice(1)
        .map((r, i) => ({
            no: i + 2,
            tanggal: nilai(r[idx.tanggal]),
            kategori: nilai(r[idx.kategori]),
            rekening: idx.rekening >= 0 ? nilai(r[idx.rekening]) : '',
            nominal: nilai(r[idx.nominal]),
            keterangan: idx.keterangan >= 0 ? nilai(r[idx.keterangan]) : '',
        }))
        .filter((r) => [r.tanggal, r.kategori, r.nominal].some((v) => v !== ''))
        .filter((r) => !String(r.keterangan).toUpperCase().startsWith('CONTOH'));
}

const pesan = (e) => e.response?.data?.message || e.response?.data?.errors?.rows?.[0] || e.message || 'Terjadi kesalahan.';

export default function Import({ maks, siap }) {
    const [baris, setBaris] = useState([]);
    const [hasil, setHasil] = useState(null);
    const [proses, setProses] = useState('');
    const [galat, setGalat] = useState('');
    const [selesai, setSelesai] = useState(null);
    const berkas = useRef(null);

    const pilih = async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        setGalat(''); setHasil(null); setSelesai(null); setBaris([]);
        if (!/\.xlsx$/i.test(f.name)) return setGalat('Gunakan file Excel berakhiran .xlsx (bukan .xls atau .csv).');
        setProses('Membaca file...');
        try {
            const rows = await baca(f);
            if (rows.length === 0) throw new Error('Tidak ada baris data. Hapus baris CONTOH dan isi transaksi Anda.');
            if (rows.length > maks) throw new Error(`Maksimal ${maks} baris per file. File ini berisi ${rows.length} baris.`);
            setBaris(rows);
            setProses('Memeriksa data...');
            const { data } = await axios.post(route('transactions.import.run'), { rows, commit: false });
            setHasil(data);
        } catch (err) {
            setGalat(pesan(err));
        } finally {
            setProses('');
        }
    };

    const simpan = async () => {
        setGalat(''); setProses('Menyimpan...');
        try {
            const { data } = await axios.post(route('transactions.import.run'), { rows: baris, commit: true });
            setSelesai(data.imported); setHasil(null); setBaris([]);
        } catch (err) {
            setGalat(pesan(err));
        } finally {
            setProses('');
        }
    };

    return (
        <AuthenticatedLayout header={<h2>Impor Transaksi dari Excel</h2>}>
            <Head title="Impor Excel" />
            <div className="mx-auto max-w-6xl space-y-4 p-6">
                {!siap && (
                    <div className="rounded-md bg-[#F4E9CF] p-3 text-sm text-[#8A6D2B]">
                        Kategori atau akun kas belum ada. Isi dulu di menu <Link href={route('categories.index')} className="underline">Kategori</Link> dan{' '}
                        <Link href={route('accounts.index')} className="underline">Daftar akun</Link>.
                    </div>
                )}

                <div className="rk-panel grid gap-4 p-6 md:grid-cols-3">
                    <div><p className="rk-display font-semibold">1. Unduh template</p>
                        <p className="mt-1 text-sm text-[#6B7570]">Berisi contoh pengisian dan daftar kategori serta rekening yang boleh dipakai.</p>
                        <a href={route('transactions.import.template')} className="mt-3 inline-block rounded-md border px-3 py-1.5 text-sm hover:bg-[#F7F8F5]">Unduh template</a></div>
                    <div><p className="rk-display font-semibold">2. Isi di Excel</p>
                        <p className="mt-1 text-sm text-[#6B7570]">Kolom: Tanggal, Kategori, Rekening (boleh kosong, otomatis Kas), Nominal, Keterangan. Hapus baris CONTOH. Maksimal {maks} baris.</p></div>
                    <div><p className="rk-display font-semibold">3. Unggah</p>
                        <p className="mt-1 text-sm text-[#6B7570]">Data diperiksa dulu. Tidak ada yang tersimpan sampai Anda menekan Impor.</p>
                        <input ref={berkas} type="file" accept=".xlsx" className="hidden" onChange={pilih} />
                        <button disabled={!siap || !!proses} onClick={() => berkas.current?.click()}
                            className="mt-3 rounded-md bg-[#123B33] px-4 py-2 text-sm text-white disabled:opacity-50">Pilih file Excel</button></div>
                </div>

                {proses && <p className="text-sm text-[#6B7570]">{proses}</p>}
                {galat && <div className="rounded-md bg-[#F6E4E2] p-3 text-sm text-[#B3261E]">{galat}</div>}
                {selesai !== null && (
                    <div className="rounded-md bg-[#E3F0EA] p-3 text-sm text-[#17735A]">
                        {selesai} transaksi berhasil diimpor. <Link href={route('transactions.index')} className="underline">Lihat di Transaksi</Link>.
                    </div>
                )}

                {hasil && (
                    <>
                        <div className="rk-panel flex flex-wrap items-center gap-x-8 gap-y-2 p-4 text-sm">
                            <span>Baris benar <b className="text-[#17735A]">{hasil.valid}</b></span>
                            <span>Baris salah <b className={hasil.invalid ? 'text-[#B3261E]' : ''}>{hasil.invalid}</b></span>
                            <span>Total masuk <b>{angka(hasil.masuk)}</b></span>
                            <span>Total keluar <b>{angka(hasil.keluar)}</b></span>
                            <button disabled={hasil.invalid > 0 || hasil.valid === 0 || !!proses} onClick={simpan}
                                className="ml-auto rounded-md bg-[#123B33] px-4 py-2 text-white disabled:opacity-50">Impor {hasil.valid} transaksi</button>
                        </div>
                        {hasil.invalid > 0 && <p className="text-sm text-[#B3261E]">Perbaiki baris yang salah di Excel, lalu unggah ulang file yang sama.</p>}
                        <div className="rk-panel overflow-x-auto">
                            <table className="w-full min-w-[760px] text-sm">
                                <thead className="bg-[#F7F8F5] text-left text-gray-600">
                                    <tr><th className="p-3">Baris</th><th className="p-3">Tanggal</th><th className="p-3">Kategori</th><th className="p-3">Rekening</th>
                                        <th className="p-3 text-right">Nominal</th><th className="p-3">Keterangan</th><th className="p-3">Status</th></tr>
                                </thead>
                                <tbody>
                                    {hasil.rows.map((r) => (
                                        <tr key={r.no} className={`border-t ${r.errors.length ? 'bg-[#F6E4E2]/50' : ''}`}>
                                            <td className="p-3 text-[#6B7570]">{r.no}</td>
                                            <td className="whitespace-nowrap p-3">{r.tanggal ?? '-'}</td>
                                            <td className="p-3">{r.kategori}</td>
                                            <td className="p-3">{r.rekening}</td>
                                            <td className="whitespace-nowrap p-3 text-right">{r.nominal !== null ? angka(r.nominal) : '-'}</td>
                                            <td className="p-3 text-[#6B7570]">{r.keterangan}</td>
                                            <td className="p-3">{r.errors.length === 0
                                                ? <span className="text-[#17735A]">Siap</span>
                                                : r.errors.map((e, i) => <p key={i} className="text-[#B3261E]">{e}</p>)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
