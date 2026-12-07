<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class GoogleAuthController extends Controller
{
    private const ALLOWED_NGROK_ORIGINS = [
        'https://hirudinoid-nonprosperously-gertha.ngrok-free.dev',
    ];

    /**
     * Redirect the user to Google.
     */
    public function redirect(Request $request): RedirectResponse
    {
        $frontendOrigin = $this->resolveFrontendOrigin($request);
        $request->session()->put('google_auth_origin', $frontendOrigin);

        if (in_array($frontendOrigin, self::ALLOWED_NGROK_ORIGINS, true)) {
            return Socialite::driver('google')
                ->redirectUrl($frontendOrigin.'/auth/google/callback')
                ->redirect();
        }

        return Socialite::driver('google')->redirect();
    }

    /**
     * Handle Google's OAuth callback.
     */
    public function callback(Request $request): RedirectResponse
    {
        $frontendOrigin = (string) $request->session()->pull(
            'google_auth_origin',
            rtrim((string) config('app.frontend_url'), '/')
        );

        try {
            $provider = Socialite::driver('google');
            if (in_array($frontendOrigin, self::ALLOWED_NGROK_ORIGINS, true)) {
                $provider = $provider->redirectUrl($frontendOrigin.'/auth/google/callback');
            }
            $googleUser = $provider->user();

            $user = User::where('google_id', $googleUser->getId())
                ->orWhere('email', $googleUser->getEmail())
                ->first();

            if ($user) {
                $user->update([
                    'google_id' => $googleUser->getId(),
                    'avatar' => $googleUser->getAvatar(),
                ]);
            } else {
                $user = User::create([
                    'name' => $googleUser->getName() ?: $googleUser->getEmail(),
                    'email' => $googleUser->getEmail(),
                    'google_id' => $googleUser->getId(),
                    'avatar' => $googleUser->getAvatar(),

                    'password' => Hash::make(Str::random(40)),
                ]);
            }

            Auth::login($user);
            $request->session()->regenerate();

            return redirect()->away(
                $frontendOrigin.'/dashboard?google_login=success'
            );
        } catch (Throwable $exception) {
            report($exception);

            return redirect()->away(
                $frontendOrigin.'/login?google_login=error'
            );
        }
    }

    private function resolveFrontendOrigin(Request $request): string
    {
        $candidate = rtrim((string) $request->query('frontend', ''), '/');
        if (in_array($candidate, self::ALLOWED_NGROK_ORIGINS, true)) {
            return $candidate;
        }

        return rtrim((string) config('app.frontend_url'), '/');
    }
}
