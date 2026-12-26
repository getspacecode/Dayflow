<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FinanceAccount extends Model
{
    use HasUuids, SoftDeletes;
    protected $table = 'finance_accounts';

    protected $fillable = [
        'name',
        'type',
        'starting_balance',
        'color',
        'currency',
        'include_in_total',
    ];

    protected $hidden = ['user_id'];

    protected $appends = ['balance'];

    protected function casts(): array
    {
        return [
            'starting_balance' => 'float',
            'include_in_total' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(FinanceTransaction::class, 'account_id');
    }

    public function getBalanceAttribute(): float
    {
        $income = FinanceTransaction::query()
            ->where('account_id', $this->id)
            ->where('type', 'income')
            ->sum('amount');
        $expense = FinanceTransaction::query()
            ->where('account_id', $this->id)
            ->where('type', 'expense')
            ->sum('amount');
        $transfersIn = FinanceTransaction::query()
            ->where('to_account_id', $this->id)
            ->where('type', 'transfer')
            ->sum('amount');
        $transfersOut = FinanceTransaction::query()
            ->where('from_account_id', $this->id)
            ->where('type', 'transfer')
            ->sum('amount');

        return round($this->starting_balance + $income - $expense + $transfersIn - $transfersOut, 2);
    }

    protected static function booted(): void
    {
        static::creating(function (FinanceAccount $account) {
            if (is_null($account->user_id) && auth('sanctum')->check()) {
                $account->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
    }
}
