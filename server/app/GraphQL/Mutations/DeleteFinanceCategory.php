<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceBill;
use App\Models\FinanceBudget;
use App\Models\FinanceCategory;
use App\Models\FinanceTransaction;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteFinanceCategory
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $category = FinanceCategory::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $category) {
            throw new Error('Category not found.');
        }

        if (strtolower($category->name) === 'other') {
            throw new Error('The Other category cannot be deleted.');
        }

        $fallback = FinanceCategory::query()
            ->where('user_id', $context->user()->id)
            ->where('type', $category->type)
            ->where('name', 'Other')
            ->where('id', '!=', $category->id)
            ->first();

        if (! $fallback) {
            $fallback = FinanceCategory::create([
                'name' => 'Other',
                'type' => $category->type,
                'icon' => 'more-horizontal',
                'color' => '#9CA3AF',
            ]);
        }

        FinanceTransaction::query()
            ->where('category_id', $category->id)
            ->update(['category_id' => $fallback->id]);
        FinanceBill::query()
            ->where('category_id', $category->id)
            ->update(['category_id' => $fallback->id]);
        FinanceBudget::query()
            ->where('category_id', $category->id)
            ->delete();

        $category->delete();

        return true;
    }
}
