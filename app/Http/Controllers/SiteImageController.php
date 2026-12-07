<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\DB;

class SiteImageController extends Controller
{
    public function show(string $name)
    {
        $b64 = DB::table('site_images')->where('name', $name)->value('data');
        abort_unless($b64, 404);

        return response(base64_decode($b64), 200, [
            'Content-Type'           => 'image/jpeg',
            'Cache-Control'          => 'public, max-age=31536000, immutable',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
