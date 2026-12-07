<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\ResetPassword as BaseResetPassword;
use Illuminate\Notifications\Messages\MailMessage;

class ResetPassword extends BaseResetPassword
{
    public function toMail(object $notifiable): MailMessage
    {
        $frontendUrl = rtrim((string) config('app.frontend_url'), '/');
        $url = $frontendUrl.'/reset-password/'.$this->token.'?email='.urlencode((string) $notifiable->email);

        return (new MailMessage)
            ->subject('Reset your Tindahan Tabi password')
            ->line('You are receiving this email because a password reset was requested for your account.')
            ->action('Reset Password', $url)
            ->line('If you did not request a password reset, no action is needed.')
            ->line('This reset link expires in 60 minutes.');
    }
}
