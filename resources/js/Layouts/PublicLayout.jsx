import { Link } from '@inertiajs/react';

export const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
export const kecil = (u) => u.replace(/^\/foto\/(\d+)/, '/foto/$1/kecil');
export const waLink = (n, teks = '') => {
    const d = String(n).replace(/\D/g, '');
    return 'https://wa.me/' + (d.startsWith('0') ? '62' + d.slice(1) : d) + (teks ? '?text=' + encodeURIComponent(teks) : '');
};
export const warnaTema = (site) => ({
    '--sp': site.palette.sp, '--sa': site.palette.sa, '--sb': site.palette.sb, '--si': site.palette.si, '--sm': site.palette.sm,
});

export default function PublicLayout({ profile, site, children }) {
    return (
        <div className="b-sb t-si flex min-h-screen flex-col" style={warnaTema(site)}>
            <header className="border-b border-black/10">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-6 py-5">
                    <Link href="/" className="rk-display t-sp mr-auto text-xl font-semibold">{profile.name}</Link>
                    <nav className="flex gap-6 text-sm">
                        <Link href="/" className="hover:opacity-60">Beranda</Link>
                        <Link href="/produk" className="hover:opacity-60">Produk</Link>
                        {site.show_contact && <a href="/#kontak" className="hover:opacity-60">Kontak</a>}
                    </nav>
                </div>
            </header>

            <main className="flex-1">{children}</main>

            <footer className="b-sp text-sm text-white/80">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-8">
                    <p><span className="rk-display font-semibold text-white">{profile.name}</span>{profile.address && <span className="ml-3">{profile.address}</span>}</p>
                    <p>© {new Date().getFullYear()} {profile.name}</p>
                </div>
            </footer>
        </div>
    );
}
