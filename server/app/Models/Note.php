<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Note extends Model
{
    use HasUuids, SoftDeletes;
    protected $fillable = ['title', 'content', 'area_id'];

    protected $hidden = ['user_id'];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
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

    protected static function booted(): void
    {
        static::creating(function (Note $note) {
            if (is_null($note->user_id) && auth('sanctum')->check()) {
                $note->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
    }

    public function getCreatedAtAttribute($value): ?string
    {
        return $value === null ? null : \Illuminate\Support\Carbon::parse($value)->toIso8601String();
    }

    public function getUpdatedAtAttribute($value): ?string
    {
        return $value === null ? null : \Illuminate\Support\Carbon::parse($value)->toIso8601String();
    }
}
