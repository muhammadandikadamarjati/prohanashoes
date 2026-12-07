import PublicLayout, { waLink } from '@/Layouts/PublicLayout';
import ProductGrid from '@/Components/ProductGrid';
import { Head, Link } from '@inertiajs/react';

export default function Home({ profile, site, products, kategori }) {
    const rating = parseFloat(String(site.rating).replace(',', '.')) || 0;
    const bintang = Math.max(0, Math.min(5, Math.round(rating)));

    return (
        <PublicLayout profile={profile} site={site}>
            <Head title={profile.name} />

            <section className="b-sp relative isolate overflow-hidden text-white">
                {site.hero_image && <img src={site.hero_image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />}
                {site.hero_image && (
                    <div className="absolute inset-0 -z-10" style={{ background: 'linear-gradient(90deg, var(--sp) 0%, color-mix(in srgb, var(--sp) 80%, transparent) 50%, color-mix(in srgb, var(--sp) 25%, transparent) 100%)' }} />
                )}
                <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
                    {rating > 0 && (
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm backdrop-blur">
                            <span className="t-sa tracking-widest">{'★'.repeat(bintang)}<span className="opacity-30">{'★'.repeat(5 - bintang)}</span></span>
                            <span>{String(rating).replace('.', ',')}{site.rating_note ? ` · ${site.rating_note}` : ''}</span>
                        </div>
                    )}
                    <h1 className="rk-display max-w-3xl text-4xl font-semibold leading-[1.08] md:text-6xl">{profile.tagline}</h1>
                    {site.hero_subtitle && <p className="mt-5 max-w-xl text-lg text-white/85">{site.hero_subtitle}</p>}

                    <div className="mt-9 flex flex-wrap gap-3">
                        <Link href="/produk" className="b-sa t-sp rounded-full px-6 py-3 font-medium shadow-lg hover:opacity-90">{site.cta_text}</Link>
                        {profile.whatsapp && (
                            <a href={waLink(profile.whatsapp)} target="_blank" rel="noreferrer" className="rounded-full border border-white/40 px-6 py-3 hover:bg-white/10">{site.wa_text}</a>
                        )}
                    </div>

                    {kategori.length > 0 && (
                        <div className="mt-12 flex flex-wrap gap-2">
                            {kategori.map((k) => (
                                <Link key={k} href={`/produk?kategori=${encodeURIComponent(k)}`}
                                    className="rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm backdrop-blur hover:bg-white/20">{k}</Link>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {site.show_products && (
                <section className="mx-auto max-w-6xl px-6 py-16">
                    <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
                        <h2 className="rk-display text-3xl font-semibold">Produk pilihan</h2>
                        <Link href="/produk" className="t-sp rounded-full border border-current px-5 py-2 text-sm hover:opacity-70">Lihat semua produk</Link>
                    </div>
                    <ProductGrid products={products} site={site} profile={profile} />
                </section>
            )}

            {site.show_about && (
                <section className="border-t border-black/10">
                    <div className="mx-auto grid max-w-6xl gap-8 px-6 py-16 md:grid-cols-[1fr_1.6fr]">
                        <h2 className="rk-display text-3xl font-semibold">Tentang kami</h2>
                        <p className="max-w-xl whitespace-pre-line leading-relaxed text-black/70">{profile.about}</p>
                    </div>
                </section>
            )}

            {site.show_contact && (
                <section id="kontak" className="border-t border-black/10">
                    <div className="mx-auto grid max-w-6xl gap-8 px-6 py-16 md:grid-cols-[1fr_1.6fr]">
                        <h2 className="rk-display text-3xl font-semibold">Hubungi kami</h2>
                        <dl className="space-y-4">
                            {profile.whatsapp && <div><dt className="t-sm text-sm">WhatsApp</dt><dd><a className="underline" href={waLink(profile.whatsapp)} target="_blank" rel="noreferrer">{profile.whatsapp}</a></dd></div>}
                            {profile.phone && <div><dt className="t-sm text-sm">Telepon</dt><dd>{profile.phone}</dd></div>}
                            {profile.email && <div><dt className="t-sm text-sm">Email</dt><dd><a className="underline" href={`mailto:${profile.email}`}>{profile.email}</a></dd></div>}
                            {profile.address && <div><dt className="t-sm text-sm">Alamat</dt><dd>{profile.address}</dd></div>}
                            {profile.hours && <div><dt className="t-sm text-sm">Jam buka</dt><dd>{profile.hours}</dd></div>}
                            {!profile.whatsapp && !profile.phone && !profile.email && !profile.address && <p className="t-sm">Kontak belum diisi.</p>}
                        </dl>
                    </div>
                </section>
            )}
        </PublicLayout>
    );
}
