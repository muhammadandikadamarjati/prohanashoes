import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';

const inputCls = 'w-full rounded-md border-gray-300 text-sm';
const Err = ({ e }) => (e ? <p className="mt-1 text-sm text-red-600">{e}</p> : null);

async function perkecil(file, sisi, mutu) {
    const bmp = await createImageBitmap(file);
    const skala = Math.min(1, sisi / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * skala));
    c.height = Math.max(1, Math.round(bmp.height * skala));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', mutu);
}

const Kotak = ({ judul, ket, children }) => (
    <section className="rk-panel space-y-4 p-6">
        <div>
            <h3 className="rk-display font-semibold">{judul}</h3>
            {ket && <p className="text-sm text-[#6B7570]">{ket}</p>}
        </div>
        {children}
    </section>
);

export default function Edit({ settings: s, themes }) {
    const { data, setData, put, processing, errors, recentlySuccessful } = useForm({
        theme: s.theme, hero_subtitle: s.hero_subtitle ?? '', rating: s.rating ?? '', rating_note: s.rating_note ?? '',
        cta_text: s.cta_text, wa_text: s.wa_text, wa_template: s.wa_template,
        show_about: s.show_about, show_products: s.show_products, show_contact: s.show_contact,
        home_products: s.home_products, hero_data: '', remove_hero: false,
    });
    const [galat, setGalat] = useState('');
    const [sedang, setSedang] = useState(false);
    const berkas = useRef(null);
    const pal = themes[data.theme] ?? themes.pinus;
    const hero = data.hero_data || (s.hero_image && !data.remove_hero ? s.hero_image : '');

    const pilih = async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        if (!f.type.startsWith('image/')) return setGalat('File harus berupa gambar.');
        if (f.size > 15 * 1024 * 1024) return setGalat('Ukuran foto maksimal 15 MB.');
        setGalat(''); setSedang(true);
        try {
            setData((d) => ({ ...d, hero_data: '', remove_hero: false }));
            const besar = await perkecil(f, 1600, 0.8);
            setData((d) => ({ ...d, hero_data: besar, remove_hero: false }));
        } catch {
            setGalat('Foto tidak bisa dibaca. Gunakan format JPG atau PNG.');
        } finally {
            setSedang(false);
        }
    };

    const submit = (e) => {
        e.preventDefault();
        put(route('site.update'), { preserveScroll: true, onSuccess: () => setData((d) => ({ ...d, hero_data: '', remove_hero: false })) });
    };

    const cek = (k, label) => (
        <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={data[k]} onChange={(e) => setData(k, e.target.checked)} /> {label}
        </label>
    );

    return (
        <AuthenticatedLayout header={<h2>Tampilan Website</h2>}>
            <Head title="Tampilan Website" />
            <form onSubmit={submit} className="mx-auto max-w-3xl space-y-4 p-6">
                <Kotak judul="Tema warna" ket="Warna dipakai di seluruh website publik.">
                    <div className="grid gap-3 sm:grid-cols-2">
                        {Object.entries(themes).map(([k, t]) => (
                            <button type="button" key={k} onClick={() => setData('theme', k)}
                                className={`flex items-center gap-3 rounded-md border p-3 text-left ${data.theme === k ? 'border-[#123B33] ring-2 ring-[#123B33]/30' : 'border-[#DFE2DA]'}`}>
                                <span className="flex h-8 w-16 overflow-hidden rounded">
                                    <i className="flex-1" style={{ background: t.sp }} /><i className="flex-1" style={{ background: t.sa }} /><i className="flex-1" style={{ background: t.sb }} />
                                </span>
                                <span className="text-sm">{t.label}</span>
                            </button>
                        ))}
                    </div>
                    <div className="overflow-hidden rounded-md" style={{ background: pal.sp, color: '#fff' }}>
                        <div className="p-5">
                            <p className="rk-display text-lg font-semibold">Pratinjau judul website</p>
                            <p className="mt-1 text-sm opacity-80">{data.hero_subtitle || 'Subjudul akan tampil di sini.'}</p>
                            <span className="mt-3 inline-block rounded-full px-4 py-1.5 text-sm font-medium" style={{ background: pal.sa, color: pal.sp }}>{data.cta_text || 'Tombol'}</span>
                        </div>
                    </div>
                </Kotak>

                <Kotak judul="Bagian atas (hero)">
                    <div>
                        <label className="text-sm text-gray-600">Gambar latar</label>
                        <div className="mt-1 flex items-center gap-4">
                            <div className="grid h-20 w-36 shrink-0 place-items-center overflow-hidden rounded-md bg-[#F2F3EF] text-xs text-gray-400">
                                {hero ? <img src={hero} alt="" className="h-full w-full object-cover" /> : (sedang ? 'Memproses...' : 'Belum ada')}
                            </div>
                            <div className="space-y-2 text-sm">
                                <input ref={berkas} type="file" accept="image/*" className="hidden" onChange={pilih} />
                                <button type="button" disabled={sedang} onClick={() => berkas.current?.click()} className="rounded-md border px-3 py-1.5 disabled:opacity-50">{hero ? 'Ganti gambar' : 'Pilih gambar'}</button>
                                {hero && !sedang && <button type="button" className="ml-2 text-[#B3261E] hover:underline" onClick={() => setData((d) => ({ ...d, hero_data: '', remove_hero: !!s.hero_image }))}>Hapus gambar</button>}
                                <p className="text-xs text-gray-400">Foto toko atau produk, format lebar. Diperkecil otomatis.</p>
                            </div>
                        </div>
                        {galat && <p className="mt-1 text-sm text-red-600">{galat}</p>}
                        <Err e={errors.hero_data} />
                    </div>
                    <div><label className="text-sm text-gray-600">Subjudul</label>
                        <input className={inputCls} value={data.hero_subtitle} onChange={(e) => setData('hero_subtitle', e.target.value)} /><Err e={errors.hero_subtitle} /></div>
                    <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
                        <div><label className="text-sm text-gray-600">Rating (0-5)</label>
                            <input type="number" step="0.1" min="0" max="5" className={inputCls} value={data.rating} onChange={(e) => setData('rating', e.target.value)} /><Err e={errors.rating} /></div>
                        <div><label className="text-sm text-gray-600">Keterangan rating</label>
                            <input className={inputCls} value={data.rating_note} onChange={(e) => setData('rating_note', e.target.value)} placeholder="Contoh: 30 ulasan Google" /><Err e={errors.rating_note} /></div>
                    </div>
                    <p className="-mt-2 text-xs text-gray-400">Kosongkan rating untuk menyembunyikan badge. Isi sesuai data sebenarnya, angkanya tidak diambil otomatis dari Google.</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div><label className="text-sm text-gray-600">Teks tombol utama</label>
                            <input className={inputCls} value={data.cta_text} onChange={(e) => setData('cta_text', e.target.value)} /><Err e={errors.cta_text} /></div>
                        <div><label className="text-sm text-gray-600">Teks tombol WhatsApp</label>
                            <input className={inputCls} value={data.wa_text} onChange={(e) => setData('wa_text', e.target.value)} /><Err e={errors.wa_text} /></div>
                    </div>
                </Kotak>

                <Kotak judul="Pesanan lewat WhatsApp" ket="Dipakai oleh tombol Pesan di tiap produk. Nomor WhatsApp diatur di menu Profil.">
                    <div><label className="text-sm text-gray-600">Template pesan</label>
                        <input className={inputCls} value={data.wa_template} onChange={(e) => setData('wa_template', e.target.value)} />
                        <p className="mt-1 text-xs text-gray-400">Gunakan {'{produk}'} untuk nama produk dan {'{harga}'} untuk harganya.</p><Err e={errors.wa_template} /></div>
                </Kotak>

                <Kotak judul="Bagian beranda">
                    <div className="flex flex-wrap gap-x-8 gap-y-2">
                        {cek('show_products', 'Produk')}{cek('show_about', 'Tentang kami')}{cek('show_contact', 'Kontak')}
                    </div>
                    <div className="max-w-xs"><label className="text-sm text-gray-600">Jumlah produk di beranda</label>
                        <select className={inputCls} value={data.home_products} onChange={(e) => setData('home_products', Number(e.target.value))}>
                            {[4, 6, 8, 12].map((n) => <option key={n} value={n}>{n} produk</option>)}
                        </select><Err e={errors.home_products} /></div>
                    <p className="text-xs text-gray-400">Produk bertanda Unggulan tampil lebih dulu. Atur di menu Produk.</p>
                </Kotak>

                <div className="flex items-center gap-4">
                    <button disabled={processing || sedang} className="rounded-md bg-[#123B33] px-5 py-2 text-sm text-white disabled:opacity-50">Simpan perubahan</button>
                    {recentlySuccessful && <span className="text-sm text-[#17735A]">Tersimpan.</span>}
                    <a href="/" target="_blank" className="ml-auto text-sm text-[#123B33] underline">Lihat website</a>
                </div>
            </form>
        </AuthenticatedLayout>
    );
}
