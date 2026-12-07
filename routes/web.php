<?php

use App\Http\Controllers\SiteImageController;

use App\Http\Controllers\SiteSettingController;

use App\Http\Controllers\TransactionImportController;

use App\Http\Controllers\PdfController;

use App\Http\Controllers\ProductImageController;

use App\Http\Controllers\AssetController;

use App\Http\Controllers\ProductionController;

use App\Http\Controllers\ItemController;

use App\Http\Controllers\PaymentController;

use App\Http\Controllers\InvoiceController;

use App\Http\Controllers\ContactController;

use App\Http\Controllers\JournalController;

use App\Http\Controllers\CashBankController;

use App\Http\Controllers\AccountingController;

use App\Http\Controllers\AccountController;

use App\Http\Controllers\ProductController;

use App\Http\Controllers\CompanyProfileController;

use App\Http\Controllers\HomeController;

use App\Http\Controllers\AuditLogController;


use App\Http\Controllers\DashboardController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\CategoryController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ReportController;
use Inertia\Inertia;

Route::get('/', [HomeController::class, 'home'])->name('home');
Route::get('/produk', [HomeController::class, 'products'])->name('catalog');



Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::resource('transactions', TransactionController::class)
        ->only(['index', 'store', 'update', 'destroy']);
});
Route::get('/laporan', [ReportController::class, 'index'])->name('reports.index');
Route::get('/laporan/excel', [ReportController::class, 'excel'])->name('reports.excel');
Route::get('/laporan/pdf', [ReportController::class, 'pdf'])->name('reports.pdf');
Route::resource('categories', CategoryController::class)
    ->only(['index', 'store', 'update', 'destroy']);

    // semua user login (admin + viewer): hanya melihat
Route::resource('transactions', TransactionController::class)->only(['index']);
Route::resource('categories', CategoryController::class)->only(['index']);

// hanya admin: mengubah data + melihat riwayat
Route::middleware('admin')->group(function () {
    Route::resource('transactions', TransactionController::class)->only(['store', 'update', 'destroy']);
    Route::resource('categories', CategoryController::class)->only(['store', 'update', 'destroy']);
    Route::get('/riwayat', [AuditLogController::class, 'index'])->name('audit.index');
});
require __DIR__.'/auth.php';

Route::middleware(['auth', 'verified', 'admin'])->prefix('panel')->group(function () {
    Route::get('/profil', [CompanyProfileController::class, 'edit'])->name('company.edit');
    Route::put('/profil', [CompanyProfileController::class, 'update'])->name('company.update');
    Route::resource('produk', ProductController::class)
        ->only(['index', 'store', 'update', 'destroy'])
        ->parameters(['produk' => 'product'])
        ->names('products');
});

Route::middleware(['auth', 'verified'])->prefix('akuntansi')->group(function () {
    Route::get('/akun', [AccountController::class, 'index'])->name('accounts.index');
    Route::get('/jurnal', [AccountingController::class, 'journals'])->name('journals.index');
    Route::get('/buku-besar', [AccountingController::class, 'ledger'])->name('ledger.index');
    Route::get('/laporan-keuangan', [AccountingController::class, 'statements'])->name('statements.index');

    Route::middleware('admin')->group(function () {
        Route::post('/akun', [AccountController::class, 'store'])->name('accounts.store');
        Route::put('/akun/{account}', [AccountController::class, 'update'])->name('accounts.update');
        Route::delete('/akun/{account}', [AccountController::class, 'destroy'])->name('accounts.destroy');
    });
});

Route::middleware(['auth', 'verified'])->prefix('akuntansi')->group(function () {
    Route::get('/kas-bank', [CashBankController::class, 'index'])->name('cashbank.index');

    Route::middleware('admin')->group(function () {
        Route::post('/kas-bank/transfer', [CashBankController::class, 'transfer'])->name('cashbank.transfer');
        Route::post('/kas-bank/modal', [CashBankController::class, 'capital'])->name('cashbank.capital');
        Route::post('/jurnal', [JournalController::class, 'store'])->name('journals.store');
        Route::delete('/jurnal/{journal}', [JournalController::class, 'destroy'])->name('journals.destroy');
    });
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/kontak', [ContactController::class, 'index'])->name('contacts.index');

    foreach (['sales' => 'penjualan', 'purchases' => 'pembelian'] as $kind => $slug) {
        Route::get("/$slug", [InvoiceController::class, 'index'])->defaults('kind', $kind)->name("$kind.index");
        Route::get("/$slug/{invoice}", [InvoiceController::class, 'show'])->whereNumber('invoice')->defaults('kind', $kind)->name("$kind.show");
    }

    Route::middleware('admin')->group(function () {
        Route::post('/kontak', [ContactController::class, 'store'])->name('contacts.store');
        Route::put('/kontak/{contact}', [ContactController::class, 'update'])->name('contacts.update');
        Route::delete('/kontak/{contact}', [ContactController::class, 'destroy'])->name('contacts.destroy');

        foreach (['sales' => 'penjualan', 'purchases' => 'pembelian'] as $kind => $slug) {
            Route::get("/$slug/baru", [InvoiceController::class, 'create'])->defaults('kind', $kind)->name("$kind.create");
            Route::post("/$slug", [InvoiceController::class, 'store'])->defaults('kind', $kind)->name("$kind.store");
            Route::delete("/$slug/{invoice}", [InvoiceController::class, 'destroy'])->whereNumber('invoice')->defaults('kind', $kind)->name("$kind.destroy");
        }

        Route::post('/faktur/{invoice}/bayar', [InvoiceController::class, 'pay'])->name('invoices.pay');
        Route::delete('/pembayaran/{payment}', [PaymentController::class, 'destroy'])->name('payments.destroy');
    });
});

