<?php

namespace App\GraphQL\Mutations;

use App\Models\Habit;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteHabit
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $habit = Habit::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $habit) {
            throw new Error('Habit not found.');
        }

        $habit->delete();

        return true;
    }
}
