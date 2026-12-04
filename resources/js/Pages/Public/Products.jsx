import PublicLayout, { DaftarProduk } from '@/Layouts/PublicLayout';
import { Head } from '@inertiajs/react';

export default function Products({ profile, products }) {
    return (
        <PublicLayout profile={profile}>
            <Head title={`Produk - ${profile.name}`} />
            <section className="mx-auto max-w-3xl px-6 py-16">
                <h1 className="rk-display text-4xl font-semibold text-[#123B33]">Produk</h1>
                <p className="mb-8 mt-2 text-[#6B7570]">Harga dalam rupiah. Hubungi kami untuk ukuran dan pemesanan.</p>
                <DaftarProduk products={products} />
            </section>
        </PublicLayout>
    );
}
