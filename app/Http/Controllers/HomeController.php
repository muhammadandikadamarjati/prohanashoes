<?php

namespace App\Http\Controllers;

use App\Models\CompanyProfile;
use App\Models\Product;
use App\Models\SiteSetting;
use Inertia\Inertia;

class HomeController extends Controller
{
    private const KOLOM = ['id', 'name', 'description', 'category', 'image_url', 'price', 'is_featured'];

    private function aktif()
    {
        return Product::where('is_active', true);
    }

    public function home()
    {
        $site = SiteSetting::values();

        return Inertia::render('Public/Home', [
            'profile'  => CompanyProfile::current(),
            'site'     => $site,
            'products' => $site['show_products']
                ? $this->aktif()->orderByDesc('is_featured')->orderBy('id')->take($site['home_products'])->get(self::KOLOM)
                : [],
            'kategori' => $this->aktif()->whereNotNull('category')->where('category', '!=', '')->distinct()->orderBy('category')->pluck('category'),
        ]);
    }

    public function products()
    {
        return Inertia::render('Public/Products', [
            'profile'  => CompanyProfile::current(),
            'site'     => SiteSetting::values(),
            'products' => $this->aktif()->orderByDesc('is_featured')->orderBy('id')->get(self::KOLOM),
        ]);
    }
}
