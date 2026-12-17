<?php

namespace App\GraphQL\Mutations;

use App\Models\Task;
use Error;

class DeleteTask
{
    public function __invoke(mixed $root, array $args)
    {
        $task = Task::find($args["id"]);
        if (! $task) {
            throw new Error("Task not found");
        }
        $task->delete();
        return true;
    }
}
