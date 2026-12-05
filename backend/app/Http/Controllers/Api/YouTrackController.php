<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\YouTrackService;
use Illuminate\Http\Request;

class YouTrackController extends Controller
{
    public function tickets(Request $request)
    {
        $workspace = $request->user()->currentWorkspace();
        abort_unless($workspace, 403, 'Kein Workspace gefunden.');

        $validated = $request->validate([
            'query' => ['nullable', 'string', 'max:500'],
            'top' => ['nullable', 'integer', 'min:1', 'max:200'],
        ]);

        $service = new YouTrackService($workspace);

        try {
            $tickets = $service->tickets($validated['query'] ?? '', $validated['top'] ?? 50);
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 502);
        }

        return response()->json($tickets);
    }
}
