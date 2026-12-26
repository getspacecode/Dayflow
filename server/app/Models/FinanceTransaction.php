<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class FinanceTransaction extends Model
{
    use HasUuids, SoftDeletes;
    protected $table = 'finance_transactions';

    protected $fillable = [
        'type',
        'title',
        'amount',
        'note',
        'occurred_at',
        'repeat',
        'category_id',
        'account_id',
        'from_account_id',
        'to_account_id',
    ];

    protected $hidden = ['user_id'];

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'occurred_at' => 'datetime',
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

    public function fromAccount(): BelongsTo
    {
        return $this->belongsTo(FinanceAccount::class, 'from_account_id');
    }

    public function toAccount(): BelongsTo
    {
        return $this->belongsTo(FinanceAccount::class, 'to_account_id');
    }

    protected static function booted(): void
    {
        static::creating(function (FinanceTransaction $transaction) {
            if (is_null($transaction->user_id) && auth('sanctum')->check()) {
                $transaction->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
    }

    public function getOccurredAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }

    public function getCreatedAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }
}
