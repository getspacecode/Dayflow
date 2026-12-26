<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class Goal extends Model
{
    use HasUuids, SoftDeletes;
    protected $fillable = [
        'title',
        'measure_type',
        'target_value',
        'start_value',
        'current_value',
        'unit',
        'note',
        'deadline',
        'area_id',
        'project_id',
    ];

    protected $hidden = ['user_id'];

    protected function casts(): array
    {
        return [
            'target_value' => 'float',
            'start_value' => 'float',
            'current_value' => 'float',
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

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    protected static function booted(): void
    {
        static::creating(function (Goal $goal) {
            if (is_null($goal->user_id) && auth('sanctum')->check()) {
                $goal->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
    }

    public function getDeadlineAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->format('Y-m-d');
    }
}
