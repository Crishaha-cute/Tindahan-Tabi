<?php

namespace Tests\Feature;

use Tests\TestCase;

class GoogleAuthControllerTest extends TestCase
{
    public function test_redirects_to_google_and_stores_oauth_state_in_session(): void
    {
        config([
            'services.google.client_id' => 'test-client-id',
            'services.google.client_secret' => 'test-client-secret',
            'services.google.redirect' => 'http://localhost/auth/google/callback',
        ]);

        $response = $this->get(route('google.redirect'));

        $response->assertRedirectContains('accounts.google.com');
        $response->assertSessionHas('state');
    }
}
