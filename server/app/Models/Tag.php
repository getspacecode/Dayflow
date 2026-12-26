<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Tag extends Model
{
    use HasUuids, SoftDeletes;
    protected $fillable = ['name'];
    public function tasks(): BelongsToMany
    {
        return $this->belongsToMany(Task::class, 'tag_task', 'tags_id', 'task_id');
    }
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    protected static function booted()
    {
        static::creating(function ($tag) {
            if (is_null($tag->user_id) && auth('sanctum')->check()) {
                $tag->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->where('user_id', auth('sanctum')->id());
            }
        });
    }
}
