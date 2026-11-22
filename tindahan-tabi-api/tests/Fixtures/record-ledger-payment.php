<?php

use App\Ledger;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
config(['database.default' => 'mysql', 'database.connections.mysql.database' => $argv[1]]);
$user = User::findOrFail($argv[2]);
try {
    DB::transaction(function () use ($user, $argv): void {
        if ($argv[5] === 'hold') {
            $user->customers()->whereKey($argv[3])->lockForUpdate()->firstOrFail();
            echo "LOCKED\n";
            fflush(STDOUT);
            fgets(STDIN);
        } else {
            echo "STARTED\n";
            fflush(STDOUT);
        }
        app(Ledger::class)->record($user, [
            'customer_id' => (int) $argv[3], 'type' => 'PAYMENT',
            'amount' => '100.00', 'request_id' => $argv[4],
        ]);
    });
    echo "CREATED\n";
} catch (ValidationException) {
    echo "REJECTED\n";
}
