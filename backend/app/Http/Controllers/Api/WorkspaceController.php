<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class WorkspaceController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(
            $request->user()->workspaces()->withPivot('role')->orderBy('name')->get()
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        $workspace = Workspace::create($validated);
        $workspace->users()->attach($request->user()->id, ['role' => 'owner']);

        $request->user()->current_workspace_id = $workspace->id;
        $request->user()->save();

        return response()->json($workspace, 201);
    }

    public function switch(Request $request, Workspace $workspace)
    {
        $user = $request->user();
        abort_unless($workspace->users()->where('users.id', $user->id)->exists(), 403);

        $user->current_workspace_id = $workspace->id;
        $user->save();

        return response()->json([
            'user' => $user->load('workspaces'),
            'workspace' => $workspace,
        ]);
    }

    public function members(Request $request)
    {
        $workspace = $this->currentWorkspaceOrFail($request);

        return response()->json(
            $workspace->users()->withPivot('role')->orderBy('name')->get()
        );
    }

    public function addMember(Request $request)
    {
        $this->authorizeOwner($request);
        $workspace = $this->currentWorkspaceOrFail($request);

        $validated = $request->validate([
            'email' => ['required', 'email'],
            'role' => ['required', 'in:owner,member'],
        ]);

        $member = User::where('email', $validated['email'])->first();
        abort_unless($member, 422, 'Benutzer nicht gefunden.');
        abort_if(
            $workspace->users()->where('users.id', $member->id)->exists(),
            422,
            'Benutzer ist bereits Mitglied.'
        );

        $workspace->users()->attach($member->id, ['role' => $validated['role']]);

        return response()->json(
            $workspace->users()->where('users.id', $member->id)->withPivot('role')->first(),
            201
        );
    }

    public function updateMember(Request $request, User $user)
    {
        $this->authorizeOwner($request);
        $workspace = $this->currentWorkspaceOrFail($request);

        $validated = $request->validate([
            'role' => ['required', 'in:owner,member'],
        ]);

        $membership = $workspace->users()->where('users.id', $user->id)->first();
        abort_unless($membership, 404);
        abort_if($user->id === $request->user()->id, 422, 'Eigene Rolle kann nicht geändert werden.');

        if ($membership->pivot->role === 'owner' && $validated['role'] !== 'owner') {
            $ownerCount = $workspace->users()->wherePivot('role', 'owner')->count();
            abort_if($ownerCount <= 1, 422, 'Mindestens ein Owner muss verbleiben.');
        }

        $workspace->users()->updateExistingPivot($user->id, ['role' => $validated['role']]);

        return response()->json(
            $workspace->users()->where('users.id', $user->id)->withPivot('role')->first()
        );
    }

    public function removeMember(Request $request, User $user)
    {
        $this->authorizeOwner($request);
        $workspace = $this->currentWorkspaceOrFail($request);

        $membership = $workspace->users()->where('users.id', $user->id)->first();
        abort_unless($membership, 404);
        abort_if($user->id === $request->user()->id, 422, 'Du kannst dich nicht selbst entfernen.');

        if ($membership->pivot->role === 'owner') {
            $ownerCount = $workspace->users()->wherePivot('role', 'owner')->count();
            abort_if($ownerCount <= 1, 422, 'Mindestens ein Owner muss verbleiben.');
        }

        $workspace->users()->detach($user->id);

        return response()->json(['message' => 'Benutzer entfernt.']);
    }

    public function update(Request $request)
    {
        $workspace = $this->currentWorkspaceOrFail($request);

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'address' => ['nullable', 'string'],
            'vat_id' => ['nullable', 'string', 'max:50'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'youtrack_url' => ['nullable', 'url', 'max:255'],
            'youtrack_token' => ['nullable', 'string', 'max:255'],
        ]);

        $workspace->update($validated);

        return response()->json($workspace);
    }

    public function uploadLogo(Request $request)
    {
        $workspace = $this->currentWorkspaceOrFail($request);

        $request->validate([
            'logo' => ['required', 'image', 'mimes:png,jpg,jpeg,svg,webp', 'max:2048'],
        ]);

        if ($workspace->logo_path) {
            Storage::disk('public')->delete($workspace->logo_path);
        }

        $path = $request->file('logo')->store('logos', 'public');
        $workspace->update(['logo_path' => $path]);

        return response()->json($workspace);
    }

    private function currentWorkspaceOrFail(Request $request): Workspace
    {
        $workspace = $request->user()->currentWorkspace();
        abort_unless($workspace, 403, 'Kein Workspace gefunden.');

        return $workspace;
    }

    private function authorizeOwner(Request $request): void
    {
        abort_unless($request->user()->isCurrentWorkspaceOwner(), 403, 'Nur Owner dürfen Mitglieder verwalten.');
    }
}
