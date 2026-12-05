import { Head, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function Login({ status }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });
    const [lihat, setLihat] = useState(false);

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    const input = 'mt-1 w-full rounded-md border-[#CFD3CA] bg-white px-3 py-2.5 text-sm';

    return (
        <>
            <Head title="Masuk" />
            <div className="grid min-h-screen bg-[#F2F3EF] lg:grid-cols-[1.1fr_1fr]">
                <aside className="hidden flex-col justify-between bg-[#123B33] p-12 text-[#C9D8D3] lg:flex">
                    <div>
                        <p className="rk-display text-2xl font-semibold text-white">Sepatu Rohana</p>
                        <span className="mt-3 block h-[3px] w-10 rounded-full bg-[#C79A3B]" />
                    </div>
                    <div>
                        <h1 className="rk-display max-w-md text-4xl font-semibold leading-tight text-white">
                            Pembukuan, stok, dan laporan keuangan dalam satu tempat.
                        </h1>
                        <p className="mt-4 max-w-sm text-sm text-[#8FAAA2]">
                            Panel ini khusus untuk admin dan staf yang berwenang.
                        </p>
                    </div>
                    <a href="/" className="text-sm hover:text-white">← Kembali ke website</a>
                </aside>

                <main className="flex items-center justify-center px-6 py-12">
                    <form onSubmit={submit} className="w-full max-w-sm">
                        <p className="rk-display mb-8 text-xl font-semibold text-[#123B33] lg:hidden">Sepatu Rohana</p>

                        <h2 className="rk-display text-3xl font-semibold">Masuk</h2>
                        <p className="mb-8 mt-1 text-sm text-[#6B7570]">Gunakan akun admin atau staf Anda.</p>

                        {status && <div className="mb-4 rounded-md bg-[#E3F0EA] p-3 text-sm text-[#17735A]">{status}</div>}

                        <label htmlFor="email" className="text-sm text-[#3C4743]">Email</label>
                        <input id="email" type="email" className={input} value={data.email} autoFocus autoComplete="username"
                            onChange={(e) => setData('email', e.target.value)} />
                        {errors.email && <p className="mt-1 text-sm text-[#B3261E]">{errors.email}</p>}

                        <label htmlFor="password" className="mt-5 block text-sm text-[#3C4743]">Kata sandi</label>
                        <div className="relative">
                            <input id="password" type={lihat ? 'text' : 'password'} className={`${input} pr-24`} value={data.password}
                                autoComplete="current-password" onChange={(e) => setData('password', e.target.value)} />
                            <button type="button" onClick={() => setLihat(!lihat)}
                                className="absolute inset-y-0 right-3 text-sm text-[#6B7570] hover:text-[#123B33]">
                                {lihat ? 'Sembunyikan' : 'Lihat'}
                            </button>
                        </div>
                        {errors.password && <p className="mt-1 text-sm text-[#B3261E]">{errors.password}</p>}

                        <label className="mt-5 flex items-center gap-2 text-sm text-[#3C4743]">
                            <input type="checkbox" checked={data.remember} onChange={(e) => setData('remember', e.target.checked)} />
                            Ingat saya di perangkat ini
                        </label>

                        <button disabled={processing}
                            className="mt-8 w-full rounded-md bg-[#123B33] py-2.5 text-sm font-medium text-white hover:bg-[#0D2D27] disabled:opacity-60">
                            {processing ? 'Memproses...' : 'Masuk'}
                        </button>
                    </form>
                </main>
            </div>
        </>
    );
}
