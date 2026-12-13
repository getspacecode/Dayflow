<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use GraphQL\Error\Error;

class DeleteArea
{
    public function __invoke(mixed $root, array $args): bool
    {
        $area = Area::find($args['id']);

        if (! $area) {
            throw new Error('Area not found.');
        }

        $area->delete();

        return true;
    }
}
