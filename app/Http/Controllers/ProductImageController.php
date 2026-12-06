<?php

namespace App\Http\Controllers;

use App\Models\ProductImage;

class ProductImageController extends Controller
{
    public function show(int $id, ?string $size = null)
    {
        $b64 = ProductImage::where('product_id', $id)->value($size === 'kecil' ? 'thumb' : 'data');
        abort_unless($b64, 404);

        return response(base64_decode($b64), 200, [
            'Content-Type'           => 'image/jpeg',
            'Cache-Control'          => 'public, max-age=31536000, immutable',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
