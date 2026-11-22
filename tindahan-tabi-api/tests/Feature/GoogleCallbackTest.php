<?php

namespace Tests\Feature;

use App\Models\User;
use GuzzleHttp\Client;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Psr7\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\GoogleProvider;
use Tests\TestCase;

class GoogleCallbackTest extends TestCase
{
    private MockHandler $google;

    private bool $transactionStarted = false;

    protected function setUp(): void
    {
        parent::setUp();

        $database = getenv('GOOGLE_CALLBACK_TEST_DATABASE');

        if (! $database) {
            $this->markTestSkipped(
                'Set GOOGLE_CALLBACK_TEST_DATABASE to a local MySQL database to run transactional OAuth tests.'
            );
        }

        config([
            'database.default' => 'mysql',
            'database.connections.mysql.database' => $database,
            'app.frontend_url' => 'http://localhost:5173',
        ]);

        DB::beginTransaction();
        $this->transactionStarted = true;
        $this->google = new MockHandler;

        Socialite::shouldReceive('driver')
            ->with('google')
            ->andReturnUsing(function (): GoogleProvider {
                $provider = new GoogleProvider(
                    app('request'),
                    'test-client-id',
                    'test-client-secret',
                    'http://localhost:8000/auth/google/callback'
                );

                return $provider->setHttpClient(new Client([
                    'handler' => HandlerStack::create($this->google),
                ]));
            });
    }

    protected function tearDown(): void
    {
        if ($this->transactionStarted) {
            DB::rollBack();
        }

        parent::tearDown();
    }

    public function test_redirect_stores_oauth_state_in_the_session(): void
    {
        $response = $this->get('/auth/google/redirect');

        $response->assertRedirectContains('accounts.google.com');
        $this->assertNotEmpty(session('state'));
    }

    public function test_new_google_user_is_created_authenticated_and_redirected(): void
    {
        $email = fake()->unique()->safeEmail();
        $this->queueGoogleUser('google-new-user', $email, 'New Google User');
        $count = User::count();

        $this->googleCallback()
            ->assertRedirect('http://localhost:5173/dashboard?google_login=success');

        $user = User::where('email', $email)->firstOrFail();
        $this->assertSame($count + 1, User::count());
        $this->assertSame('google-new-user', $user->google_id);
        $this->assertNotEmpty($user->password);
        $this->assertAuthenticatedAs($user);
        $this->getJson('/api/user')
            ->assertSuccessful()
            ->assertJsonPath('id', $user->id);
    }

    public function test_existing_google_user_is_reused_and_updated(): void
    {
        $user = User::factory()->create([
            'google_id' => 'existing-google-id',
            'avatar' => 'https://example.com/old-avatar.png',
        ]);
        $count = User::count();
        $this->queueGoogleUser('existing-google-id', $user->email, $user->name);

        $this->googleCallback()
            ->assertRedirect('http://localhost:5173/dashboard?google_login=success');

        $this->assertSame($count, User::count());
        $this->assertSame(
            'https://example.com/google-avatar.png',
            $user->fresh()->avatar
        );
        $this->assertAuthenticatedAs($user);
    }

    public function test_existing_password_user_with_same_email_is_linked_without_duplicate(): void
    {
        $user = User::factory()->create(['google_id' => null]);
        $count = User::count();
        $this->queueGoogleUser('linked-google-id', $user->email, $user->name);

        $this->googleCallback()
            ->assertRedirect('http://localhost:5173/dashboard?google_login=success');

        $this->assertSame($count, User::count());
        $this->assertSame('linked-google-id', $user->fresh()->google_id);
        $this->assertAuthenticatedAs($user);
    }

    public function test_invalid_oauth_state_redirects_to_login_without_authenticating(): void
    {
        $count = User::count();

        $this->withSession(['state' => 'expected-state'])
            ->get('/auth/google/callback?state=wrong-state&code=test-code')
            ->assertRedirect('http://localhost:5173/login?google_login=error');

        $this->assertGuest();
        $this->assertSame($count, User::count());
    }

    public function test_google_provider_failure_redirects_to_login(): void
    {
        $this->google->append(new Response(400, [], '{"error":"access_denied"}'));

        $this->googleCallback()
            ->assertRedirect('http://localhost:5173/login?google_login=error');

        $this->assertGuest();
    }

    private function googleCallback(): TestResponse
    {
        return $this->withSession(['state' => 'valid-state'])
            ->get('/auth/google/callback?state=valid-state&code=test-code');
    }

    private function queueGoogleUser(string $id, string $email, string $name): void
    {
        $this->google->append(
            new Response(200, [], json_encode([
                'access_token' => 'test-only-token',
                'scope' => 'openid profile email',
            ])),
            new Response(200, [], json_encode([
                'sub' => $id,
                'name' => $name,
                'email' => $email,
                'email_verified' => true,
                'picture' => 'https://example.com/google-avatar.png',
            ])),
        );
    }
}
