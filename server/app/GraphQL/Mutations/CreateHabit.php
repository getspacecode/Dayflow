<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use App\Models\Habit;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateHabit
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Habit
    {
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

        $habit = new Habit([
            'title' => $validated['title'],
            'icon' => $validated['icon'] ?? 'target',
            'frequency' => $validated['frequency'] ?? 'daily',
            'target_days' => $this->targetDays($validated['targetDays'] ?? [0, 1, 2, 3, 4, 5, 6]),
            'reminder_time' => $validated['reminderTime'] ?? null,
        ]);

        $habit->user()->associate($context->user());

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

    private function targetDays(array $days): array
    {
        $days = array_values(array_unique(array_map('intval', $days)));
        sort($days);
        return $days;
    }
}
