<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\AuditLog;
use App\Models\Category;
use App\Models\Transaction;
use App\Support\SimpleXlsx;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class TransactionImportController extends Controller
{
    const MAKS = 200;

    public function index()
    {
        return Inertia::render('Transactions/Import', [
            'maks' => self::MAKS,
            'siap' => Category::exists() && Account::where('is_cash', true)->where('is_active', true)->exists(),
        ]);
    }

    public function template()
    {
        $in  = Category::where('type', 'in')->orderBy('name')->pluck('name')->all();
        $out = Category::where('type', 'out')->orderBy('name')->pluck('name')->all();
        $rek = Account::where('is_cash', true)->where('is_active', true)->orderBy('code')->pluck('name')->all();

        $daftar = [['Kategori pemasukan', 'Kategori pengeluaran', 'Rekening']];
        for ($i = 0; $i < max(count($in), count($out), count($rek)); $i++) {
            $daftar[] = [$in[$i] ?? '', $out[$i] ?? '', $rek[$i] ?? ''];
        }

        $path = SimpleXlsx::make([
            ['name' => 'Transaksi', 'widths' => [14, 26, 20, 16, 40], 'rows' => [
                ['Tanggal', 'Kategori', 'Rekening', 'Nominal', 'Keterangan'],
                [now()->format('d/m/Y'), $in[0] ?? '', $rek[0] ?? '', 1500000, 'CONTOH - hapus baris ini'],
                [now()->format('d/m/Y'), $out[0] ?? '', $rek[0] ?? '', 250000, 'CONTOH - hapus baris ini'],
            ]],
            ['name' => 'Daftar', 'widths' => [26, 26, 22], 'rows' => $daftar],
        ]);

        return response()->download($path, 'template-impor-transaksi.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend(true);
    }

    public function run(Request $request)
    {
        $data = $request->validate([
            'rows'   => ['required', 'array', 'min:1', 'max:' . self::MAKS],
            'rows.*' => ['array'],
            'commit' => ['boolean'],
        ], [
            'rows.required' => 'File tidak berisi data.',
            'rows.max'      => 'Maksimal ' . self::MAKS . ' baris per file. Pecah file menjadi beberapa bagian.',
        ]);

        $kat = Category::get(['id', 'name', 'type', 'account_id'])->groupBy(fn ($c) => mb_strtolower(trim($c->name)));
        $rek = Account::where('is_cash', true)->where('is_active', true)->get(['id', 'code', 'name'])->keyBy(fn ($a) => mb_strtolower(trim($a->name)));
        $default = $rek->first(fn ($a) => $a->code === '1101') ?? $rek->first();
        $lain = Account::whereIn('code', ['4199', '6199'])->pluck('id', 'code');

        $hasil = [];
        $ok = [];
        foreach ($data['rows'] as $i => $raw) {
            $err = [];
            $no  = (int) ($raw['no'] ?? $i + 2);

            $tgl = $this->tanggal($raw['tanggal'] ?? null);
            if (! $tgl) {
                $err[] = 'Tanggal tidak valid (tulis 31/12/2026 atau 2026-12-31).';
            } elseif ($tgl->year < 2000 || $tgl->gt(now()->addYear()->endOfYear())) {
                $err[] = 'Tanggal di luar rentang wajar.';
            }

            $namaKat = trim((string) ($raw['kategori'] ?? ''));
            $cat = null;
            if ($namaKat === '') {
                $err[] = 'Kategori kosong.';
            } else {
                $cocok = $kat->get(mb_strtolower($namaKat));
                if (! $cocok) {
                    $err[] = "Kategori \"{$namaKat}\" tidak ada (lihat sheet Daftar).";
                } elseif ($cocok->count() > 1) {
                    $err[] = 'Nama kategori ganda (ada di pemasukan dan pengeluaran). Ubah salah satu di menu Kategori.';
                } else {
                    $cat = $cocok->first();
                }
            }
            $lawanId = $cat ? ($cat->account_id ?? ($lain[$cat->type === 'in' ? '4199' : '6199'] ?? null)) : null;
            if ($cat && ! $lawanId) {
                $err[] = 'Kategori belum terhubung ke akun pembukuan.';
            }

            $namaRek = trim((string) ($raw['rekening'] ?? ''));
            $ac = $namaRek === '' ? $default : $rek->get(mb_strtolower($namaRek));
            if (! $ac) {
                $err[] = $namaRek === '' ? 'Belum ada akun kas atau bank yang aktif.' : "Rekening \"{$namaRek}\" tidak ditemukan (lihat sheet Daftar).";
            }

            $amt = $this->angka($raw['nominal'] ?? null);
            if ($amt === null || $amt <= 0 || $amt > 999999999999) {
                $err[] = 'Nominal harus angka lebih dari 0.';
            }

            $ket = trim((string) ($raw['keterangan'] ?? ''));
            if (mb_strlen($ket) > 255) {
                $err[] = 'Keterangan maksimal 255 huruf.';
            }

            $row = [
                'no' => $no, 'tanggal' => $tgl?->toDateString(), 'kategori' => $namaKat, 'rekening' => $ac?->name ?? $namaRek,
                'nominal' => $amt, 'keterangan' => $ket, 'tipe' => $cat?->type, 'errors' => $err,
            ];
            $hasil[] = $row;
            if (! $err) {
                $ok[] = $row + ['category_id' => $cat->id, 'cash_id' => $ac->id, 'lawan_id' => $lawanId, 'kat_nama' => $cat->name];
            }
        }

        $ringkas = [
            'rows' => $hasil, 'valid' => count($ok), 'invalid' => count($hasil) - count($ok),
            'masuk' => collect($ok)->where('tipe', 'in')->sum('nominal'), 'keluar' => collect($ok)->where('tipe', 'out')->sum('nominal'),
        ];

        if (! $request->boolean('commit')) {
            return response()->json($ringkas);
        }
        if ($ringkas['invalid'] > 0 || count($ok) === 0) {
            return response()->json(['message' => 'Masih ada baris yang salah. Perbaiki file Excel lalu unggah ulang.'], 422);
        }

        $this->simpan($ok, $request->user(), $ringkas);

        return response()->json($ringkas + ['imported' => count($ok)]);
    }

    /** Simpan massal: transaksi + jurnalnya (aturan jurnal sama dengan JournalService). */
    private function simpan(array $rows, $user, array $ringkas): void
    {
        DB::transaction(function () use ($rows, $user, $ringkas) {
            $now = now();
            $semua = [];
            foreach ($rows as $r) {
                $id = DB::table('transactions')->insertGetId([
                    'category_id' => $r['category_id'], 'cash_account_id' => $r['cash_id'], 'user_id' => $user->id,
                    'type' => $r['tipe'], 'amount' => $r['nominal'], 'transaction_date' => $r['tanggal'],
                    'description' => $r['keterangan'] !== '' ? $r['keterangan'] : null, 'created_at' => $now, 'updated_at' => $now,
                ]);
                $semua[] = $r + ['id' => $id];
            }

            $jurnal = [];
            foreach ($semua as $t) {
                $ket = $t['keterangan'] !== '' && $t['keterangan'] !== $t['kat_nama'] ? ' - ' . $t['keterangan'] : '';
                $jurnal[] = [
                    'date' => $t['tanggal'], 'number' => ($t['tipe'] === 'in' ? 'KM' : 'KK') . '-' . str_pad($t['id'], 6, '0', STR_PAD_LEFT),
                    'description' => trim($t['kat_nama'] . $ket), 'source_type' => 'transaction', 'source_id' => $t['id'],
                    'user_id' => $user->id, 'created_at' => $now, 'updated_at' => $now,
                ];
            }
            DB::table('journals')->insert($jurnal);

            $jid = DB::table('journals')->where('source_type', 'transaction')->whereIn('source_id', array_column($semua, 'id'))->pluck('id', 'source_id');
            $baris = [];
            foreach ($semua as $t) {
                $in = $t['tipe'] === 'in';
                $baris[] = ['journal_id' => $jid[$t['id']], 'account_id' => $in ? $t['cash_id'] : $t['lawan_id'], 'debit' => $t['nominal'], 'credit' => 0];
                $baris[] = ['journal_id' => $jid[$t['id']], 'account_id' => $in ? $t['lawan_id'] : $t['cash_id'], 'debit' => 0, 'credit' => $t['nominal']];
            }
            DB::table('journal_lines')->insert($baris);

            AuditLog::create([
                'user_id' => $user->id, 'action' => 'created', 'auditable_type' => Transaction::class, 'auditable_id' => $semua[0]['id'],
                'new_values' => ['impor_excel' => count($semua), 'total_masuk' => $ringkas['masuk'], 'total_keluar' => $ringkas['keluar']],
            ]);
        });
    }

    private function angka(mixed $v): ?float
    {
        if (is_int($v) || is_float($v)) {
            return (float) $v;
        }
        $s = trim(str_ireplace(['rp', ' '], '', (string) $v));
        if ($s === '') {
            return null;
        }
        if (preg_match('/^\d{1,3}(\.\d{3})+(,\d+)?$/', $s)) {
            $s = str_replace(',', '.', str_replace('.', '', $s));
        } elseif (preg_match('/^\d{1,3}(,\d{3})+(\.\d+)?$/', $s)) {
            $s = str_replace(',', '', $s);
        } elseif (preg_match('/^\d+,\d+$/', $s)) {
            $s = str_replace(',', '.', $s);
        }

        return is_numeric($s) ? round((float) $s, 2) : null;
    }

    private function tanggal(mixed $v): ?Carbon
    {
        if (is_int($v) || is_float($v) || (is_string($v) && preg_match('/^\d{5}(\.\d+)?$/', trim($v)))) {
            $n = (float) $v;

            return ($n > 20000 && $n < 80000) ? Carbon::create(1899, 12, 30)->addDays((int) $n)->startOfDay() : null;
        }
        $s = trim((string) $v);
        foreach (['Y-m-d', 'j/n/Y', 'j-n-Y', 'j.n.Y'] as $f) {
            $d = \DateTime::createFromFormat('!' . $f, $s);
            $e = \DateTime::getLastErrors();
            if ($d && (! $e || ($e['warning_count'] === 0 && $e['error_count'] === 0))) {
                return Carbon::instance($d);
            }
        }

        return null;
    }
}
