<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteArea
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $area = Area::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $area) {
            throw new Error('Area not found.');
        }

        $area->delete();

        return true;
    }
}
