<?php

namespace App\Exports;

use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Events\AfterSheet;

class TransactionsExport implements FromCollection, WithHeadings, WithMapping, ShouldAutoSize, WithEvents
{
    public function __construct(private Collection $rows) {}

    public function collection(): Collection
    {
        return $this->rows;
    }

    public function headings(): array
    {
        return ['Tanggal', 'Kategori', 'Keterangan', 'Masuk', 'Keluar'];
    }

    public function map($t): array
    {
        return [
            $t->transaction_date->format('d/m/Y'),
            $t->category?->name,
            $t->description,
            $t->type === 'in' ? (float) $t->amount : null,
            $t->type === 'out' ? (float) $t->amount : null,
        ];
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet->getDelegate();
                $last  = $this->rows->count() + 1; // baris data terakhir
                $total = $last + 1;

                $sheet->getStyle('A1:E1')->getFont()->setBold(true);
                $sheet->setCellValue("C{$total}", 'TOTAL');
                $sheet->setCellValue("D{$total}", "=SUM(D2:D{$last})");
                $sheet->setCellValue("E{$total}", "=SUM(E2:E{$last})");
                $sheet->getStyle("C{$total}:E{$total}")->getFont()->setBold(true);
                $sheet->getStyle("D2:E{$total}")->getNumberFormat()->setFormatCode('#,##0');
            },
        ];
    }
}
