<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use App\Models\Project;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateProject
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Project
    {
        $validated = Validator::make($args, [
            'title' => ['required', 'string', 'max:255'],
            'desc' => ['nullable', 'string'],
            'color' => ['required', 'string', 'max:255'],
            'icon' => ['required', 'string'],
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

        $area = Area::findOrFail($validated['areaId']);

        $project = new Project([
            'title' => $validated['title'],
            'desc' => $validated['desc'] ?? null,
            'color' => $validated['color'],
            'icon' => $validated['icon'],
            'status' => $validated['status'] ?? 'active',
            'due_at' => $validated['dueAt'] ?? null,
        ]);

        $project->user()->associate($context->user());
        $project->area()->associate($area);

        $project->save();

        return $project;
    }
}
