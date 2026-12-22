<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use App\Models\Habit;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateHabit
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Habit
    {
        $habit = Habit::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $habit) {
            throw new Error('Habit not found.');
        }

        $validated = Validator::make($args, [
            'title' => ['required', 'string', 'max:255'],
            'icon' => ['sometimes', 'nullable', 'string', 'max:255'],
            'frequency' => ['sometimes', 'nullable', Rule::in(['daily', 'weekly'])],
            'targetDays' => ['sometimes', 'array', 'max:7'],
            'targetDays.*' => ['integer', 'between:0,6'],
            'reminderTime' => ['sometimes', 'nullable', 'date_format:H:i'],
            'areaId' => [
                'nullable',
                'integer',
                Rule::exists('areas', 'id')->where(
                    fn ($query) => $query->where('user_id', $context->user()->id)
                ),
            ],
        ])->validate();

        $habit->fill([
            'title' => $validated['title'],
            'icon' => $validated['icon'] ?? $habit->icon,
            'frequency' => $validated['frequency'] ?? $habit->frequency,
            'reminder_time' => array_key_exists('reminderTime', $validated)
                ? $validated['reminderTime']
                : $habit->reminder_time,
        ]);

        if (array_key_exists('targetDays', $validated)) {
            $days = array_values(array_unique(array_map('intval', $validated['targetDays'] ?? [])));
            sort($days);
            $habit->target_days = $days;
        }

        $habit->area_id = null;
        if (! empty($validated['areaId'])) {
            $area = Area::query()
                ->where('id', $validated['areaId'])
                ->where('user_id', $context->user()->id)
                ->first();

            if (! $area) {
                throw new Error('Area not found.');
            }
            $habit->area()->associate($area);
        }

        $habit->save();

        return $habit->load(['area', 'checkins']);
    }
}
