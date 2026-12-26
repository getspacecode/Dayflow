<?php

namespace App\Support;

use App\Models\FinanceAccount;
use App\Models\FinanceCategory;
use App\Models\User;
use Illuminate\Support\Str;

class FinanceDefaults
{
    public static function categories(): array
    {
        return [
            ['name' => 'Home', 'type' => 'expense', 'icon' => 'home', 'color' => '#F59E0B'],
            ['name' => 'Groceries', 'type' => 'expense', 'icon' => 'shopping-cart', 'color' => '#10B981'],
            ['name' => 'Eating out', 'type' => 'expense', 'icon' => 'utensils', 'color' => '#EC4899'],
            ['name' => 'Transport', 'type' => 'expense', 'icon' => 'bus', 'color' => '#06B6D4'],
            ['name' => 'Fun', 'type' => 'expense', 'icon' => 'ticket', 'color' => '#8B5CF6'],
            ['name' => 'Health', 'type' => 'expense', 'icon' => 'heart-pulse', 'color' => '#EF4444'],
            ['name' => 'Bills', 'type' => 'expense', 'icon' => 'receipt', 'color' => '#6366F1'],
            ['name' => 'Other', 'type' => 'expense', 'icon' => 'more-horizontal', 'color' => '#9CA3AF'],
            ['name' => 'Salary', 'type' => 'income', 'icon' => 'briefcase', 'color' => '#84CC16'],
            ['name' => 'Freelance', 'type' => 'income', 'icon' => 'briefcase', 'color' => '#10B981'],
            ['name' => 'Gifts', 'type' => 'income', 'icon' => 'gift', 'color' => '#EC4899'],
            ['name' => 'Other', 'type' => 'income', 'icon' => 'more-horizontal', 'color' => '#9CA3AF'],
        ];
    }

    public static function seed(User $user): void
    {
        if ($user->financeCategories()->count() === 0) {
            $now = now();
            $rows = array_map(fn (array $category) => [
                'id' => Str::uuid()->toString(),
                'user_id' => $user->id,
                ...$category,
                'created_at' => $now,
                'updated_at' => $now,
            ], self::categories());

            FinanceCategory::withoutGlobalScopes()->insert($rows);
        }
        if ($user->financeAccounts()->count() === 0) {
            $account = new FinanceAccount([
                'name' => 'Cash',
                'type' => 'cash',
                'starting_balance' => 0,
                'color' => '#F59E0B',
                'currency' => 'EUR',
                'include_in_total' => true,
            ]);
            $account->user_id = $user->id;
            $account->save();
        }
    }
}
