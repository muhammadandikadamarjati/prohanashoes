import { Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
export const waLink = (n) => {
    const d = String(n).replace(/\D/g, '');
    return 'https://wa.me/' + (d.startsWith('0') ? '62' + d.slice(1) : d);
};

export function DaftarProduk({ products }) {
    if (products.length === 0) return <p className="text-[#6B7570]">Produk belum tersedia.</p>;
    return (
        <ul className="grid gap-4 sm:grid-cols-2">
            {products.map((p) => (
                <li key={p.id}
                    className="group rounded-xl border border-[#E3E4DD] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#C79A3B] hover:shadow-lg">
                    <div className="flex items-start justify-between gap-3">
                        <span className="rk-display text-lg font-semibold text-[#123B33]">{p.name}</span>
                        <span className="whitespace-nowrap rounded-full bg-[#F6EFDF] px-3 py-1 text-sm font-semibold text-[#8A6420]">
                            {rupiah(p.price)}
                        </span>
                    </div>
                    {p.description && <p className="mt-2 text-sm text-[#6B7570]">{p.description}</p>}
                </li>
            ))}
        </ul>
    );
}

export default function PublicLayout({ profile, children, overlay = false }) {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 40);
        onScroll();
        window.addEventListener('scroll', onScroll);
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // header transparan di atas hero, berubah solid saat di-scroll
    const solid = !overlay || scrolled;
    const link = solid ? 'text-[#3C4743] hover:text-[#123B33]' : 'text-white/85 hover:text-white';

    return (
        <div className="flex min-h-screen flex-col bg-[#F6F5F1] text-[#1B2623]">
            <header className={`fixed inset-x-0 top-0 z-30 transition-colors duration-300 ${
                solid ? 'border-b border-[#E3E4DD] bg-white/95 shadow-sm backdrop-blur' : 'bg-transparent'}`}>
                <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-6 py-4">
                    <Link href="/" className={`rk-display mr-auto text-xl font-semibold ${solid ? 'text-[#123B33]' : 'text-white'}`}>
                        {profile.name}
                    </Link>
                    <nav className="flex items-center gap-6 text-sm font-medium">
                        <Link href="/" className={link}>Beranda</Link>
                        <Link href="/produk" className={link}>Produk</Link>
                        <a href="/#kontak" className={link}>Kontak</a>
                        {profile.whatsapp && (
                            <a href={waLink(profile.whatsapp)} target="_blank" rel="noreferrer"
                                className="hidden rounded-full bg-[#C79A3B] px-4 py-2 text-white hover:bg-[#B08530] sm:inline-block">
                                WhatsApp
                            </a>
                        )}
                    </nav>
                </div>
            </header>

            <main className={`flex-1 ${overlay ? '' : 'pt-[68px]'}`}>{children}</main>

            <footer className="bg-[#0D2D27] text-sm text-[#C9D8D3]">
                <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-3">
                    <div>
                        <p className="rk-display text-lg font-semibold text-white">{profile.name}</p>
                        {profile.tagline && <p className="mt-2 text-[#9FB5AE]">{profile.tagline}</p>}
                    </div>
                    <div>
                        <p className="mb-2 font-semibold text-white">Alamat</p>
                        <p className="text-[#9FB5AE]">{profile.address || '-'}</p>
                    </div>
                    <div>
                        <p className="mb-2 font-semibold text-white">Kontak</p>
                        {profile.phone && <p className="text-[#9FB5AE]">{profile.phone}</p>}
                        {profile.hours && <p className="text-[#9FB5AE]">{profile.hours}</p>}
                    </div>
                </div>
                <div className="border-t border-white/10">
                    <p className="mx-auto max-w-6xl px-6 py-4 text-xs text-[#7F9890]">
                        © {new Date().getFullYear()} {profile.name}. Semua hak dilindungi.
                    </p>
                </div>
            </footer>
        </div>
    );
}
