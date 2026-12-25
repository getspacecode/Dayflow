<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceCategory;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateFinanceCategory
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): FinanceCategory
    {
        $category = FinanceCategory::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $category) {
            throw new Error('Category not found.');
        }

        $validated = Validator::make($args, [
            'name' => ['required', 'string', 'max:80'],
            'type' => ['sometimes', 'nullable', Rule::in(['expense', 'income'])],
            'icon' => ['sometimes', 'nullable', 'string', 'max:50'],
            'color' => ['sometimes', 'nullable', 'string', 'max:9'],
        ])->validate();

        $category->fill([
            'name' => trim($validated['name']),
            'type' => $validated['type'] ?? $category->type,
            'icon' => $validated['icon'] ?? $category->icon,
            'color' => $validated['color'] ?? $category->color,
        ]);
        $category->save();

        return $category;
    }
}
