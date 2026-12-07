<?php

use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
$email = $argv[1] ?? '';
if (! app()->environment('local', 'testing') || ! preg_match('/^ledger-browser-[0-9-]+@example\\.test$/', $email)) {
    throw new RuntimeException('Only local ledger-browser test fixtures may be cleaned up.');
}
DB::transaction(function () use ($email): void {
    $user = User::where('email', $email)->where('name', 'Ledger Browser Test')->first();
    if (! $user) {
        return;
    }
    $entries = $user->transactions()->pluck('id');
    DB::table('payment_allocations')->whereIn('payment_id', $entries)->delete();
    DB::table('transaction_items')->whereIn('transaction_id', $entries)->delete();
    $user->transactions()->delete();
    $user->customers()->delete();
    DB::table('sessions')->where('user_id', $user->id)->delete();
    $user->delete();
});
echo "Removed only the named browser test account and its fixtures.\n";
