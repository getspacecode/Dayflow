<?php

namespace App\GraphQL\Queries;

use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DashboardStats
{
    public function __invoke($_, array $args, GraphQLContext $context): array
    {
        $user = $context->user();

        return [
            'areasCount' => $user->areas()->count(),
            'projectsCount' => $user->projects()->count(),
            'tagsCount' => $user->tags()->count(),
            'goalsCount' => $user->goals()->count(),
        ];
    }
}
