<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class Event extends Model
{
    use HasUuids, SoftDeletes;
    protected $fillable = [
        'title',
        'note',
        'date',
        'start_time',
        'end_time',
        'all_day',
        'location',
        'remember',
        'repeat',
        'notification_id',
        'project_id',
        'area_id',
    ];

    protected $hidden = ['user_id'];

    protected function casts(): array
    {
        return [
            'all_day' => 'boolean',
            'remember' => 'integer',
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

    public function area(): BelongsTo
    {
        return $this->belongsTo(Area::class);
    }

    public function attendees(): HasMany
    {
        return $this->hasMany(EventAttendee::class);
    }

    protected static function booted()
    {
        static::creating(function ($event) {
            if (is_null($event->user_id) && auth('sanctum')->check()) {
                $event->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->where('user_id', auth('sanctum')->id());
            }
        });
    }

    public function getDateAttribute($value): ?string
    {
        return $value ? Carbon::parse($value)->toDateString() : null;
    }

    public function getStartTimeAttribute($value): ?string
    {
        return $value ? Carbon::parse($value)->format('H:i') : null;
    }

    public function getEndTimeAttribute($value): ?string
    {
        return $value ? Carbon::parse($value)->format('H:i') : null;
    }
}
