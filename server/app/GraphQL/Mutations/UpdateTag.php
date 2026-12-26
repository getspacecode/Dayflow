<?php

namespace App\GraphQL\Mutations;

use App\Models\Tag;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateTag
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Tag
    {
        $tag = Tag::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $tag) {
            throw new Error('Tag not found.');
        }

        $validated = Validator::make($args, [
            'name' => [
                'required',
                'string',
                'max:20',
                Rule::unique('tags', 'name')
                    ->where(
                        fn ($query) => $query
                            ->where('user_id', $context->user()->id)
                            ->whereNull('deleted_at')
                    )
                    ->ignore($tag->id),
            ],
        ])->validate();

        $tag->name = trim($validated['name']);
        $tag->save();

        return $tag;
    }
}
