<?php

namespace App\GraphQL\Mutations;

use App\Models\User;
use App\VersionControl\WorkspaceSupport;
use Carbon\Carbon;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class VersionControl
{
    private function user(GraphQLContext $context): User
    {
        $user = $context->user();
        if (! $user instanceof User) {
            throw new Error('Unauthenticated.');
        }

        return $user;
    }

    private function validRole(string $role): string
    {
        if (! in_array($role, ['editor', 'viewer'], true)) {
            throw new Error('Role must be editor or viewer.');
        }

        return $role;
    }

    public function createWorkspace(mixed $root, array $args, GraphQLContext $context): array
    {
        $user = $this->user($context);
        $name = trim((string) $args['name']);
        if ($name === '') {
            throw new Error('Workspace name is required.');
        }

        return DB::transaction(function () use ($user, $name) {
            $id = WorkspaceSupport::newId();
            $now = now();
            DB::table('workspaces')->insert([
                'id' => $id,
                'name' => $name,
                'owner_id' => $user->id,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            DB::table('workspace_members')->insert([
                'workspace_id' => $id,
                'user_id' => $user->id,
                'role' => 'owner',
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            return WorkspaceSupport::payload(WorkspaceSupport::workspace($id), $user);
        });
    }

    public function renameWorkspace(mixed $root, array $args, GraphQLContext $context): array
    {
        $user = $this->user($context);
        $workspace = WorkspaceSupport::owner((string) $args['workspaceId'], $user);
        $name = trim((string) $args['name']);
        if ($name === '') {
            throw new Error('Workspace name is required.');
        }
        DB::table('workspaces')->where('id', $workspace->id)->update([
            'name' => $name,
            'updated_at' => now(),
        ]);

        return WorkspaceSupport::payload(WorkspaceSupport::workspace($workspace->id), $user);
    }

    public function deleteWorkspace(mixed $root, array $args, GraphQLContext $context): bool
    {
        $user = $this->user($context);
        $workspace = WorkspaceSupport::owner((string) $args['workspaceId'], $user);
        DB::table('workspaces')->where('id', $workspace->id)->delete();

        return true;
    }

    public function inviteWorkspaceMember(mixed $root, array $args, GraphQLContext $context): array
    {
        $user = $this->user($context);
        $workspace = WorkspaceSupport::owner((string) $args['workspaceId'], $user);
        $email = strtolower(trim((string) $args['email']));
        Validator::make(['email' => $email], ['email' => 'required|email|max:255'])->validate();
        $role = $this->validRole((string) ($args['role'] ?? 'editor'));

        $existingUser = DB::table('users')->whereRaw('lower(email) = ?', [$email])->first();
        if ($existingUser && WorkspaceSupport::role($workspace->id, $existingUser->id)) {
            throw new Error('That person is already a member.');
        }

        $id = WorkspaceSupport::newId();
        $code = strtoupper(Str::random(10));
        $expires = Carbon::now()->addDays(14);
        $now = now();
        DB::table('workspace_invites')->insert([
            'id' => $id,
            'workspace_id' => $workspace->id,
            'email' => $email,
            'role' => $role,
            'code' => $code,
            'invited_by' => $user->id,
            'expires_at' => $expires,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        return [
            'id' => $id,
            'code' => $code,
            'email' => $email,
            'role' => $role,
            'expiresAt' => $expires->toIso8601String(),
        ];
    }

    public function acceptWorkspaceInvite(mixed $root, array $args, GraphQLContext $context): array
    {
        $user = $this->user($context);
        $code = strtoupper(trim((string) $args['code']));

        return DB::transaction(function () use ($user, $code) {
            $invite = DB::table('workspace_invites')->where('code', $code)->lockForUpdate()->first();
            if (! $invite) {
                throw new Error('Invite code not found.');
            }
            if ($invite->accepted_at) {
                throw new Error('This invite has already been used.');
            }
            if (Carbon::parse($invite->expires_at)->isPast()) {
                throw new Error('This invite has expired.');
            }
            if (strtolower($invite->email) !== strtolower($user->email)) {
                throw new Error('This invite belongs to a different email address.');
            }
            $now = now();
            DB::table('workspace_members')->updateOrInsert(
                ['workspace_id' => $invite->workspace_id, 'user_id' => $user->id],
                ['role' => $invite->role, 'created_at' => $now, 'updated_at' => $now],
            );
            DB::table('workspace_invites')->where('id', $invite->id)->update([
                'accepted_at' => $now,
                'updated_at' => $now,
            ]);

            return WorkspaceSupport::payload(
                WorkspaceSupport::workspace($invite->workspace_id),
                $user,
            );
        });
    }

    public function updateWorkspaceMemberRole(mixed $root, array $args, GraphQLContext $context): array
    {
        $user = $this->user($context);
        $workspace = WorkspaceSupport::owner((string) $args['workspaceId'], $user);
        $targetId = (string) $args['userId'];
        if ($targetId === $workspace->owner_id) {
            throw new Error('The workspace owner role cannot be changed.');
        }
        $role = $this->validRole((string) $args['role']);
        $updated = DB::table('workspace_members')
            ->where('workspace_id', $workspace->id)
            ->where('user_id', $targetId)
            ->update(['role' => $role, 'updated_at' => now()]);
        if (! $updated) {
            throw new Error('Member not found.');
        }
        $member = DB::table('workspace_members')
            ->join('users', 'users.id', '=', 'workspace_members.user_id')
            ->where('workspace_members.workspace_id', $workspace->id)
            ->where('workspace_members.user_id', $targetId)
            ->first([
                'workspace_members.user_id',
                'users.name',
                'users.email',
                'workspace_members.role',
                'workspace_members.created_at',
            ]);

        return [
            'userId' => $member->user_id,
            'name' => $member->name,
            'email' => $member->email,
            'role' => $member->role,
            'joinedAt' => (string) $member->created_at,
        ];
    }

    public function removeWorkspaceMember(mixed $root, array $args, GraphQLContext $context): bool
    {
        $user = $this->user($context);
        $workspace = WorkspaceSupport::owner((string) $args['workspaceId'], $user);
        $targetId = (string) $args['userId'];
        if ($targetId === $workspace->owner_id) {
            throw new Error('The workspace owner cannot be removed.');
        }
        DB::table('workspace_members')
            ->where('workspace_id', $workspace->id)
            ->where('user_id', $targetId)
            ->delete();

        return true;
    }

    public function registerDevice(mixed $root, array $args, GraphQLContext $context): array
    {
        $user = $this->user($context);
        $deviceId = trim((string) $args['deviceId']);
        $name = trim((string) $args['name']) ?: 'Dayflow device';
        if ($deviceId === '') {
            throw new Error('Device id is required.');
        }
        $now = now();
        DB::table('devices')->updateOrInsert(
            ['id' => $deviceId],
            [
                'user_id' => $user->id,
                'name' => $name,
                'last_seen_at' => $now,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        );

        return [
            'id' => $deviceId,
            'name' => $name,
            'lastSeenAt' => $now->toIso8601String(),
        ];
    }

    public function push(mixed $root, array $args, GraphQLContext $context): array
    {
        $user = $this->user($context);
        $workspaceId = (string) $args['workspaceId'];
        WorkspaceSupport::editor($workspaceId, $user);
        $branch = trim((string) $args['branch']);
        if ($branch === '') {
            throw new Error('Branch is required.');
        }
        $expectedHead = $args['expectedHead'] ?? null;
        $commits = $args['commits'] ?? [];
        $versions = $args['versions'] ?? [];

        return DB::transaction(function () use ($workspaceId, $branch, $expectedHead, $commits, $versions, $user) {
            $ref = DB::table('refs')
                ->where('workspace_id', $workspaceId)
                ->where('name', $branch)
                ->lockForUpdate()
                ->first();
            $current = $ref?->commit_id;
            if ($current !== $expectedHead) {
                return [
                    'ok' => false,
                    'reason' => 'behind',
                    'head' => $current,
                    'acceptedCommits' => 0,
                    'acceptedVersions' => 0,
                ];
            }

            $existingIds = DB::table('versions')->whereIn('id', array_column($versions, 'id'))->pluck('id')->all();
            $existingLookup = array_fill_keys($existingIds, true);
            $existingBytes = 0;
            foreach (DB::table('versions')->where('workspace_id', $workspaceId)->pluck('data') as $data) {
                $existingBytes += strlen(is_string($data) ? $data : json_encode($data));
            }
            $incomingBytes = 0;
            foreach ($versions as $version) {
                if (isset($existingLookup[$version['id']])) {
                    continue;
                }
                $incomingBytes += strlen(json_encode($version['data']));
            }
            if ($existingBytes + $incomingBytes > WorkspaceSupport::MAX_STORAGE_BYTES) {
                return [
                    'ok' => false,
                    'reason' => 'quota',
                    'head' => $current,
                    'acceptedCommits' => 0,
                    'acceptedVersions' => 0,
                ];
            }

            $acceptedCommits = 0;
            foreach ($commits as $commit) {
                $authorId = (string) ($commit['authorId'] ?? $user->id);
                if ($authorId !== $user->id && (! Str::isUuid($authorId) || ! DB::table('users')->where('id', $authorId)->exists())) {
                    $authorId = $user->id;
                }
                $inserted = DB::table('commits')->insertOrIgnore([
                    'id' => $commit['id'],
                    'workspace_id' => $workspaceId,
                    'parent_id' => $commit['parentId'] ?? null,
                    'parent2_id' => $commit['parent2Id'] ?? null,
                    'branch' => $branch,
                    'message' => $commit['message'],
                    'author_id' => $authorId,
                    'device_id' => $commit['deviceId'],
                    'created_at' => (int) ($commit['createdAt'] ?? now()->timestamp * 1000),
                    'partial' => (bool) ($commit['partial'] ?? false),
                ]);
                $acceptedCommits += $inserted;
            }

            $acceptedVersions = 0;
            $versionsByCommit = [];
            foreach ($versions as $version) {
                $inserted = DB::table('versions')->insertOrIgnore([
                    'id' => $version['id'],
                    'workspace_id' => $workspaceId,
                    'entity_id' => $version['entityId'],
                    'type' => $version['type'],
                    'parent_id' => $version['parentId'] ?? null,
                    'parent2_id' => $version['parent2Id'] ?? null,
                    'commit_id' => $version['commitId'],
                    'data' => json_encode($version['data']),
                    'deleted' => (bool) ($version['deleted'] ?? false),
                    'schema_v' => (int) ($version['schemaV'] ?? 1),
                ]);
                $acceptedVersions += $inserted;
                $versionsByCommit[$version['commitId']][] = $version;
            }

            $newHead = $current;
            foreach ($commits as $commit) {
                $newHead = $commit['id'];
                foreach ($versionsByCommit[$commit['id']] ?? [] as $version) {
                    DB::table('entity_heads')->updateOrInsert(
                        [
                            'workspace_id' => $workspaceId,
                            'branch' => $branch,
                            'entity_id' => $version['entityId'],
                        ],
                        ['version_id' => $version['id']],
                    );
                }
            }
            if ($commits) {
                DB::table('refs')->updateOrInsert(
                    ['workspace_id' => $workspaceId, 'name' => $branch],
                    ['commit_id' => $newHead],
                );
            }

            return [
                'ok' => true,
                'reason' => null,
                'head' => $newHead,
                'acceptedCommits' => $acceptedCommits,
                'acceptedVersions' => $acceptedVersions,
            ];
        });
    }
}
