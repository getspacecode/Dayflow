<?php

namespace App\GraphQL\Mutations;

use App\Models\Notification;
use App\Models\Task;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CompleteTask
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $task = Task::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $task) {
            throw new Error('That task doesnt exist');
        }

        $task->completed = (bool) $args['completed'];
        $task->save();

        if ($task->completed) {
            Notification::record($context->user(), 'task', 'Task completed', $task->title);
        }

        return true;
    }
}
