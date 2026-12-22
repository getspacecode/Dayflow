<?php

namespace App\GraphQL\Mutations;

use App\Models\Task;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class SetTaskNotificationId
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Task
    {
        $validated = Validator::make($args, [
            'id' => ['required', 'integer'],
            'notificationId' => ['nullable', 'string', 'max:255'],
        ])->validate();

        $task = Task::query()
            ->where('id', $validated['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $task) {
            throw new Error('That task doesn\'t exist');
        }

        $task->notification_id = $validated['notificationId'] ?? null;
        $task->save();

        return $task;
    }
}
