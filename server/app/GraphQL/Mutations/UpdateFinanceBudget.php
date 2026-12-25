<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceBudget;
use App\Models\FinanceCategory;
use GraphQL\Error\Error;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateFinanceBudget
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): FinanceBudget
    {
        $budget = FinanceBudget::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $budget) {
            throw new Error('Budget not found.');
        }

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
            throw new Error('Category not found.');
        }

        $budget->fill([
            'category_id' => $category->id,
            'limit_amount' => round((float) $validated['limitAmount'], 2),
            'period' => $validated['period'] ?? $budget->period,
            'alert_threshold' => (int) ($validated['alertThreshold'] ?? $budget->alert_threshold),
            'carry_over' => $validated['carryOver'] ?? $budget->carry_over,
            'starts_on' => array_key_exists('startsOn', $validated) && $validated['startsOn']
                ? Carbon::createFromFormat('Y-m-d', $validated['startsOn'])->format('Y-m-d')
                : $budget->starts_on,
        ]);
        $budget->save();

        return $budget->load('category');
    }
}
