<?php

namespace App\Providers;

use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Vercel hanya mengizinkan menulis di folder sementara
        config(['dompdf.options.font_dir' => sys_get_temp_dir(), 'dompdf.options.font_cache' => sys_get_temp_dir(), 'dompdf.options.temp_dir' => sys_get_temp_dir()]);
        Password::defaults(fn () => Password::min(10)->letters()->numbers());
        if (config('app.env') === 'production') {
            URL::forceScheme('https');
        }
    }
}