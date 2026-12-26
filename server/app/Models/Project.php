<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @mixin IdeHelperProject
 */
class Project extends Model
{
    use HasUuids, SoftDeletes;
    protected $fillable = [
        'title',
        'desc',
        'color',
        'icon',
        'status',
        'start_at',
        'due_at',
        'completed_at',
    ];

    protected $hidden = [
        'user_id',
        'area_id',
    ];
    protected function casts(): array
    {
        return [
            'start_at' => 'datetime',
            'due_at' => 'datetime',
            'completed_at' => 'datetime',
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
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function completedTasks(): HasMany
    {
        return $this->tasks()->where('completed', true);
    }

    protected static function booted()
    {
        static::creating(function ($project) {
            if (is_null($project->user_id) && auth('sanctum')->check()) {
                $project->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->where('user_id', auth('sanctum')->id());
            }
        });
    }

    public function getStartAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }

    public function getDueAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }

    public function getCompletedAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }

    public function getAreaNameAttribute(): string
    {
        return $this->area?->name ?? '';
    }
}
