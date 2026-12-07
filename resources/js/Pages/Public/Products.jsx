import PublicLayout from '@/Layouts/PublicLayout';
import ProductGrid from '@/Components/ProductGrid';
import { Head, usePage } from '@inertiajs/react';
import { useState } from 'react';

export default function Products({ profile, site, products }) {
    const { url } = usePage();
    const kategori = [...new Set(products.map((p) => p.category).filter(Boolean))];
    const awal = new URLSearchParams(url.split('?')[1] ?? '').get('kategori') ?? '';
    const [kat, setKat] = useState(kategori.includes(awal) ? awal : '');
    const [q, setQ] = useState('');

    const tampil = products.filter((p) =>
        (!kat || p.category === kat) &&
        (!q || `${p.name} ${p.description ?? ''}`.toLowerCase().includes(q.toLowerCase())));

    const chip = (aktif) => `rounded-full border px-4 py-1.5 text-sm ${aktif ? 'b-sp border-transparent text-white' : 'border-black/15 hover:bg-black/5'}`;

    return (
        <PublicLayout profile={profile} site={site}>
            <Head title={`Produk - ${profile.name}`} />
            <section className="mx-auto max-w-6xl px-6 py-14">
                <h1 className="rk-display t-sp text-4xl font-semibold">Produk</h1>
                <p className="t-sm mt-2">Harga dalam rupiah. Hubungi kami untuk ukuran dan pemesanan.</p>

                <div className="my-8 flex flex-wrap items-center gap-3">
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari produk..."
                        className="w-full rounded-full border-black/15 bg-white px-5 py-2.5 text-sm sm:w-64" />
                    {kategori.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            <button onClick={() => setKat('')} className={chip(kat === '')}>Semua</button>
                            {kategori.map((k) => <button key={k} onClick={() => setKat(k)} className={chip(kat === k)}>{k}</button>)}
                        </div>
                    )}
                </div>

                <p className="t-sm mb-6 text-sm">{tampil.length} produk</p>
                {tampil.length === 0 && products.length > 0
                    ? <p className="t-sm py-10">Tidak ada produk yang cocok.</p>
                    : <ProductGrid products={tampil} site={site} profile={profile} />}
            </section>
        </PublicLayout>
    );
}
