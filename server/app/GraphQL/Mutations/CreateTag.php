<?php

namespace App\GraphQL\Mutations;

use App\Models\Tag;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateTag
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Tag
    {
        $validated = Validator::make($args, [
            'name' => [
                'required',
                'string',
                'max:20',
                Rule::unique('tags', 'name')->where(
                    fn ($query) => $query
                        ->where('user_id', $context->user()->id)
                        ->whereNull('deleted_at')
                ),
            ],
        ])->validate();

        return $context->user()->tags()->create($validated);
    }
}
