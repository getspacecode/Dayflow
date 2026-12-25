<?php

namespace App\GraphQL\Mutations;

use App\Models\Note;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteNote
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $note = Note::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $note) {
            throw new Error('Note not found.');
        }

        $note->delete();

        return true;
    }
}
