<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class FinanceBill extends Model
{
    use HasUuids, SoftDeletes;
    protected $table = 'finance_bills';

    protected $fillable = [
        'name',
        'amount',
        'category_id',
        'account_id',
        'repeat',
        'next_due',
        'reminder_days',
    ];

    protected $hidden = ['user_id'];

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'reminder_days' => 'integer',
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

    public function account(): BelongsTo
    {
        return $this->belongsTo(FinanceAccount::class, 'account_id');
    }

    protected static function booted(): void
    {
        static::creating(function (FinanceBill $bill) {
            if (is_null($bill->user_id) && auth('sanctum')->check()) {
                $bill->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
    }

    public function getNextDueAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->format('Y-m-d');
    }
}
