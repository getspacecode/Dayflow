<?php

namespace App\GraphQL\Mutations;

use App\Models\Event;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteEvent
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $event = Event::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $event) {
            throw new Error('Event not found.');
        }

        $event->delete();

        return true;
    }
}
