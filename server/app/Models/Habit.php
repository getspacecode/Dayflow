<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class Habit extends Model
{
    use HasUuids, SoftDeletes;
    protected $fillable = [
        'title',
        'icon',
        'frequency',
        'target_days',
        'reminder_time',
        'area_id',
    ];

    protected $hidden = ['user_id'];

    protected function casts(): array
    {
        return [
            'target_days' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function area(): BelongsTo
    {
        return $this->belongsTo(Area::class);
    }

    public function checkins(): HasMany
    {
        return $this->hasMany(HabitCheckin::class)->orderBy('date');
    }

    protected static function booted(): void
    {
        static::creating(function (Habit $habit) {
            if (is_null($habit->user_id) && auth('sanctum')->check()) {
                $habit->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
    }

    public function getReminderTimeAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->format('H:i');
    }
}
