<?php

namespace App\GraphQL\Mutations;

use App\Models\Task;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteTask
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $task = Task::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $task) {
            throw new Error('Task not found.');
        }

        $task->delete();

        return true;
    }
}
