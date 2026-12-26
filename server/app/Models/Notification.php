<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class Notification extends Model
{
    use HasUuids, SoftDeletes;
    protected $fillable = ['type', 'title', 'body', 'read_at'];

    protected $hidden = ['user_id'];

    protected function casts(): array
    {
        return [
            'read_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function record(User $user, string $type, string $title, string $body): self
    {
        return $user->notifications()->create([
            'type' => $type,
            'title' => $title,
            'body' => $body,
        ]);
    }

    protected static function booted(): void
    {
        static::creating(function (Notification $notification) {
            if (is_null($notification->user_id) && auth('sanctum')->check()) {
                $notification->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });

        static::addGlobalScope('latest', function ($query) {
            $query->orderByDesc('created_at');
        });
    }

    public function getReadAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }

    public function getCreatedAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }

    public function getUpdatedAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }
}
