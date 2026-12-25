<?php

namespace App\GraphQL\Mutations;

use App\Models\Notification;
use App\Models\Project;
use App\Models\Reminder;
use GraphQL\Error\Error;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateReminder
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Reminder
    {
        $validated = Validator::make($args, [
            'title' => ['required', 'string', 'max:255'],
            'note' => ['nullable', 'string', 'max:5000'],
            'remindAt' => ['required', 'date'],
            'repeat' => [
                'sometimes',
                'nullable',
                Rule::in(['never', 'daily', 'weekdays', 'weekly', 'biweekly', 'monthly', 'yearly']),
            ],
            'projectId' => [
                'nullable',
                'uuid',
                Rule::exists('projects', 'id')->where(
                    fn ($query) => $query->where('user_id', $context->user()->id)
                ),
            ],
        ])->validate();

        $reminder = new Reminder([
            'title' => $validated['title'],
            'note' => $validated['note'] ?? null,
            'remind_at' => Carbon::parse($validated['remindAt']),
            'repeat' => $validated['repeat'] ?? 'never',
            'completed' => false,
            'completed_at' => null,
        ]);

        $reminder->user()->associate($context->user());

        if (! empty($validated['projectId'])) {
            $project = Project::query()
                ->where('id', $validated['projectId'])
                ->where('user_id', $context->user()->id)
                ->first();

            if (! $project) {
                throw new Error('Project not found.');
            }
            $reminder->project()->associate($project);
        }

        $reminder->save();
        Notification::record($context->user(), 'reminder', 'Reminder created', $reminder->title);

        return $reminder->load('project');
    }
}
