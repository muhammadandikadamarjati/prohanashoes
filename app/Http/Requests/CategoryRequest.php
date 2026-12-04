<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tipeAkun = $this->input('type') === 'in' ? ['revenue'] : ['cogs', 'expense'];

        return [
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('categories', 'name')
                    ->where('type', $this->input('type'))
                    ->ignore($this->route('category')),
            ],
            'type' => ['required', Rule::in(['in', 'out'])],
            'account_id' => [
                'nullable',
                Rule::exists('accounts', 'id')->where(fn ($q) => $q->whereIn('type', $tipeAkun)),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'     => 'Nama kategori wajib diisi.',
            'name.unique'       => 'Kategori dengan nama dan tipe ini sudah ada.',
            'type.required'     => 'Tipe wajib dipilih.',
            'account_id.exists' => 'Pemasukan harus ke akun Pendapatan, pengeluaran ke akun Beban atau Harga pokok.',
        ];
    }
}
