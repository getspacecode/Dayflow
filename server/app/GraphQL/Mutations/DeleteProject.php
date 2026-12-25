<?php

namespace App\GraphQL\Mutations;

use App\Models\Project;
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

        $project->delete();

        return true;
    }
}
