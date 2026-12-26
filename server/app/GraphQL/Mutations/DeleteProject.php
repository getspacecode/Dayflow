<?php

namespace App\GraphQL\Mutations;

use App\Models\Event;
use App\Models\Goal;
use App\Models\Project;
use App\Models\Reminder;
use App\Models\Task;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteProject
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $project = Project::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $project) {
            throw new Error('Project not found.');
        }

        Task::query()->where('project_id', $project->id)->delete();
        Event::query()->where('project_id', $project->id)->delete();
        Reminder::query()->where('project_id', $project->id)->update(['project_id' => null]);
        Goal::query()->where('project_id', $project->id)->update(['project_id' => null]);
        $project->delete();

        return true;
    }
}
