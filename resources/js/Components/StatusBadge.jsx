export default function StatusBadge({ status, overdue }) {
    const [teks, cls] =
        status === 'paid' ? ['Lunas', 'bg-[#E3F0EA] text-[#17735A]']
        : overdue ? ['Jatuh tempo', 'bg-[#F6E4E2] text-[#B3261E]']
        : status === 'partial' ? ['Sebagian', 'bg-[#F4E9CF] text-[#8A6D2B]']
        : ['Belum dibayar', 'bg-gray-100 text-gray-600'];

    return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${cls}`}>{teks}</span>;
}
