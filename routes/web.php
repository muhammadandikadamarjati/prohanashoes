<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AccountingController;
use App\Http\Controllers\AssetController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\CashBankController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CompanyProfileController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\ItemController;
use App\Http\Controllers\JournalController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PdfController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProductImageController;
use App\Http\Controllers\ProductionController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SiteImageController;
use App\Http\Controllers\SiteSettingController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\TransactionImportController;
use Illuminate\Support\Facades\Route;

/* ---------- Website publik ---------- */
Route::get('/', [HomeController::class, 'home'])->name('home');
Route::get('/produk', [HomeController::class, 'products'])->name('catalog');
Route::get('/foto/{id}/{size?}', [ProductImageController::class, 'show'])->whereNumber('id')->where('size', 'kecil')->name('product.image');
Route::get('/gambar/{name}', [SiteImageController::class, 'show'])->where('name', 'hero')->name('site.image');

/* ---------- Panel admin: semuanya di bawah /admin ---------- */
Route::prefix('admin')->middleware(['auth', 'verified'])->group(function () {

    Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

    // akun sendiri (ganti nama, email, password)
    Route::get('/akun', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/akun', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/akun', [ProfileController::class, 'destroy'])->name('profile.destroy');

    /* --- boleh dilihat admin dan viewer --- */
    Route::resource('transaksi', TransactionController::class)->only(['index'])->parameters(['transaksi' => 'transaction'])->names('transactions');
    Route::resource('kategori', CategoryController::class)->only(['index'])->parameters(['kategori' => 'category'])->names('categories');

    Route::get('/laporan-kas', [ReportController::class, 'index'])->name('reports.index');
    Route::get('/laporan-kas/excel', [ReportController::class, 'excel'])->name('reports.excel');
    Route::get('/laporan-kas/pdf', [ReportController::class, 'pdf'])->name('reports.pdf');

    Route::prefix('akuntansi')->group(function () {
        Route::get('/akun', [AccountController::class, 'index'])->name('accounts.index');
        Route::get('/jurnal', [AccountingController::class, 'journals'])->name('journals.index');
        Route::get('/buku-besar', [AccountingController::class, 'ledger'])->name('ledger.index');
        Route::get('/laporan-keuangan', [AccountingController::class, 'statements'])->name('statements.index');
        Route::get('/kas-bank', [CashBankController::class, 'index'])->name('cashbank.index');
    });

    Route::get('/kontak', [ContactController::class, 'index'])->name('contacts.index');

    foreach (['sales' => 'penjualan', 'purchases' => 'pembelian'] as $kind => $slug) {
        Route::get("/$slug", [InvoiceController::class, 'index'])->defaults('kind', $kind)->name("$kind.index");
        Route::get("/$slug/{invoice}", [InvoiceController::class, 'show'])->whereNumber('invoice')->defaults('kind', $kind)->name("$kind.show");
    }

    Route::prefix('persediaan')->group(function () {
        Route::get('/barang', [ItemController::class, 'index'])->name('items.index');
        Route::get('/produksi', [ProductionController::class, 'index'])->name('production.index');
    });

    Route::get('/aset', [AssetController::class, 'index'])->name('assets.index');

    Route::prefix('pdf')->group(function () {
        Route::get('/jurnal', [PdfController::class, 'journals'])->name('pdf.journals');
        Route::get('/buku-besar', [PdfController::class, 'ledger'])->name('pdf.ledger');
        Route::get('/laporan-keuangan', [PdfController::class, 'statements'])->name('pdf.statements');
        Route::get('/bukti/{transaction}', [PdfController::class, 'voucher'])->name('pdf.voucher');
        Route::get('/faktur/{invoice}', [PdfController::class, 'invoice'])->name('pdf.invoice');
    });

    /* --- hanya admin --- */
    Route::middleware('admin')->group(function () {
        Route::resource('transaksi', TransactionController::class)->only(['store', 'update', 'destroy'])->parameters(['transaksi' => 'transaction'])->names('transactions');
        Route::get('/transaksi/impor', [TransactionImportController::class, 'index'])->name('transactions.import');
        Route::get('/transaksi/impor/template', [TransactionImportController::class, 'template'])->name('transactions.import.template');
        Route::post('/transaksi/impor', [TransactionImportController::class, 'run'])->name('transactions.import.run');

        Route::resource('kategori', CategoryController::class)->only(['store', 'update', 'destroy'])->parameters(['kategori' => 'category'])->names('categories');

        Route::get('/riwayat', [AuditLogController::class, 'index'])->name('audit.index');

        Route::post('/akuntansi/akun', [AccountController::class, 'store'])->name('accounts.store');
        Route::put('/akuntansi/akun/{account}', [AccountController::class, 'update'])->name('accounts.update');
        Route::delete('/akuntansi/akun/{account}', [AccountController::class, 'destroy'])->name('accounts.destroy');
        Route::post('/akuntansi/kas-bank/transfer', [CashBankController::class, 'transfer'])->name('cashbank.transfer');
        Route::post('/akuntansi/kas-bank/modal', [CashBankController::class, 'capital'])->name('cashbank.capital');
        Route::post('/akuntansi/jurnal', [JournalController::class, 'store'])->name('journals.store');
        Route::delete('/akuntansi/jurnal/{journal}', [JournalController::class, 'destroy'])->name('journals.destroy');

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

        Route::post('/persediaan/barang', [ItemController::class, 'store'])->name('items.store');
        Route::put('/persediaan/barang/{item}', [ItemController::class, 'update'])->name('items.update');
        Route::delete('/persediaan/barang/{item}', [ItemController::class, 'destroy'])->name('items.destroy');
        Route::post('/persediaan/penyesuaian', [ItemController::class, 'adjust'])->name('items.adjust');
        Route::delete('/persediaan/penyesuaian/{journal}', [ItemController::class, 'destroyAdjustment'])->name('items.adjust.destroy');
        Route::post('/persediaan/produksi', [ProductionController::class, 'store'])->name('production.store');
        Route::delete('/persediaan/produksi/{production}', [ProductionController::class, 'destroy'])->name('production.destroy');

        Route::post('/aset', [AssetController::class, 'store'])->name('assets.store');
        Route::post('/aset/penyusutan', [AssetController::class, 'depreciate'])->name('assets.depreciate');
        Route::delete('/aset/penyusutan/{month}', [AssetController::class, 'undo'])->where('month', '\d{4}-\d{2}')->name('assets.depreciation.undo');
        Route::put('/aset/{asset}', [AssetController::class, 'update'])->name('assets.update');
        Route::delete('/aset/{asset}', [AssetController::class, 'destroy'])->name('assets.destroy');
        Route::post('/aset/{asset}/lepas', [AssetController::class, 'dispose'])->name('assets.dispose');

        Route::get('/profil-perusahaan', [CompanyProfileController::class, 'edit'])->name('company.edit');
        Route::put('/profil-perusahaan', [CompanyProfileController::class, 'update'])->name('company.update');
        Route::resource('produk', ProductController::class)->only(['index', 'store', 'update', 'destroy'])->parameters(['produk' => 'product'])->names('products');
        Route::get('/tampilan', [SiteSettingController::class, 'edit'])->name('site.edit');
        Route::put('/tampilan', [SiteSettingController::class, 'update'])->name('site.update');
    });
});

