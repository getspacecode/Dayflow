<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceCategory;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateFinanceCategory
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): FinanceCategory
    {
        $validated = Validator::make($args, [
            'name' => ['required', 'string', 'max:80'],
            'type' => ['sometimes', 'nullable', Rule::in(['expense', 'income'])],
            'icon' => ['sometimes', 'nullable', 'string', 'max:50'],
            'color' => ['sometimes', 'nullable', 'string', 'max:9'],
        ])->validate();

        $category = new FinanceCategory([
            'name' => trim($validated['name']),
            'type' => $validated['type'] ?? 'expense',
            'icon' => $validated['icon'] ?? 'more-horizontal',
            'color' => $validated['color'] ?? '#9CA3AF',
        ]);
        $category->user()->associate($context->user());
        $category->save();

        return $category;
    }
}
