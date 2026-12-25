<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceBudget;
use App\Models\FinanceCategory;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateFinanceBudget
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): FinanceBudget
    {
        $validated = Validator::make($args, [
            'categoryId' => ['required', 'integer'],
            'limitAmount' => ['required', 'numeric', 'gt:0', 'max:999999999'],
            'period' => ['sometimes', 'nullable', Rule::in(['weekly', 'monthly', 'yearly'])],
            'alertThreshold' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:100'],
            'carryOver' => ['sometimes', 'boolean'],
            'startsOn' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
        ])->validate();

        $category = FinanceCategory::query()
            ->where('id', $validated['categoryId'])
            ->where('user_id', $context->user()->id)
            ->first();
        if (! $category) {
            throw new \GraphQL\Error\Error('Category not found.');
        }

        $budget = new FinanceBudget([
            'category_id' => $category->id,
            'limit_amount' => round((float) $validated['limitAmount'], 2),
            'period' => $validated['period'] ?? 'monthly',
            'alert_threshold' => (int) ($validated['alertThreshold'] ?? 85),
            'carry_over' => $validated['carryOver'] ?? false,
            'starts_on' => isset($validated['startsOn'])
                ? Carbon::createFromFormat('Y-m-d', $validated['startsOn'])->format('Y-m-d')
                : now()->format('Y-m-d'),
        ]);
        $budget->user()->associate($context->user());
        $budget->save();

        return $budget->load('category');
    }
}
