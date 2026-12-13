<?php

namespace App\GraphQL\Queries;

use App\Models\Tag;
use Illuminate\Database\Eloquent\Collection;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class Tags
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Collection
    {
        return $context->user()->tags()->latest()->get();
    }
}
