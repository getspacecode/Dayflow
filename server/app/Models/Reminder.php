<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class Reminder extends Model
{
    use HasUuids, SoftDeletes;
    protected $fillable = [
        'title',
        'note',
        'remind_at',
        'repeat',
        'completed',
        'completed_at',
        'project_id',
        'bill_id',
    ];

    protected $hidden = ['user_id'];

    protected function casts(): array
    {
        return [
            'completed' => 'boolean',
            'remind_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    protected static function booted(): void
    {
        static::creating(function (Reminder $reminder) {
            if (is_null($reminder->user_id) && auth('sanctum')->check()) {
                $reminder->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
    }

    public function getRemindAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }

    public function getCompletedAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }
}
