import { Link, usePage } from '@inertiajs/react';
import { useState } from 'react';

const Ikon = ({ d }) => (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor"
        strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
    </svg>
);

const semua = [
    { label: 'Dashboard', name: 'dashboard', match: 'dashboard', d: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },

    { grup: 'Kas', label: 'Transaksi', name: 'transactions.index', match: 'transactions.*', d: 'M7 4v16M7 4L4 7M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3' },
    { label: 'Laporan kas', name: 'reports.index', match: 'reports.*', d: 'M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6' },
    { label: 'Kategori', name: 'categories.index', match: 'categories.*', d: 'M3 12V4h8l9 9-8 8zM7.5 8.5h.01' },

    { grup: 'Jual beli', label: 'Penjualan', name: 'sales.index', match: 'sales.*', d: 'M4 6h16l-1.5 9h-13zM6 6L5 3H2M9 20h.01M17 20h.01' },
    { label: 'Pembelian', name: 'purchases.index', match: 'purchases.*', d: 'M6 7h12l1 13H5zM9 7a3 3 0 016 0' },
    { label: 'Kontak', name: 'contacts.index', match: 'contacts.*', d: 'M16 20v-1a4 4 0 00-4-4H8a4 4 0 00-4 4v1M10 11a3 3 0 100-6 3 3 0 000 6zM20 20v-1a3 3 0 00-2-2.8M16 5.2a3 3 0 010 5.6' },
    { grup: 'Persediaan', label: 'Barang & stok', name: 'items.index', match: 'items.*', d: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8' },
    { label: 'Produksi', name: 'production.index', match: 'production.*', d: 'M3 21h18M5 21V10l5 3V8l5 3V4h4v17' },
    { grup: 'Akuntansi', label: 'Kas & Bank', name: 'cashbank.index', match: 'cashbank.*', d: 'M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 7l2-3h12M17 13h.01' },
    { label: 'Aset tetap', name: 'assets.index', match: 'assets.*', d: 'M4 20h16M6 20V9l6-5 6 5v11M10 20v-5h4v5' },
    { label: 'Daftar akun', name: 'accounts.index', match: 'accounts.*', d: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01' },
    { label: 'Jurnal umum', name: 'journals.index', match: 'journals.*', d: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11' },
    { label: 'Buku besar', name: 'ledger.index', match: 'ledger.*', d: 'M4 5h16M4 10h16M4 15h16M9 3v18' },
    { label: 'Laporan keuangan', name: 'statements.index', match: 'statements.*', d: 'M5 20V10M12 20V4M19 20v-7' },

    { grup: 'Pengaturan', admin: true, label: 'Produk', name: 'products.index', match: 'products.*', d: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8' },
    { admin: true, label: 'Profil', name: 'company.edit', match: 'company.*', d: 'M4 21V5l8-2v18M12 9h8v12M7 8h2M7 12h2M7 16h2' },
    { admin: true, label: 'Riwayat', name: 'audit.index', match: 'audit.*', d: 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
];

export default function AuthenticatedLayout({ header, children }) {
    const { user } = usePage().props.auth;
    const [open, setOpen] = useState(false);
    const menu = semua.filter((m) => !m.admin || user.role === 'admin');

    const sidebar = (
        <nav className="flex h-full w-60 flex-col bg-[#123B33] text-[#C9D8D3]">
            <div className="px-5 py-6 leading-tight">
                <p className="rk-display text-lg font-semibold text-white">Sepatu Rohana</p>
                <p className="text-xs text-[#8FAAA2]">Kas perusahaan</p>
            </div>

            <ul className="flex-1 space-y-0.5 overflow-y-auto px-3">
                {menu.map((m) => {
                    const aktif = route().current(m.match);
                    return (
                        <li key={m.name}>
                            {m.grup && <p className="mb-1 mt-5 px-3 text-xs text-[#8FAAA2]">{m.grup}</p>}
                            <Link href={route(m.name)} onClick={() => setOpen(false)}
                                className={`relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                                    aktif ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white'}`}>
                                {aktif && <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-[#C79A3B]" />}
                                <Ikon d={m.d} />
                                {m.label}
                            </Link>
                        </li>
                    );
                })}
            </ul>

            <div className="border-t border-white/10 p-4 text-sm">
                <p className="truncate font-medium text-white">{user.name}</p>
                {user.name.toLowerCase() !== user.role && (
                    <p className="text-xs text-[#8FAAA2]">{user.role === 'admin' ? 'Admin' : 'Viewer'}</p>
                )}
                <div className="mt-3 flex gap-4">
                    <a href="/" target="_blank" className="hover:text-white">Website</a>
                    <Link href={route('profile.edit')} className="hover:text-white">Akun</Link>
                    <Link href={route('logout')} method="post" as="button" className="hover:text-white">Keluar</Link>
                </div>
            </div>
        </nav>
    );

    return (
        <div className="min-h-screen bg-[#F2F3EF] lg:pl-60">
            <aside className="fixed inset-y-0 left-0 z-40 hidden lg:block">{sidebar}</aside>

            {open && (
                <div className="fixed inset-0 z-40 lg:hidden">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
                    <div className="absolute inset-y-0 left-0">{sidebar}</div>
                </div>
            )}

            <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-[#DFE2DA] bg-[#F2F3EF]/95 px-4 py-3 backdrop-blur lg:hidden">
                <button onClick={() => setOpen(true)} aria-label="Buka menu" className="rounded-md p-1.5 text-[#123B33]">
                    <Ikon d="M4 7h16M4 12h16M4 17h16" />
                </button>
                <span className="rk-display font-semibold text-[#123B33]">Sepatu Rohana</span>
            </div>

            <main>
                {header && <div className="rk-title mx-auto max-w-7xl px-6 pb-0 pt-8">{header}</div>}
                {children}
            </main>
        </div>
    );
}