Route::middleware(['auth', 'verified'])->prefix('persediaan')->group(function () {
    Route::get('/barang', [ItemController::class, 'index'])->name('items.index');
    Route::get('/produksi', [ProductionController::class, 'index'])->name('production.index');

    Route::middleware('admin')->group(function () {
        Route::post('/barang', [ItemController::class, 'store'])->name('items.store');
        Route::put('/barang/{item}', [ItemController::class, 'update'])->name('items.update');
        Route::delete('/barang/{item}', [ItemController::class, 'destroy'])->name('items.destroy');
        Route::post('/penyesuaian', [ItemController::class, 'adjust'])->name('items.adjust');
        Route::delete('/penyesuaian/{journal}', [ItemController::class, 'destroyAdjustment'])->name('items.adjust.destroy');
        Route::post('/produksi', [ProductionController::class, 'store'])->name('production.store');
        Route::delete('/produksi/{production}', [ProductionController::class, 'destroy'])->name('production.destroy');
    });
});

Route::middleware(['auth', 'verified'])->prefix('aset')->group(function () {
    Route::get('/', [AssetController::class, 'index'])->name('assets.index');

    Route::middleware('admin')->group(function () {
        Route::post('/', [AssetController::class, 'store'])->name('assets.store');
        Route::post('/penyusutan', [AssetController::class, 'depreciate'])->name('assets.depreciate');
        Route::delete('/penyusutan/{month}', [AssetController::class, 'undo'])->where('month', '\d{4}-\d{2}')->name('assets.depreciation.undo');
        Route::put('/{asset}', [AssetController::class, 'update'])->name('assets.update');
        Route::delete('/{asset}', [AssetController::class, 'destroy'])->name('assets.destroy');
        Route::post('/{asset}/lepas', [AssetController::class, 'dispose'])->name('assets.dispose');
    });
});



Route::get('/admin', [DashboardController::class, 'index'])
    ->middleware(['auth', 'verified'])
    ->name('dashboard');
Route::redirect('/dashboard', '/admin');

Route::get('/foto/{id}/{size?}', [ProductImageController::class, 'show'])->whereNumber('id')->where('size', 'kecil')->name('product.image');

Route::middleware(['auth', 'verified'])->prefix('pdf')->group(function () {
    Route::get('/jurnal', [PdfController::class, 'journals'])->name('pdf.journals');
    Route::get('/buku-besar', [PdfController::class, 'ledger'])->name('pdf.ledger');
    Route::get('/laporan-keuangan', [PdfController::class, 'statements'])->name('pdf.statements');
    Route::get('/bukti/{transaction}', [PdfController::class, 'voucher'])->name('pdf.voucher');
    Route::get('/faktur/{invoice}', [PdfController::class, 'invoice'])->name('pdf.invoice');
});

Route::middleware(['auth', 'verified', 'admin'])->prefix('transactions/impor')->group(function () {
    Route::get('/', [TransactionImportController::class, 'index'])->name('transactions.import');
    Route::get('/template', [TransactionImportController::class, 'template'])->name('transactions.import.template');
    Route::post('/', [TransactionImportController::class, 'run'])->name('transactions.import.run');
});

Route::get('/gambar/{name}', [SiteImageController::class, 'show'])->where('name', 'hero')->name('site.image');

Route::middleware(['auth', 'verified', 'admin'])->prefix('panel')->group(function () {
    Route::get('/tampilan', [SiteSettingController::class, 'edit'])->name('site.edit');
    Route::put('/tampilan', [SiteSettingController::class, 'update'])->name('site.update');
});
