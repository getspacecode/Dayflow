<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FinanceCategory extends Model
{
    use HasUuids, SoftDeletes;
    protected $table = 'finance_categories';

    protected $fillable = ['name', 'type', 'icon', 'color'];

    protected $hidden = ['user_id'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(FinanceTransaction::class, 'category_id');
    }

    public function budgets(): HasMany
    {
        return $this->hasMany(FinanceBudget::class, 'category_id');
    }

    public function bills(): HasMany
    {
        return $this->hasMany(FinanceBill::class, 'category_id');
    }

    protected static function booted(): void
    {
        static::creating(function (FinanceCategory $category) {
            if (is_null($category->user_id) && auth('sanctum')->check()) {
                $category->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
    }
}
