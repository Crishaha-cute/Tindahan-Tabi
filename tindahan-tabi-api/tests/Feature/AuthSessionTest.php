<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthSessionTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_an_account(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Maria Santos',
            'email' => 'maria@example.test',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
        ])
            ->assertCreated()
            ->assertJsonPath('message', 'Account created successfully.')
            ->assertJsonPath('user.email', 'maria@example.test');
    }

    public function test_logout_invalidates_the_authenticated_session(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('Password123'),
        ]);
        $this->withHeader('Referer', 'http://localhost:5173/login');

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'Password123',
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);

        $this->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('id', $user->id);

        $this->postJson('/api/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Logged out successfully.');

        Auth::forgetGuards();
        $this->getJson('/api/user')->assertUnauthorized();
        $this->getJson('/api/dashboard')->assertUnauthorized();
    }

    public function test_mobile_lan_frontend_can_authenticate_with_a_session(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('Password123'),
        ]);
        $this->withHeader('Origin', 'http://192.168.1.36:5173');

        $this->postJson('http://192.168.1.36:5173/api/login', [
            'email' => $user->email,
            'password' => 'Password123',
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);

        $this->getJson('http://192.168.1.36:5173/api/user')
            ->assertOk()
            ->assertJsonPath('id', $user->id);
    }

    public function test_authenticated_user_can_update_store_profile_and_password(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('Password123'),
        ]);
        $this->actingAs($user);

        $this->patchJson('/api/account/profile', [
            'name' => 'Maria Santos',
            'store_name' => 'Sari-Sari ni Maria',
            'store_phone' => '09171234567',
            'store_address' => 'Purok 3',
        ])
            ->assertOk()
            ->assertJsonPath('user.store_name', 'Sari-Sari ni Maria');

        $this->patchJson('/api/account/password', [
            'current_password' => 'Password123',
            'password' => 'NewPassword123',
            'password_confirmation' => 'NewPassword123',
        ])
            ->assertOk();

        $this->assertTrue(Hash::check('NewPassword123', $user->fresh()->password));
        $this->getJson('/api/user')->assertOk();
    }
}
