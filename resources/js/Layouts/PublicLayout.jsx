import { Link } from '@inertiajs/react';

export const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
export const waLink = (n) => {
    const d = String(n).replace(/\D/g, '');
    return 'https://wa.me/' + (d.startsWith('0') ? '62' + d.slice(1) : d);
};
const kecil = (u) => u.replace(/^\/foto\/(\d+)/, '/foto/$1/kecil');

export function DaftarProduk({ products }) {
    if (products.length === 0) return <p className="text-[#6B7570]">Produk belum tersedia.</p>;
    const adaFoto = products.some((p) => p.image_url);

    return (
        <ul className="divide-y divide-[#E3E4DD]">
            {products.map((p) => (
                <li key={p.id} className="flex items-center gap-4 py-4">
                    {p.image_url ? (
                        <img src={kecil(p.image_url)} alt={p.name} loading="lazy"
                            className="h-16 w-16 shrink-0 rounded-md bg-[#E9EAE3] object-cover" />
                    ) : (
                        adaFoto && <span className="h-16 w-16 shrink-0 rounded-md bg-[#E9EAE3]" />
                    )}
                    <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-3">
                            <span className="rk-display text-lg font-semibold">{p.name}</span>
                            <span className="flex-1 border-b border-dotted border-[#B9BDB4]" />
                            <span className="font-medium">{rupiah(p.price)}</span>
                        </div>
                        {p.description && <p className="mt-0.5 text-sm text-[#6B7570]">{p.description}</p>}
                    </div>
                </li>
            ))}
        </ul>
    );
}

export default function PublicLayout({ profile, children }) {
    const link = 'text-[#3C4743] hover:text-[#123B33]';

    return (
        <div className="flex min-h-screen flex-col bg-[#F6F5F1] text-[#1B2623]">
            <header className="border-b border-[#E3E4DD]">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-6 py-5">
                    <Link href="/" className="rk-display mr-auto text-xl font-semibold text-[#123B33]">{profile.name}</Link>
                    <nav className="flex gap-6 text-sm">
                        <Link href="/" className={link}>Beranda</Link>
                        <Link href="/produk" className={link}>Produk</Link>
                        <a href="/#kontak" className={link}>Kontak</a>
                    </nav>
                </div>
            </header>

            <main className="flex-1">{children}</main>

            <footer className="bg-[#123B33] text-sm text-[#C9D8D3]">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-8">
                    <p><span className="rk-display font-semibold text-white">{profile.name}</span>
                        {profile.address && <span className="ml-3">{profile.address}</span>}</p>
                    <p>© {new Date().getFullYear()} {profile.name}</p>
                </div>
            </footer>
        </div>
    );
}
