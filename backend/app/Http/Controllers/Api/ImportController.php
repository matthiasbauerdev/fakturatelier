<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;

class ImportController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls', 'max:10240'],
        ]);

        $workspace = $request->user()->currentWorkspace();
        abort_unless($workspace, 403, 'Kein Workspace gefunden.');

        $file = $request->file('file');
        $path = $file->store('imports');
        $fullPath = Storage::path($path);

        $exitCode = Artisan::call('import:excel', [
            'file' => $fullPath,
            '--workspace' => $workspace->id,
        ]);

        Storage::delete($path);

        if ($exitCode !== 0) {
            return response()->json(['message' => 'Import fehlgeschlagen.'], 500);
        }

        return response()->json([
            'message' => 'Import erfolgreich.',
            'output' => Artisan::output(),
        ]);
    }
}
