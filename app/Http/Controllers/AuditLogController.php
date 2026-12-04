<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use Inertia\Inertia;

class AuditLogController extends Controller
{
    public function index()
    {
        return Inertia::render('Audit/Index', [
            'logs' => AuditLog::with('user:id,name')->latest('id')->paginate(20),
        ]);
    }
}
