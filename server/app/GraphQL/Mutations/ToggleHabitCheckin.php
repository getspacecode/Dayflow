<?php

namespace App\GraphQL\Mutations;

use App\Models\Habit;
use App\Models\Notification;
use GraphQL\Error\Error;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class ToggleHabitCheckin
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
            'date' => ['required', 'date_format:Y-m-d'],
        ])->validate();

        $date = $validated['date'];
        $parsed = Carbon::createFromFormat('Y-m-d', $date)->startOfDay();
        if ($parsed->greaterThan(today())) {
            throw ValidationException::withMessages([
                'date' => 'Check-ins cannot be in the future.',
            ]);
        }

        $existing = $habit->checkins()->where('date', $date)->first();
        if ($existing) {
            $existing->delete();
        } else {
            $habit->checkins()->create(['date' => $date]);
            Notification::record($context->user(), 'habit', 'Habit checked in', $habit->title);
        }

        return $habit->load(['area', 'checkins']);
    }
}
