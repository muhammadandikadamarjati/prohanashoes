<?php

namespace App\Http\Requests;

use App\Models\Category;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'category_id'      => ['required', 'exists:categories,id'],
            'cash_account_id'  => ['required', Rule::exists('accounts', 'id')->where('is_cash', true)->where('is_active', true)],
            'amount'           => ['required', 'numeric', 'min:1', 'max:999999999999'],
            'transaction_date' => ['required', 'date'],
            'description'      => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'category_id.required'     => 'Kategori wajib dipilih.',
            'cash_account_id.required' => 'Rekening wajib dipilih.',
            'cash_account_id.exists'   => 'Rekening harus berupa akun kas atau bank yang aktif.',
            'amount.required'          => 'Nominal wajib diisi.',
            'amount.min'               => 'Nominal harus lebih dari 0.',
            'transaction_date.required' => 'Tanggal wajib diisi.',
        ];
    }

    // tipe (in/out) diambil dari kategori, bukan dari input user
    public function category(): Category
    {
        return Category::findOrFail($this->input('category_id'));
    }
}
