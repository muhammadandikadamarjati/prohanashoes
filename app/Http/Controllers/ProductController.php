<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProductController extends Controller
{
    private function rules(): array
    {
        return [
            'name'        => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:255'],
            'price'       => ['required', 'numeric', 'min:0', 'max:999999999'],
            'is_active'   => ['boolean'],
        ];
    }

    public function index()
    {
        return Inertia::render('Products/Index', ['products' => Product::orderBy('id')->get()]);
    }

    public function store(Request $request)
    {
        Product::create($request->validate($this->rules()));

        return back()->with('success', 'Produk ditambahkan.');
    }

    public function update(Request $request, Product $product)
    {
        $product->update($request->validate($this->rules()));

        return back()->with('success', 'Produk diperbarui.');
    }

    public function destroy(Product $product)
    {
        $product->delete();

        return back()->with('success', 'Produk dihapus.');
    }
}
