<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use App\Models\Notification;
use App\Models\Project;
use App\Models\Task;
use GraphQL\Error\Error;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateTask
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Task
    {
        $validated = Validator::make($args, [
            'title' => ['required', 'string', 'max:255'],
            'note' => ['nullable', 'string', 'max:255'],
            'dueAt' => ['required', 'date'],
            'priority' => ['sometimes', 'integer', 'between:0,3'],
            'projectId' => [
                'nullable',
                'uuid',
                Rule::exists('projects', 'id')->where(
                    fn($query) => $query->where('user_id', $context->user()->id)
                ),
            ],
            'areaId' => [
                'required_without:projectId',
                'nullable',
                'integer',
                Rule::exists('areas', 'id')->where(
                    fn($query) => $query->where('user_id', $context->user()->id)
                ),
            ],
            'reminder' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'repeat' => [
                'sometimes',
                'nullable',
                Rule::in(['never', 'daily', 'weekly', 'biweekly', 'monthly', 'yearly']),
            ],
            'completed' => ['sometimes', 'boolean'],
            'tags' => ['sometimes', 'array'],
            'tags.*' => [
                'integer',
                Rule::exists('tags', 'id')->where(
                    fn($query) => $query->where('user_id', $context->user()->id)
                ),
            ],
        ])->validate();

        try {
            $project = null;
            $areaId = $validated['areaId'] ?? null;

            if (! empty($validated['projectId'])) {
                $project = Project::findOrFail($validated['projectId']);
                $areaId = $project->area_id;
            }

            $area = Area::findOrFail($areaId);

            $task = new Task([
                'title' => $validated['title'],
                'note' => $validated['note'] ?? null,
                'due_at' => $validated['dueAt'],
                'priority' => $validated['priority'] ?? 0,
                'reminder' => $validated['reminder'] ?? 0,
                'repeat' => $validated['repeat'] ?? 'never',
                'completed' => $validated['completed'] ?? false,
            ]);

            $task->area()->associate($area);
            $task->user()->associate($context->user());

            if ($project !== null) {
                $task->project()->associate($project);
            }

            $task->save();

            if (! empty($validated['tags'])) {
                $task->tags()->sync($validated['tags']);
            }

            Notification::record($context->user(), 'task', 'Task created', $task->title);

            return $task->load('tags');
        } catch (ModelNotFoundException) {
            throw new Error('Project or area not found.');
        }
    }
}
