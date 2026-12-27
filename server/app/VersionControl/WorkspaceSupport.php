<?php

namespace App\VersionControl;

use App\Models\User;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class WorkspaceSupport
{
    public const MAX_STORAGE_BYTES = 100 * 1024 * 1024;

    public static function workspace(string $id): ?object
    {
        return DB::table('workspaces')->where('id', $id)->first();
    }

    public static function role(string $workspaceId, string $userId): ?string
    {
        $member = DB::table('workspace_members')
            ->where('workspace_id', $workspaceId)
            ->where('user_id', $userId)
            ->first();

        return $member?->role;
    }

    public static function member(string $workspaceId, User $user): string
    {
        $workspace = self::workspace($workspaceId);
        if (! $workspace) {
            throw new Error('Workspace not found.');
        }
        $role = self::role($workspaceId, $user->id);
        if (! $role) {
            throw new Error('You do not have access to this workspace.');
        }

        return $role;
    }

    public static function editor(string $workspaceId, User $user): string
    {
        $role = self::member($workspaceId, $user);
        if (! in_array($role, ['owner', 'editor'], true)) {
            throw new Error('Viewer access cannot make changes.');
        }

        return $role;
    }

    public static function owner(string $workspaceId, User $user): object
    {
        $workspace = self::workspace($workspaceId);
        if (! $workspace) {
            throw new Error('Workspace not found.');
        }
        if ($workspace->owner_id !== $user->id) {
            throw new Error('Only the workspace owner can do that.');
        }

        return $workspace;
    }

    public static function payload(object $workspace, User $user): array
    {
        $role = self::role($workspace->id, $user->id) ?? 'viewer';
        $members = DB::table('workspace_members')
            ->join('users', 'users.id', '=', 'workspace_members.user_id')
            ->where('workspace_members.workspace_id', $workspace->id)
            ->orderByRaw("case when workspace_members.role = 'owner' then 0 else 1 end")
            ->orderBy('users.name')
            ->get([
                'workspace_members.user_id',
                'users.name',
                'users.email',
                'workspace_members.role',
                'workspace_members.created_at',
            ])
            ->map(fn ($member) => [
                'userId' => $member->user_id,
                'name' => $member->name,
                'email' => $member->email,
                'role' => $member->role,
                'joinedAt' => (string) $member->created_at,
            ])
            ->all();

        $refs = DB::table('refs')
            ->where('workspace_id', $workspace->id)
            ->orderBy('name')
            ->get()
            ->map(fn ($ref) => ['name' => $ref->name, 'commitId' => $ref->commit_id])
            ->all();

        $versionRows = DB::table('versions')
            ->where('workspace_id', $workspace->id)
            ->get(['data', 'entity_id']);
        $storageBytes = 0;
        $entities = [];
        foreach ($versionRows as $row) {
            $storageBytes += strlen(is_string($row->data) ? $row->data : json_encode($row->data));
            $entities[$row->entity_id] = true;
        }

        return [
            'id' => $workspace->id,
            'name' => $workspace->name,
            'ownerId' => $workspace->owner_id,
            'role' => $role,
            'createdAt' => (string) $workspace->created_at,
            'members' => $members,
            'refs' => $refs,
            'storageBytes' => $storageBytes,
            'entityCount' => count($entities),
        ];
    }

    public static function newId(): string
    {
        return Str::uuid()->toString();
    }
}
