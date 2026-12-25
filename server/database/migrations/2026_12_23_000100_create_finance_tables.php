<?php

use App\Models\User;
use App\Support\FinanceDefaults;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('finance_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('type')->default('card');
            $table->decimal('starting_balance', 12, 2)->default(0);
            $table->string('color')->default('#6366F1');
            $table->string('currency')->default('EUR');
            $table->boolean('include_in_total')->default(true);
            $table->timestamps();
        });

        Schema::create('finance_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('type')->default('expense');
            $table->string('icon')->default('more-horizontal');
            $table->string('color')->default('#9CA3AF');
            $table->timestamps();
        });

        Schema::create('finance_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('type')->default('expense');
            $table->string('title')->default('');
            $table->decimal('amount', 12, 2);
            $table->text('note')->nullable();
            $table->timestamp('occurred_at');
            $table->string('repeat')->default('never');
            $table->foreignId('category_id')->nullable()->constrained('finance_categories')->nullOnDelete();
            $table->foreignId('account_id')->nullable()->constrained('finance_accounts')->nullOnDelete();
            $table->foreignId('from_account_id')->nullable()->constrained('finance_accounts')->nullOnDelete();
            $table->foreignId('to_account_id')->nullable()->constrained('finance_accounts')->nullOnDelete();
            $table->timestamps();

            $table->index(['user_id', 'occurred_at']);
        });

        Schema::create('finance_budgets', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->constrained('finance_categories')->cascadeOnDelete();
            $table->decimal('limit_amount', 12, 2);
            $table->string('period')->default('monthly');
            $table->integer('alert_threshold')->default(85);
            $table->boolean('carry_over')->default(false);
            $table->date('starts_on')->nullable();
            $table->timestamps();
        });

        Schema::create('finance_bills', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->decimal('amount', 12, 2);
            $table->foreignId('category_id')->nullable()->constrained('finance_categories')->nullOnDelete();
            $table->foreignId('account_id')->nullable()->constrained('finance_accounts')->nullOnDelete();
            $table->string('repeat')->default('monthly');
            $table->date('next_due');
            $table->integer('reminder_days')->default(1);
            $table->timestamps();

            $table->index(['user_id', 'next_due']);
        });

        User::query()->each(fn (User $user) => FinanceDefaults::seed($user));
    }

    public function down(): void
    {
        Schema::dropIfExists('finance_bills');
        Schema::dropIfExists('finance_budgets');
        Schema::dropIfExists('finance_transactions');
        Schema::dropIfExists('finance_categories');
        Schema::dropIfExists('finance_accounts');
    }
};
