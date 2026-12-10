<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @mixin IdeHelperProject
 */
class Project extends Model
{
    use HasUuids;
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
}
