import PublicLayout, { DaftarProduk, waLink } from '@/Layouts/PublicLayout';
import { Head, Link } from '@inertiajs/react';

const KATEGORI = ['Sepatu', 'Sandal', 'Jaket', 'Tas', 'Dompet', 'Ikat pinggang'];

const KEUNGGULAN = [
    ['Kulit asli', 'Bahan kulit asli pilihan dengan kualitas yang terjaga.'],
    ['Awet dipakai', 'Jahitan kuat, nyaman dipakai setiap hari dalam waktu lama.'],
    ['Harga bersahabat', 'Harga standar, melayani pembelian grosir maupun eceran.'],
];

// cuplikan ulasan pelanggan dari Google
const ULASAN = [
    'Sedia aneka sepatu, sandal, jaket, tas, dompet, dan ikat pinggang.',
    'Sepatu bahan kulit asli, kwalitasnya bagus 👍👍',
    'Merk sepatu rekomended banget, kulit, awet (dipakai sampai bosen), harga standar.',
];

const RATING = { nilai: '4,5', jumlah: 30 };

function Bintang({ className = '' }) {
    return (
        <span className={`tracking-tight text-[#E2B33C] ${className}`} aria-hidden="true">★★★★★</span>
    );
}

export default function Home({ profile, products }) {
    const mapSrc = profile.address
        ? `https://www.google.com/maps?q=${encodeURIComponent(profile.name + ', ' + profile.address)}&output=embed`
        : null;

    return (
        <PublicLayout profile={profile} overlay>
            <Head title={profile.name} />

            {/* HERO dengan foto toko */}
            <section className="relative flex min-h-[92vh] items-center overflow-hidden">
                <img src="/images/toko-prohana.webp" alt={`Suasana toko ${profile.name}`}
                    className="absolute inset-0 h-full w-full scale-105 object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0D2D27]/95 via-[#0D2D27]/75 to-[#0D2D27]/30" />

                <div className="relative mx-auto w-full max-w-6xl px-6 pb-16 pt-32">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm text-white backdrop-blur">
                        <Bintang /> {RATING.nilai} · {RATING.jumlah} ulasan Google
                    </span>
                    <h1 className="rk-display mt-6 max-w-3xl text-4xl font-semibold leading-[1.08] text-white md:text-6xl">
                        {profile.tagline}
                    </h1>
                    <p className="mt-5 max-w-xl text-lg text-white/80">
                        Toko sepatu &amp; aksesoris kulit di Kabupaten Tegal. Grosir dan eceran.
                    </p>
                    <div className="mt-10 flex flex-wrap gap-3">
                        <Link href="/produk" className="rounded-full bg-[#C79A3B] px-6 py-3 font-medium text-white shadow-lg hover:bg-[#B08530]">
                            Lihat produk
                        </Link>
                        {profile.whatsapp && (
                            <a href={waLink(profile.whatsapp)} target="_blank" rel="noreferrer"
                                className="rounded-full border border-white/60 px-6 py-3 font-medium text-white hover:bg-white hover:text-[#123B33]">
                                Pesan lewat WhatsApp
                            </a>
                        )}
                    </div>

                    <div className="mt-14 flex flex-wrap gap-2">
                        {KATEGORI.map((k) => (
                            <span key={k} className="rounded-full bg-white/10 px-4 py-1.5 text-sm text-white/90 backdrop-blur">{k}</span>
                        ))}
                    </div>
                </div>
            </section>

            {/* KEUNGGULAN */}
            <section className="relative z-10 mx-auto -mt-12 max-w-6xl px-6">
                <div className="grid gap-4 md:grid-cols-3">
                    {KEUNGGULAN.map(([judul, isi], i) => (
                        <div key={judul} className="rounded-xl border border-[#E3E4DD] bg-white p-6 shadow-lg">
                            <span className="rk-display text-sm font-semibold text-[#C79A3B]">0{i + 1}</span>
                            <h3 className="rk-display mt-1 text-xl font-semibold text-[#123B33]">{judul}</h3>
                            <p className="mt-2 text-sm text-[#6B7570]">{isi}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* TENTANG */}
            <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 md:grid-cols-2">
                <div className="relative">
                    <img src="/images/toko-prohana.webp" alt={`Bagian dalam toko ${profile.name}`}
                        className="aspect-[4/3] w-full rounded-2xl object-cover shadow-xl" />
                    <div className="absolute -bottom-6 -right-4 rounded-xl bg-[#123B33] px-6 py-4 text-white shadow-xl md:-right-6">
                        <p className="rk-display text-3xl font-semibold">{RATING.nilai}<span className="text-lg text-white/60">/5</span></p>
                        <Bintang className="text-sm" />
                        <p className="text-xs text-white/70">{RATING.jumlah} ulasan Google</p>
                    </div>
                </div>
                <div>
                    <p className="text-sm font-semibold uppercase tracking-widest text-[#C79A3B]">Tentang kami</p>
                    <h2 className="rk-display mt-2 text-3xl font-semibold text-[#123B33] md:text-4xl">Kenali {profile.name}</h2>
                    <p className="mt-5 whitespace-pre-line leading-relaxed text-[#3C4743]">{profile.about}</p>
                </div>
            </section>

            {/* PRODUK */}
            <section className="bg-white">
                <div className="mx-auto max-w-6xl px-6 py-20">
                    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="text-sm font-semibold uppercase tracking-widest text-[#C79A3B]">Produk</p>
                            <h2 className="rk-display mt-2 text-3xl font-semibold text-[#123B33] md:text-4xl">Produk pilihan</h2>
                        </div>
                        <Link href="/produk" className="rounded-full border border-[#123B33] px-5 py-2 text-sm font-medium text-[#123B33] hover:bg-[#123B33] hover:text-white">
                            Lihat semua produk
                        </Link>
                    </div>
                    <DaftarProduk products={products} />
                </div>
            </section>

            {/* ULASAN */}
            <section className="bg-[#123B33]">
                <div className="mx-auto max-w-6xl px-6 py-20">
                    <p className="text-sm font-semibold uppercase tracking-widest text-[#C79A3B]">Ulasan pelanggan</p>
                    <h2 className="rk-display mt-2 text-3xl font-semibold text-white md:text-4xl">Kata mereka tentang kami</h2>
                    <div className="mt-10 grid gap-5 md:grid-cols-3">
                        {ULASAN.map((u) => (
                            <figure key={u} className="rounded-xl border border-white/10 bg-white/5 p-6">
                                <Bintang />
                                <blockquote className="mt-3 leading-relaxed text-white/90">“{u}”</blockquote>
                                <figcaption className="mt-4 text-xs text-white/50">Ulasan Google</figcaption>
                            </figure>
                        ))}
                    </div>
                </div>
            </section>

            {/* KONTAK + PETA */}
            <section id="kontak" className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[1fr_1.4fr]">
                <div>
                    <p className="text-sm font-semibold uppercase tracking-widest text-[#C79A3B]">Kontak</p>
                    <h2 className="rk-display mt-2 text-3xl font-semibold text-[#123B33] md:text-4xl">Kunjungi toko kami</h2>
                    <dl className="mt-8 space-y-5">
                        {profile.address && <div><dt className="text-sm text-[#6B7570]">Alamat</dt><dd className="font-medium">{profile.address}</dd></div>}
                        {profile.hours && <div><dt className="text-sm text-[#6B7570]">Jam buka</dt><dd className="font-medium">{profile.hours}</dd></div>}
                        {profile.phone && <div><dt className="text-sm text-[#6B7570]">Telepon</dt><dd className="font-medium">{profile.phone}</dd></div>}
                        {profile.whatsapp && (
                            <div><dt className="text-sm text-[#6B7570]">WhatsApp</dt>
                                <dd><a className="font-medium text-[#123B33] underline" href={waLink(profile.whatsapp)} target="_blank" rel="noreferrer">{profile.whatsapp}</a></dd></div>
                        )}
                        {profile.email && (
                            <div><dt className="text-sm text-[#6B7570]">Email</dt>
                                <dd><a className="font-medium underline" href={`mailto:${profile.email}`}>{profile.email}</a></dd></div>
                        )}
                        {!profile.whatsapp && !profile.phone && !profile.email && !profile.address && (
                            <p className="text-[#6B7570]">Kontak belum diisi.</p>
                        )}
                    </dl>
                    {profile.whatsapp && (
                        <a href={waLink(profile.whatsapp)} target="_blank" rel="noreferrer"
                            className="mt-8 inline-block rounded-full bg-[#123B33] px-6 py-3 font-medium text-white hover:bg-[#0D2D27]">
                            Chat via WhatsApp
                        </a>
                    )}
                </div>
                {mapSrc && (
                    <iframe title={`Lokasi ${profile.name}`} src={mapSrc} loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="h-[380px] w-full rounded-2xl border border-[#E3E4DD] shadow-lg" />
                )}
            </section>
        </PublicLayout>
    );
}
