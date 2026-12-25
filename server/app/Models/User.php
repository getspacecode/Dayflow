<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\HasApiTokens;
use Laravel\Sanctum\NewAccessToken;

/**
 * @mixin Builder<User>
 * @method static Builder<User> query()
 * @method static Builder<User> where(string|array|\Closure $column, mixed $operator = null, mixed $value = null, string $boolean = 'and')
 * @method static User|null find(mixed $id, array|string $columns = ['*'])
 * @method static User findOrFail(mixed $id, array|string $columns = ['*'])
 * @method static User|null first(array|string $columns = ['*'])
 * @method static User create(array $attributes = [])
 * @method static Builder<User> orderBy(string $column, string $direction = 'asc')
 * @method NewAccessToken createToken(string $name, array $abilities = ['*'], ?\DateTimeInterface $expiresAt = null)
 * @mixin IdeHelperUser
 */
#[Fillable(['name', 'email', 'password', 'profile_photo_path'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, HasApiTokens, HasUuids;

    protected $fillable = [
        'name',
        'email',
        'password',
        'profile_photo_path',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];
    public function areas(): HasMany
    {
        return $this->hasMany(Area::class, 'user_id');
    }
    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }
    public function tags(): HasMany
    {
        return $this->hasMany(Tag::class);
    }
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }
    public function events(): HasMany
    {
        return $this->hasMany(Event::class);
    }
    public function goals(): HasMany
    {
        return $this->hasMany(Goal::class);
    }
    public function notes(): HasMany
    {
        return $this->hasMany(Note::class);
    }
    public function financeAccounts(): HasMany
    {
        return $this->hasMany(FinanceAccount::class);
    }
    public function financeCategories(): HasMany
    {
        return $this->hasMany(FinanceCategory::class);
    }
    public function financeTransactions(): HasMany
    {
        return $this->hasMany(FinanceTransaction::class);
    }
    public function financeBudgets(): HasMany
    {
        return $this->hasMany(FinanceBudget::class);
    }
    public function financeBills(): HasMany
    {
        return $this->hasMany(FinanceBill::class);
    }
    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class);
    }
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function getEmailVerifiedAtAttribute($value): ?string
    {
        return $value === null ? null : \Illuminate\Support\Carbon::parse($value)->toIso8601String();
    }

    public function getProfilePhotoUrlAttribute(): ?string
    {
        return $this->profile_photo_path
            ? Storage::disk('s3')->url($this->profile_photo_path)
            : null;
    }
}
