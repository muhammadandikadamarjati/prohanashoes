<?php

namespace App\Http\Controllers;

use App\Models\CompanyProfile;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CompanyProfileController extends Controller
{
    public function edit()
    {
        return Inertia::render('Company/Edit', ['profile' => CompanyProfile::current()]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'name'     => ['required', 'string', 'max:100'],
            'tagline'  => ['required', 'string', 'max:160'],
            'about'    => ['required', 'string', 'max:3000'],
            'address'  => ['nullable', 'string', 'max:255'],
            'phone'    => ['nullable', 'string', 'max:30'],
            'whatsapp' => ['nullable', 'string', 'max:30'],
            'email'    => ['nullable', 'email', 'max:100'],
            'hours'    => ['nullable', 'string', 'max:120'],
        ]);

        CompanyProfile::current()->update($data);

        return back()->with('success', 'Profil perusahaan disimpan.');
    }
}
