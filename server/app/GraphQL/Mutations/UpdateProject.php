<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use App\Models\Project;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateProject
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Project
    {
        $project = Project::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $project) {
            throw new Error('Project not found.');
        }

        $validated = Validator::make($args, [
            'title' => ['required', 'string', 'max:255'],
            'desc' => ['nullable', 'string'],
            'color' => ['required', 'string', 'max:255'],
            'status' => ['nullable', Rule::in(['active', 'completed', 'paused'])],
            'areaId' => [
                'required',
                'integer',
                Rule::exists('areas', 'id')->where(
                    fn ($query) => $query->where('user_id', $context->user()->id)
                ),
            ],
            'dueAt' => ['nullable', 'date'],
        ])->validate();

        $area = Area::query()
            ->where('id', $validated['areaId'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $area) {
            throw new Error('Area not found.');
        }

        $project->fill([
            'title' => trim($validated['title']),
            'desc' => $validated['desc'] ?? null,
            'color' => $validated['color'],
            'status' => $validated['status'] ?? $project->status,
            'due_at' => $validated['dueAt'] ?? null,
        ]);
        $project->area()->associate($area);
        $project->save();

        return $project;
    }
}
