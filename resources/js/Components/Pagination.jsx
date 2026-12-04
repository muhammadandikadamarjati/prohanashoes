import { Link } from '@inertiajs/react';

const teks = (label) =>
    label
        .replace('&laquo; Previous', '‹ Sebelumnya')
        .replace('Next &raquo;', 'Berikutnya ›');

export default function Pagination({ links }) {
    if (!links || links.length <= 3) return null;

    return (
        <div className="flex flex-wrap gap-1">
            {links.map((l, i) => (
                <Link
                    key={i}
                    href={l.url ?? '#'}
                    preserveScroll
                    preserveState
                    className={`rounded border px-3 py-1 text-sm ${
                        l.active ? 'border-[#123B33] bg-[#123B33] text-white' : 'bg-white hover:bg-gray-50'
                    } ${!l.url ? 'pointer-events-none opacity-40' : ''}`}
                    dangerouslySetInnerHTML={{ __html: teks(l.label) }}
                />
            ))}
        </div>
    );
}
