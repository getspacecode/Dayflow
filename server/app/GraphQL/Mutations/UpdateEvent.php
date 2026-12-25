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

class UpdateEvent
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Event
    {
        $event = Event::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $event) {
            throw new Error('Event not found.');
        }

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

        $event->fill([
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

        $projectId = $validated['projectId'] ?? null;
        $areaId = $validated['areaId'] ?? null;

        if ($projectId) {
            $project = Project::query()
                ->where('id', $projectId)
                ->where('user_id', $context->user()->id)
                ->firstOrFail();
            $event->project()->associate($project);
            $event->area_id = $areaId ?: $project->area_id;
        } else {
            $event->project_id = null;
            $event->area_id = $areaId;
        }

        $event->save();

        if (array_key_exists('attendees', $args)) {
            $names = collect($validated['attendees'] ?? [])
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

        Notification::record($context->user(), 'event', 'Event updated', $event->title);

        return $event->load(['attendees', 'project', 'area']);
    }
}
