import { Link } from '@inertiajs/react';

export default function GuestLayout({ children }) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F2F3EF] px-4 py-10">
            <Link href="/" className="rk-display mb-6 text-2xl font-semibold text-[#123B33]">Sepatu Rohana</Link>
            <div className="rk-panel w-full max-w-md p-6">{children}</div>
        </div>
    );
}
