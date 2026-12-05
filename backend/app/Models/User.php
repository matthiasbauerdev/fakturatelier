<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public function workspaces(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Workspace::class, 'workspace_user')->withPivot('role')->withTimestamps();
    }

    public function currentWorkspace(): ?Workspace
    {
        if ($this->current_workspace_id) {
            $workspace = $this->workspaces()
                ->where('workspaces.id', $this->current_workspace_id)
                ->first();

            if ($workspace) {
                return $workspace;
            }
        }

        return $this->workspaces()->first();
    }

    public function currentWorkspaceRole(): ?string
    {
        $workspace = $this->currentWorkspace();
        if (! $workspace) {
            return null;
        }

        return $workspace->users()
            ->where('users.id', $this->id)
            ->first()
            ?->pivot
            ->role;
    }

    public function isCurrentWorkspaceOwner(): bool
    {
        return $this->currentWorkspaceRole() === 'owner';
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }
}
