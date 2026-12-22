<?php

namespace App\GraphQL\Mutations;

use App\Models\Goal;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteGoal
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $goal = Goal::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $goal) {
            throw new Error('Goal not found.');
        }

        $goal->delete();

        return true;
    }
}
