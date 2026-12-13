<?php

namespace App\GraphQL\Queries;

use App\Models\User;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class Me
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): ?User
    {
        return $context->user();
    }
}
