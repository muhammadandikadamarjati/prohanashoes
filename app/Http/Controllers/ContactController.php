<?php

namespace App\Http\Controllers;

use App\Models\Contact;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ContactController extends Controller
{
    private function rules(): array
    {
        return [
            'name'    => ['required', 'string', 'max:120'],
            'type'    => ['required', Rule::in(['customer', 'supplier'])],
            'phone'   => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:200'],
        ];
    }

    public function index()
    {
        return Inertia::render('Contacts/Index', [
            'contacts' => Contact::withCount('invoices')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        Contact::create($request->validate($this->rules()));

        return back()->with('success', 'Kontak ditambahkan.');
    }

    public function update(Request $request, Contact $contact)
    {
        $data = $request->validate($this->rules());

        if ($data['type'] !== $contact->type && $contact->invoices()->exists()) {
            return back()->withErrors(['type' => 'Jenis kontak tidak bisa diubah karena sudah punya faktur.']);
        }

        $contact->update($data);

        return back()->with('success', 'Kontak diperbarui.');
    }

    public function destroy(Contact $contact)
    {
        if ($contact->invoices()->exists()) {
            return back()->withErrors(['delete' => "Kontak \"{$contact->name}\" sudah punya faktur dan tidak bisa dihapus."]);
        }

        $contact->delete();

        return back()->with('success', 'Kontak dihapus.');
    }
}
