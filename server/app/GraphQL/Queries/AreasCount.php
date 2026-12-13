<?php

namespace App\GraphQL\Queries;

use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class AreasCount
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): int
    {
        return $context->user()->areas()->count();
    }
}
