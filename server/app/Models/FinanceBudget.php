<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class FinanceBudget extends Model
{
    use HasUuids, SoftDeletes;
    protected $table = 'finance_budgets';

    protected $fillable = [
        'category_id',
        'limit_amount',
        'period',
        'alert_threshold',
        'carry_over',
        'starts_on',
    ];

    protected $hidden = ['user_id'];

    protected function casts(): array
    {
        return [
            'limit_amount' => 'float',
            'alert_threshold' => 'integer',
            'carry_over' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(FinanceCategory::class, 'category_id');
    }

    protected static function booted(): void
    {
        static::creating(function (FinanceBudget $budget) {
            if (is_null($budget->user_id) && auth('sanctum')->check()) {
                $budget->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
    }

    public function getStartsOnAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->format('Y-m-d');
    }
}
