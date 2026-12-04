import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';

const fields = [
    ['name', 'Nama perusahaan'],
    ['tagline', 'Slogan (judul besar di beranda)'],
    ['about', 'Tentang perusahaan', 'area'],
    ['address', 'Alamat'],
    ['phone', 'Telepon'],
    ['whatsapp', 'WhatsApp (contoh: 081234567890)'],
    ['email', 'Email'],
    ['hours', 'Jam buka (contoh: Senin-Sabtu, 09.00-17.00)'],
];

export default function Edit({ profile }) {
    const { data, setData, put, processing, errors, recentlySuccessful } = useForm(
        Object.fromEntries(fields.map(([k]) => [k, profile[k] ?? ''])),
    );

    const submit = (e) => {
        e.preventDefault();
        put(route('company.update'), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header={<h2>Profil Perusahaan</h2>}>
            <Head title="Profil Perusahaan" />
            <form onSubmit={submit} className="mx-auto max-w-3xl space-y-4 p-6">
                <div className="rk-panel space-y-4 p-6">
                    {fields.map(([k, label, tipe]) => (
                        <div key={k}>
                            <label className="text-sm text-gray-600">{label}</label>
                            {tipe === 'area' ? (
                                <textarea rows="5" className="w-full rounded-md border-gray-300 text-sm"
                                    value={data[k]} onChange={(e) => setData(k, e.target.value)} />
                            ) : (
                                <input className="w-full rounded-md border-gray-300 text-sm"
                                    value={data[k]} onChange={(e) => setData(k, e.target.value)} />
                            )}
                            {errors[k] && <p className="mt-1 text-sm text-red-600">{errors[k]}</p>}
                        </div>
                    ))}
                </div>
                <div className="flex items-center gap-4">
                    <button disabled={processing} className="rounded-md bg-[#123B33] px-5 py-2 text-sm text-white disabled:opacity-50">
                        Simpan perubahan
                    </button>
                    {recentlySuccessful && <span className="text-sm text-[#17735A]">Tersimpan.</span>}
                    <a href="/" target="_blank" className="ml-auto text-sm text-[#123B33] underline">Lihat website</a>
                </div>
            </form>
        </AuthenticatedLayout>
    );
}
