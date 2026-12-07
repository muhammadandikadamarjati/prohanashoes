import { kecil, rupiah, waLink } from '@/Layouts/PublicLayout';
import { useEffect, useState } from 'react';

const pesan = (site, p) => site.wa_template.split('{produk}').join(p.name).split('{harga}').join(rupiah(p.price));

export default function ProductGrid({ products, site, profile }) {
    const [buka, setBuka] = useState(null);

    useEffect(() => {
        if (!buka) return;
        const tutup = (e) => e.key === 'Escape' && setBuka(null);
        document.addEventListener('keydown', tutup);
        document.body.style.overflow = 'hidden';
        return () => { document.removeEventListener('keydown', tutup); document.body.style.overflow = ''; };
    }, [buka]);

    if (products.length === 0) return <p className="t-sm">Produk belum tersedia.</p>;

    return (
        <>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 lg:grid-cols-4">
                {products.map((p) => (
                    <li key={p.id}>
                        <button onClick={() => setBuka(p)} className="group block w-full text-left">
                            <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-[#E9EAE3]">
                                {p.image_url ? (
                                    <img src={kecil(p.image_url)} srcSet={`${kecil(p.image_url)} 240w, ${p.image_url} 900w`} sizes="(min-width: 1024px) 25vw, 50vw"
                                        alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                                ) : (
                                    <span className="rk-display t-sp grid h-full w-full place-items-center text-5xl opacity-30">{p.name.charAt(0)}</span>
                                )}
                                {!!p.is_featured && <span className="b-sa t-sp absolute left-2 top-2 rounded-full px-2.5 py-0.5 text-xs font-medium">Unggulan</span>}
                            </div>
                            {p.category && <p className="t-sm mt-3 text-xs">{p.category}</p>}
                            <h3 className="rk-display mt-0.5 text-base font-semibold leading-snug">{p.name}</h3>
                            <p className="mt-1 font-medium">{rupiah(p.price)}</p>
                        </button>
                    </li>
                ))}
            </ul>

            {buka && (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-6" onClick={() => setBuka(null)}>
                    <div role="dialog" aria-modal="true" aria-label={buka.name} onClick={(e) => e.stopPropagation()}
                        className="grid max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-xl bg-white sm:rounded-xl md:grid-cols-2">
                        <div className="aspect-[4/5] bg-[#E9EAE3] md:aspect-auto md:min-h-[26rem]">
                            {buka.image_url
                                ? <img src={buka.image_url} alt={buka.name} className="h-full w-full object-cover" />
                                : <span className="rk-display t-sp grid h-full w-full place-items-center text-7xl opacity-30">{buka.name.charAt(0)}</span>}
                        </div>
                        <div className="flex flex-col p-6">
                            {buka.category && <p className="t-sm text-sm">{buka.category}</p>}
                            <h3 className="rk-display mt-1 text-2xl font-semibold leading-tight">{buka.name}</h3>
                            <p className="t-sp rk-display mt-3 text-2xl font-semibold">{rupiah(buka.price)}</p>
                            {buka.description && <p className="mt-4 whitespace-pre-line leading-relaxed text-black/70">{buka.description}</p>}
                            <div className="mt-auto flex flex-wrap gap-3 pt-6">
                                {profile.whatsapp && (
                                    <a href={waLink(profile.whatsapp, pesan(site, buka))} target="_blank" rel="noreferrer"
                                        className="b-sp flex-1 rounded-full px-5 py-3 text-center font-medium text-white hover:opacity-90">{site.wa_text}</a>
                                )}
                                <button onClick={() => setBuka(null)} className="rounded-full border border-black/20 px-5 py-3 hover:bg-black/5">Tutup</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
