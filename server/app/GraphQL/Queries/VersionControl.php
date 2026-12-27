<?php

namespace App\GraphQL\Queries;

use App\Models\User;
use App\VersionControl\WorkspaceSupport;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\DB;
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

    public function workspaces(mixed $root, array $args, GraphQLContext $context): array
    {
        $user = $this->user($context);
        $ids = DB::table('workspace_members')
            ->where('user_id', $user->id)
            ->pluck('workspace_id');

        return DB::table('workspaces')
            ->whereIn('id', $ids)
            ->orderBy('name')
            ->get()
            ->map(fn ($workspace) => WorkspaceSupport::payload($workspace, $user))
            ->all();
    }

    public function workspace(mixed $root, array $args, GraphQLContext $context): ?array
    {
        $user = $this->user($context);
        $workspace = WorkspaceSupport::workspace((string) $args['id']);
        if (! $workspace) {
            return null;
        }
        if (! WorkspaceSupport::role($workspace->id, $user->id)) {
            throw new Error('You do not have access to this workspace.');
        }

        return WorkspaceSupport::payload($workspace, $user);
    }

    public function pull(mixed $root, array $args, GraphQLContext $context): array
    {
        $user = $this->user($context);
        $workspaceId = (string) $args['workspaceId'];
        WorkspaceSupport::member($workspaceId, $user);
        $branch = trim((string) $args['branch']);
        $have = array_values(array_unique(array_map('strval', $args['have'] ?? [])));

        $refRows = DB::table('refs')->where('workspace_id', $workspaceId)->orderBy('name')->get();
        $refs = $refRows->map(fn ($ref) => ['name' => $ref->name, 'commitId' => $ref->commit_id])->all();
        $head = $refRows->firstWhere('name', $branch)?->commit_id;

        $known = array_fill_keys($have, true);
        $commits = [];
        $pending = $head ? [$head] : [];
        $seen = [];
        $needed = [];
        while ($pending) {
            $id = array_pop($pending);
            if (isset($seen[$id]) || isset($known[$id])) {
                continue;
            }
            $seen[$id] = true;
            $commit = DB::table('commits')->where('id', $id)->where('workspace_id', $workspaceId)->first();
            if (! $commit) {
                continue;
            }
            $needed[] = $id;
            if ($commit->parent_id) {
                $pending[] = $commit->parent_id;
            }
            if ($commit->parent2_id) {
                $pending[] = $commit->parent2_id;
            }
        }

        $authorIds = [];
        if ($needed) {
            $commitRows = DB::table('commits')->whereIn('id', $needed)->get();
            foreach ($commitRows as $row) {
                $authorIds[$row->author_id] = true;
            }
            $names = DB::table('users')->whereIn('id', array_keys($authorIds))->pluck('name', 'id');
            foreach ($commitRows as $row) {
                $commits[] = [
                    'id' => $row->id,
                    'parentId' => $row->parent_id,
                    'parent2Id' => $row->parent2_id,
                    'branch' => $row->branch,
                    'message' => $row->message,
                    'authorId' => $row->author_id,
                    'authorName' => $names[$row->author_id] ?? 'Unknown',
                    'deviceId' => $row->device_id,
                    'createdAt' => (float) $row->created_at,
                    'partial' => (bool) $row->partial,
                ];
            }
            usort($commits, fn ($a, $b) => strcmp($a['id'], $b['id']));
        }

        $versions = [];
        if ($needed) {
            $versionRows = DB::table('versions')
                ->where('workspace_id', $workspaceId)
                ->whereIn('commit_id', $needed)
                ->orderBy('id')
                ->get();
            foreach ($versionRows as $row) {
                $data = $row->data;
                if (is_string($data)) {
                    $data = json_decode($data, true);
                }
                $versions[] = [
                    'id' => $row->id,
                    'entityId' => $row->entity_id,
                    'type' => $row->type,
                    'parentId' => $row->parent_id,
                    'parent2Id' => $row->parent2_id,
                    'commitId' => $row->commit_id,
                    'data' => $data,
                    'deleted' => (bool) $row->deleted,
                    'schemaV' => (int) $row->schema_v,
                ];
            }
        }

        $entityHeads = DB::table('entity_heads')
            ->where('workspace_id', $workspaceId)
            ->where('branch', $branch)
            ->get(['entity_id', 'version_id'])
            ->map(fn ($row) => ['entityId' => $row->entity_id, 'versionId' => $row->version_id])
            ->all();

        return [
            'head' => $head,
            'refs' => $refs,
            'commits' => $commits,
            'versions' => $versions,
            'entityHeads' => $entityHeads,
        ];
    }

    public function cloudDevices(mixed $root, array $args, GraphQLContext $context): array
    {
        $user = $this->user($context);

        return DB::table('devices')
            ->where('user_id', $user->id)
            ->orderByDesc('last_seen_at')
            ->get()
            ->map(fn ($device) => [
                'id' => $device->id,
                'name' => $device->name,
                'lastSeenAt' => $device->last_seen_at ? (string) $device->last_seen_at : null,
            ])
            ->all();
    }
}
