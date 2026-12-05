<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TextTemplate;
use Illuminate\Http\Request;

class TextTemplateController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(
            $request->user()->currentWorkspace()->textTemplates()->latest()->get()
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'content' => ['required', 'string', 'max:5000'],
        ]);

        $template = $request->user()->currentWorkspace()->textTemplates()->create($validated);

        return response()->json($template, 201);
    }

    public function update(Request $request, TextTemplate $textTemplate)
    {
        $this->authorizeTemplate($request, $textTemplate);

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:100'],
            'content' => ['sometimes', 'string', 'max:5000'],
        ]);

        $textTemplate->update($validated);

        return response()->json($textTemplate);
    }

    public function destroy(Request $request, TextTemplate $textTemplate)
    {
        $this->authorizeTemplate($request, $textTemplate);

        $textTemplate->delete();

        return response()->json(['message' => 'Textbaustein gelöscht.']);
    }

    private function authorizeTemplate(Request $request, TextTemplate $template): void
    {
        abort_unless($template->workspace_id === $request->user()->currentWorkspace()?->id, 403);
    }
}
