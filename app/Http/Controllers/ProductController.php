<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class ProductController extends Controller
{
    private const IMG = ['image_data', 'thumb_data', 'remove_image'];

    private function rules(): array
    {
        return [
            'name'         => ['required', 'string', 'max:120'],
            'description'  => ['nullable', 'string', 'max:255'],
            'price'        => ['required', 'numeric', 'min:0', 'max:999999999'],
            'is_active'    => ['boolean'],
            'category'     => ['nullable', 'string', 'max:60'],
            'is_featured'  => ['boolean'],
            'image_data'   => ['nullable', 'string', 'max:1500000'],
            'thumb_data'   => ['nullable', 'string', 'max:300000'],
            'remove_image' => ['boolean'],
        ];
    }

    private function messages(): array
    {
        return [
            'image_data.max' => 'Foto terlalu besar. Coba foto lain.',
            'thumb_data.max' => 'Foto terlalu besar. Coba foto lain.',
        ];
    }

    /** Terima data URL JPEG, pastikan benar-benar gambar. Mengembalikan base64 atau null. */
    private function decode(?string $dataUrl): ?string
    {
        if (! $dataUrl || ! str_contains($dataUrl, ',')) {
            return null;
        }

        [$head, $b64] = explode(',', $dataUrl, 2);
        if ($head !== 'data:image/jpeg;base64') {
            return null;
        }

        $bin = base64_decode($b64, true);
        if ($bin === false) {
            return null;
        }

        $info = @getimagesizefromstring($bin);

        return ($info && ($info['mime'] ?? '') === 'image/jpeg') ? $b64 : null;
    }

    private function saveImage(Product $p, Request $r): void
    {
        if ($r->boolean('remove_image')) {
            ProductImage::where('product_id', $p->id)->delete();
            $p->forceFill(['image_url' => null])->save();

            return;
        }

        if (! $r->filled('image_data')) {
            return;
        }

        $besar = $this->decode($r->input('image_data'));
        $kecil = $this->decode($r->input('thumb_data')) ?? $besar;

        if (! $besar) {
            throw ValidationException::withMessages(['image_data' => 'Foto tidak valid. Coba foto lain.']);
        }

        ProductImage::updateOrCreate(['product_id' => $p->id], ['data' => $besar, 'thumb' => $kecil]);
        $p->forceFill(['image_url' => '/foto/' . $p->id . '?v=' . time()])->save();
    }

    public function index()
    {
        return Inertia::render('Products/Index', ['products' => Product::orderBy('id')->get()]);
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules(), $this->messages());

        DB::transaction(function () use ($request, $data) {
            $p = Product::create(Arr::except($data, self::IMG));
            $this->saveImage($p, $request);
        });

        return back()->with('success', 'Produk ditambahkan.');
    }

    public function update(Request $request, Product $product)
    {
        $data = $request->validate($this->rules(), $this->messages());

        DB::transaction(function () use ($request, $data, $product) {
            $product->update(Arr::except($data, self::IMG));
            $this->saveImage($product, $request);
        });

        return back()->with('success', 'Produk diperbarui.');
    }

    public function destroy(Product $product)
    {
        $product->delete();

        return back()->with('success', 'Produk dihapus.');
    }
}
