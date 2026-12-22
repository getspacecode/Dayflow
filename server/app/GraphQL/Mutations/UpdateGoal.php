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

class UpdateGoal
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Goal
    {
        $goal = Goal::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $goal) {
            throw new Error('Goal not found.');
        }

        $validated = Validator::make($args, [
            'title' => ['required', 'string', 'max:255'],
            'measureType' => [
                'sometimes',
                'nullable',
                Rule::in(['number', 'percent', 'tasks_done']),
            ],
            'targetValue' => ['sometimes', 'numeric', 'gt:0'],
            'startValue' => ['sometimes', 'numeric', 'min:0'],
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

        $target = array_key_exists('targetValue', $validated)
            ? (float) $validated['targetValue']
            : (float) $goal->target_value;
        $start = array_key_exists('startValue', $validated)
            ? (float) $validated['startValue']
            : (float) $goal->start_value;

        if ($start > $target) {
            throw new Error('Starting value cannot be greater than the target.');
        }

        $goal->fill([
            'title' => $validated['title'],
            'measure_type' => $validated['measureType'] ?? $goal->measure_type,
            'target_value' => $target,
            'start_value' => $start,
            'unit' => array_key_exists('unit', $validated)
                ? $validated['unit']
                : $goal->unit,
        ]);

        if (array_key_exists('deadline', $validated)) {
            $goal->deadline = $validated['deadline'] === null
                ? null
                : Carbon::createFromFormat('Y-m-d', $validated['deadline'])->format('Y-m-d');
        }

        if ((float) $goal->current_value > $target) {
            $goal->current_value = $target;
        }

        if (array_key_exists('areaId', $validated)) {
            $goal->area_id = null;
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
        }

        if (array_key_exists('projectId', $validated)) {
            $goal->project_id = null;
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
        }

        $goal->save();

        return $goal->load(['area', 'project']);
    }
}
