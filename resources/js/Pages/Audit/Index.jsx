import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/Pagination';
import { Head } from '@inertiajs/react';

const waktu = (d) =>
    new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

const aksi = {
    created: ['Tambah', 'bg-[#E3F0EA] text-[#17735A]'],
    updated: ['Ubah', 'bg-amber-100 text-amber-700'],
    deleted: ['Hapus', 'bg-[#F6E4E2] text-[#B3261E]'],
};

function Detail({ log }) {
    if (log.action === 'updated') {
        return Object.keys(log.new_values ?? {}).map((k) => (
            <div key={k}>
                <span className="text-gray-400">{k}:</span> {String(log.old_values?.[k] ?? '-')} → {String(log.new_values[k])}
            </div>
        ));
    }
    const v = log.action === 'created' ? log.new_values : log.old_values;
    return Object.entries(v ?? {})
        .filter(([k]) => k !== 'id')
        .map(([k, val]) => (
            <div key={k}>
                <span className="text-gray-400">{k}:</span> {String(val ?? '-')}
            </div>
        ));
}

export default function Index({ logs }) {
    return (
        <AuthenticatedLayout header={<h2 className="text-xl font-semibold text-gray-800">Riwayat Aktivitas</h2>}>
            <Head title="Riwayat" />

            <div className="mx-auto max-w-7xl space-y-4 p-6">
                <div className="overflow-x-auto rounded-[10px] bg-white border border-[#DFE2DA]">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F7F8F5] text-left text-gray-600">
                            <tr>
                                <th className="p-3">Waktu</th>
                                <th className="p-3">User</th>
                                <th className="p-3">Aksi</th>
                                <th className="p-3">Data</th>
                                <th className="p-3">Detail</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.data.map((l) => (
                                <tr key={l.id} className="border-t align-top">
                                    <td className="p-3 whitespace-nowrap">{waktu(l.created_at)}</td>
                                    <td className="p-3">{l.user?.name ?? 'Sistem'}</td>
                                    <td className="p-3">
                                        <span className={`rounded-full px-2 py-0.5 text-xs ${aksi[l.action][1]}`}>
                                            {aksi[l.action][0]}
                                        </span>
                                    </td>
                                    <td className="p-3">
                                        {l.auditable_type.split('\\').pop()} #{l.auditable_id}
                                    </td>
                                    <td className="p-3 text-xs text-gray-600"><Detail log={l} /></td>
                                </tr>
                            ))}
                            {logs.data.length === 0 && (
                                <tr><td colSpan="5" className="p-8 text-center text-gray-400">Belum ada aktivitas.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <Pagination links={logs.links} />
            </div>
        </AuthenticatedLayout>
    );
}
