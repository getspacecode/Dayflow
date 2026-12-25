<?php

namespace App\GraphQL\Mutations;

use App\Models\Tag;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteTag
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $tag = Tag::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $tag) {
            throw new Error('Tag not found.');
        }

        $tag->delete();

        return true;
    }
}
