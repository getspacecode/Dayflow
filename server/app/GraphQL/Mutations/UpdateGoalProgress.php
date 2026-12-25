<?php

namespace App\GraphQL\Mutations;

use App\Models\Goal;
use App\Models\Notification;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateGoalProgress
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

        $validated = Validator::make(array_merge($args, [
            'goalTarget' => $goal->target_value,
        ]), [
            'currentValue' => ['required', 'numeric', 'min:0', 'lte:goalTarget'],
            'note' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ])->validate();

        $goal->current_value = (float) $validated['currentValue'];
        if (array_key_exists('note', $validated)) {
            $goal->note = $validated['note'];
        }
        $goal->save();
        Notification::record($context->user(), 'goal', 'Goal progress updated', $goal->title);

        return $goal->load(['area', 'project']);
    }
}
