<?php

namespace Tests\Feature;

use Tests\TestCase;

class ResetPasswordTest extends TestCase
{
    public function test_reset_password_validates_required_fields(): void
    {
        $this->postJson('/api/reset-password', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'token', 'password']);
    }

    public function test_reset_password_rejects_malformed_input(): void
    {
        $this->postJson('/api/reset-password', [
            'email' => 'not-an-email',
            'token' => 'token',
            'password' => 'short',
            'password_confirmation' => 'different',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password']);
    }
}
