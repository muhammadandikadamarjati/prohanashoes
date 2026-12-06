<?php

namespace App\Http\Controllers;

use App\Models\CompanyProfile;
use App\Models\Product;
use Inertia\Inertia;

class HomeController extends Controller
{
    public function home()
    {
        return Inertia::render('Public/Home', [
            'profile'  => CompanyProfile::current(),
            'products' => Product::where('is_active', true)->orderBy('id')->take(6)->get(['id', 'name', 'description', 'image_url', 'price']),
        ]);
    }

    public function products()
    {
        return Inertia::render('Public/Products', [
            'profile'  => CompanyProfile::current(),
            'products' => Product::where('is_active', true)->orderBy('id')->get(['id', 'name', 'description', 'image_url', 'price']),
        ]);
    }
}
