<?php

namespace App\Http\Controllers;

use App\Http\Requests\CategoryRequest;
use App\Models\Account;
use App\Models\Category;
use App\Models\Transaction;
use Inertia\Inertia;

class CategoryController extends Controller
{
    public function index()
    {
        return Inertia::render('Categories/Index', [
            'categories' => Category::with('account:id,code,name')->withCount('transactions')
                ->orderBy('type')->orderBy('name')->get(),
            'accounts' => Account::where('is_active', true)->whereIn('type', ['revenue', 'cogs', 'expense'])
                ->orderBy('code')->get(['id', 'code', 'name', 'type']),
        ]);
    }

    public function store(CategoryRequest $request)
    {
        Category::create($request->validated());

        return back()->with('success', 'Kategori ditambahkan.');
    }

    public function update(CategoryRequest $request, Category $category)
    {
        $dipakai = Transaction::withTrashed()->where('category_id', $category->id)->exists();

        if ($dipakai && $request->type !== $category->type) {
            return back()->withErrors([
                'type' => 'Tipe tidak bisa diubah karena kategori sudah dipakai transaksi.',
            ]);
        }

        $category->update($request->validated());

        return back()->with('success', 'Kategori diperbarui.');
    }

    public function destroy(Category $category)
    {
        if (Transaction::withTrashed()->where('category_id', $category->id)->exists()) {
            return back()->withErrors([
                'delete' => "Kategori \"{$category->name}\" sudah dipakai transaksi dan tidak bisa dihapus.",
            ]);
        }

        $category->delete();

        return back()->with('success', 'Kategori dihapus.');
    }
}
