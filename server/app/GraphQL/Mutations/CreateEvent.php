<?php

namespace App\GraphQL\Mutations;

use App\Models\Event;
use App\Models\Notification;
use App\Models\Project;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateEvent
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Event
    {
        $validated = $this->validate($args, $context);

        $event = new Event([
            'title' => $validated['title'],
            'note' => $validated['note'] ?? null,
            'date' => $validated['date'],
            'start_time' => $validated['startTime'],
            'end_time' => $validated['endTime'],
            'all_day' => $validated['allDay'] ?? false,
            'location' => $validated['location'] ?? null,
            'remember' => $validated['reminder'] ?? 0,
            'repeat' => $validated['repeat'] ?? 'never',
        ]);

        $event->user()->associate($context->user());

        if (! empty($validated['projectId'])) {
            $project = Project::query()
                ->where('id', $validated['projectId'])
                ->where('user_id', $context->user()->id)
                ->firstOrFail();
            $event->project()->associate($project);
            if (empty($validated['areaId'])) {
                $event->area()->associate($project->area_id);
            }
        }

        if (! empty($validated['areaId'])) {
            $event->area_id = $validated['areaId'];
        }

        $event->save();
        $this->replaceAttendees($event, $validated['attendees'] ?? []);
        Notification::record($context->user(), 'event', 'Event created', $event->title);

        return $event->load(['attendees', 'project', 'area']);
    }

    protected function validate(array $args, GraphQLContext $context): array
    {
        $validated = Validator::make($args, [
            'title' => ['required', 'string', 'max:255'],
            'note' => ['nullable', 'string', 'max:5000'],
            'date' => ['required', 'date_format:Y-m-d'],
            'startTime' => ['required', 'date_format:H:i'],
            'endTime' => ['required', 'date_format:H:i'],
            'allDay' => ['sometimes', 'boolean'],
            'location' => ['nullable', 'string', 'max:255'],
            'reminder' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:10080'],
            'repeat' => [
                'sometimes',
                'nullable',
                Rule::in(['never', 'daily', 'weekdays', 'weekly', 'biweekly', 'monthly', 'yearly']),
            ],
            'attendees' => ['sometimes', 'array', 'max:50'],
            'attendees.*' => ['string', 'max:255'],
            'projectId' => [
                'nullable',
                'uuid',
                Rule::exists('projects', 'id')->where(
                    fn ($query) => $query->where('user_id', $context->user()->id)
                ),
            ],
            'areaId' => [
                'nullable',
                'integer',
                Rule::exists('areas', 'id')->where(
                    fn ($query) => $query->where('user_id', $context->user()->id)
                ),
            ],
        ])->validate();

        if ($validated['endTime'] <= $validated['startTime']) {
            throw ValidationException::withMessages([
                'endTime' => 'End time must be after start time.',
            ]);
        }

        if (! empty($validated['projectId']) && empty($validated['areaId'])) {
            $project = Project::query()
                ->where('id', $validated['projectId'])
                ->where('user_id', $context->user()->id)
                ->first();
            if (! $project) {
                throw new Error('Project not found.');
            }
        }

        return $validated;
    }

    protected function replaceAttendees(Event $event, array $attendees): void
    {
        $names = collect($attendees)
            ->map(fn ($name) => trim((string) $name))
            ->filter()
            ->unique()
            ->values();

        $event->attendees()->delete();
        if ($names->isNotEmpty()) {
            $event->attendees()->createMany(
                $names->map(fn ($name) => ['name' => $name])->all()
            );
        }
    }
}