/* ---------- Alamat lama diarahkan ke alamat baru (bookmark tetap jalan) ---------- */
foreach ([
    'dashboard' => 'admin', 'transactions' => 'admin/transaksi', 'categories' => 'admin/kategori',
    'laporan' => 'admin/laporan-kas', 'riwayat' => 'admin/riwayat', 'profile' => 'admin/akun',
    'akuntansi/akun' => 'admin/akuntansi/akun', 'akuntansi/jurnal' => 'admin/akuntansi/jurnal',
    'akuntansi/buku-besar' => 'admin/akuntansi/buku-besar', 'akuntansi/laporan-keuangan' => 'admin/akuntansi/laporan-keuangan',
    'akuntansi/kas-bank' => 'admin/akuntansi/kas-bank', 'kontak' => 'admin/kontak', 'penjualan' => 'admin/penjualan',
    'pembelian' => 'admin/pembelian', 'persediaan/barang' => 'admin/persediaan/barang',
    'persediaan/produksi' => 'admin/persediaan/produksi', 'aset' => 'admin/aset',
    'panel/profil' => 'admin/profil-perusahaan', 'panel/produk' => 'admin/produk', 'panel/tampilan' => 'admin/tampilan',
] as $lama => $baru) {
    Route::redirect("/$lama", "/$baru");
}

require __DIR__ . '/auth.php';
