<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CatalogItem;
use Illuminate\Http\Request;

class CatalogItemController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(
            $request->user()->currentWorkspace()->catalogItems()->latest()->get()
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'description' => ['required', 'string', 'max:255'],
            'unit' => ['nullable', 'string', 'max:20'],
            'unit_price' => ['required', 'numeric', 'min:0'],
        ]);

        $item = $request->user()->currentWorkspace()->catalogItems()->create($validated);

        return response()->json($item, 201);
    }

    public function update(Request $request, CatalogItem $catalogItem)
    {
        $this->authorizeItem($request, $catalogItem);

        $validated = $request->validate([
            'description' => ['sometimes', 'string', 'max:255'],
            'unit' => ['nullable', 'string', 'max:20'],
            'unit_price' => ['sometimes', 'numeric', 'min:0'],
        ]);

        $catalogItem->update($validated);

        return response()->json($catalogItem);
    }

    public function destroy(Request $request, CatalogItem $catalogItem)
    {
        $this->authorizeItem($request, $catalogItem);

        $catalogItem->delete();

        return response()->json(['message' => 'Katalogposition gelöscht.']);
    }

    private function authorizeItem(Request $request, CatalogItem $item): void
    {
        abort_unless($item->workspace_id === $request->user()->currentWorkspace()?->id, 403);
    }
}
