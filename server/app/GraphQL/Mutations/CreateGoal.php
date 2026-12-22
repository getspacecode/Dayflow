<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use App\Models\Goal;
use App\Models\Project;
use GraphQL\Error\Error;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateGoal
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Goal
    {
        $validated = Validator::make($args, [
            'title' => ['required', 'string', 'max:255'],
            'measureType' => [
                'sometimes',
                'nullable',
                Rule::in(['number', 'percent', 'tasks_done']),
            ],
            'targetValue' => ['required', 'numeric', 'gt:0'],
            'startValue' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'unit' => ['sometimes', 'nullable', 'string', 'max:50'],
            'deadline' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'areaId' => [
                'nullable',
                'integer',
                Rule::exists('areas', 'id')->where(
                    fn ($query) => $query->where('user_id', $context->user()->id)
                ),
            ],
            'projectId' => [
                'nullable',
                'uuid',
                Rule::exists('projects', 'id')->where(
                    fn ($query) => $query->where('user_id', $context->user()->id)
                ),
            ],
        ])->validate();

        $start = (float) ($validated['startValue'] ?? 0);
        $target = (float) $validated['targetValue'];
        if ($start > $target) {
            throw new Error('Starting value cannot be greater than the target.');
        }

        $goal = new Goal([
            'title' => $validated['title'],
            'measure_type' => $validated['measureType'] ?? 'number',
            'target_value' => $target,
            'start_value' => $start,
            'current_value' => $start,
            'unit' => $validated['unit'] ?? null,
            'deadline' => isset($validated['deadline'])
                ? Carbon::createFromFormat('Y-m-d', $validated['deadline'])->format('Y-m-d')
                : null,
        ]);

        $goal->user()->associate($context->user());

        if (! empty($validated['areaId'])) {
            $area = Area::query()
                ->where('id', $validated['areaId'])
                ->where('user_id', $context->user()->id)
                ->first();
            if (! $area) {
                throw new Error('Area not found.');
            }
            $goal->area()->associate($area);
        }

        if (! empty($validated['projectId'])) {
            $project = Project::query()
                ->where('id', $validated['projectId'])
                ->where('user_id', $context->user()->id)
                ->first();
            if (! $project) {
                throw new Error('Project not found.');
            }
            $goal->project()->associate($project);
        }

        $goal->save();

        return $goal->load(['area', 'project']);
    }
}
