<?php

namespace App\GraphQL\Mutations;

use App\Models\Task;
use Arr;
use Error;
use Validator;

class CompleteTask
{
    public function __invoke(mixed $root, array $args)
    {
        $id = $args['id'];
        $task = Task::find($id);
        if (! $task) {
            throw new Error('That task doesnt exist');
        }
        $data = array_filter(Arr::only($args, ['id', 'completed']), fn($value) => $value !== null);
        $validated = Validator::make($data, [
            'completed' => 'boolean|required',
            'id' => 'integer|required'
        ])->validate();
        $task->update($validated);
        return true;
    }
}
