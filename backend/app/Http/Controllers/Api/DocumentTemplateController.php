<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DocumentTemplate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class DocumentTemplateController extends Controller
{
    public function index(Request $request)
    {
        $workspace = $this->currentWorkspaceOrFail($request);

        return response()->json(
            $workspace->documentTemplates()->orderByDesc('is_default')->orderBy('name')->get()
        );
    }

    public function store(Request $request)
    {
        $workspace = $this->currentWorkspaceOrFail($request);
        $validated = $this->validateTemplate($request);

        if ($validated['is_default'] ?? false) {
            $workspace->documentTemplates()->update(['is_default' => false]);
        }

        $template = $workspace->documentTemplates()->create([
            'name' => $validated['name'],
            'applies_to' => $validated['applies_to'],
            'is_default' => $validated['is_default'] ?? false,
            'fields' => $validated['fields'] ?? [],
            'layout' => $validated['layout'] ?? $this->defaultLayout(),
        ]);

        return response()->json($template, 201);
    }

    public function show(Request $request, DocumentTemplate $documentTemplate)
    {
        $this->authorizeTemplate($request, $documentTemplate);

        return response()->json($documentTemplate);
    }

    public function update(Request $request, DocumentTemplate $documentTemplate)
    {
        $this->authorizeTemplate($request, $documentTemplate);
        $workspace = $this->currentWorkspaceOrFail($request);
        $validated = $this->validateTemplate($request, false);

        if (($validated['is_default'] ?? $documentTemplate->is_default) === true) {
            $workspace->documentTemplates()->where('id', '!=', $documentTemplate->id)->update(['is_default' => false]);
        }

        $documentTemplate->update($validated);

        return response()->json($documentTemplate);
    }

    public function upload(Request $request, DocumentTemplate $documentTemplate)
    {
        $this->authorizeTemplate($request, $documentTemplate);

        $validated = $request->validate([
            'asset' => ['required', 'in:logo,header,footer'],
            'file' => ['required', 'image', 'mimes:png,jpg,jpeg,svg,webp', 'max:4096'],
        ]);

        $column = match ($validated['asset']) {
            'logo' => 'logo_path',
            'header' => 'header_image_path',
            'footer' => 'footer_image_path',
        };

        if ($documentTemplate->{$column}) {
            Storage::disk('public')->delete($documentTemplate->{$column});
        }

        $path = $request->file('file')->store("templates/{$documentTemplate->workspace_id}", 'public');
        $documentTemplate->update([$column => $path]);

        return response()->json($documentTemplate);
    }

    public function destroy(Request $request, DocumentTemplate $documentTemplate)
    {
        $this->authorizeTemplate($request, $documentTemplate);

        foreach (['logo_path', 'header_image_path', 'footer_image_path'] as $column) {
            if ($documentTemplate->{$column}) {
                Storage::disk('public')->delete($documentTemplate->{$column});
            }
        }

        $documentTemplate->delete();

        return response()->json(['message' => 'Vorlage gelöscht.']);
    }

    private function validateTemplate(Request $request, bool $isCreate = true): array
    {
        return $request->validate([
            'name' => [$isCreate ? 'required' : 'sometimes', 'string', 'max:255'],
            'applies_to' => [$isCreate ? 'required' : 'sometimes', 'in:offer,invoice,both'],
            'is_default' => ['sometimes', 'boolean'],
            'fields' => ['nullable', 'array'],
            'fields.*.key' => ['required', 'string', 'max:100'],
            'fields.*.label' => ['required', 'string', 'max:255'],
            'fields.*.type' => ['required', 'in:text,textarea,date,number'],
            'layout' => ['nullable', 'array'],
            'layout.*.id' => ['required', 'string', 'max:100'],
            'layout.*.type' => ['required', 'string', 'max:50'],
            'layout.*.x' => ['required', 'numeric', 'min:0', 'max:210'],
            'layout.*.y' => ['required', 'numeric', 'min:0', 'max:297'],
            'layout.*.w' => ['required', 'numeric', 'min:1', 'max:210'],
            'layout.*.h' => ['required', 'numeric', 'min:1', 'max:297'],
            'layout.*.content' => ['nullable', 'string', 'max:1000'],
        ]);
    }

    private function defaultLayout(): array
    {
        return [
            ['id' => 'logo', 'type' => 'image', 'source' => 'logo', 'x' => 10, 'y' => 10, 'w' => 40, 'h' => 20],
            ['id' => 'company', 'type' => 'company', 'x' => 120, 'y' => 10, 'w' => 80, 'h' => 30],
            ['id' => 'title', 'type' => 'title', 'x' => 10, 'y' => 45, 'w' => 190, 'h' => 15],
            ['id' => 'meta', 'type' => 'meta', 'x' => 10, 'y' => 65, 'w' => 190, 'h' => 20],
            ['id' => 'customer', 'type' => 'customer', 'x' => 10, 'y' => 90, 'w' => 90, 'h' => 30],
            ['id' => 'custom_fields', 'type' => 'custom_fields', 'x' => 110, 'y' => 90, 'w' => 90, 'h' => 35],
            ['id' => 'items', 'type' => 'items', 'x' => 10, 'y' => 130, 'w' => 190, 'h' => 115],
            ['id' => 'footer', 'type' => 'image', 'source' => 'footer', 'x' => 10, 'y' => 270, 'w' => 190, 'h' => 20],
        ];
    }

    private function currentWorkspaceOrFail(Request $request)
    {
        $workspace = $request->user()->currentWorkspace();
        abort_unless($workspace, 403, 'Kein Workspace gefunden.');

        return $workspace;
    }

    private function authorizeTemplate(Request $request, DocumentTemplate $documentTemplate): void
    {
        abort_unless($documentTemplate->workspace_id === $request->user()->currentWorkspace()?->id, 403);
    }
}
