<?php

namespace App\Http\Controllers;

use App\Ledger;
use App\Money;
use App\TransactionType;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ChatbotController extends Controller
{
    public function __invoke(Request $request, Ledger $ledger): JsonResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:500'],
        ]);

        $rawMessage = trim($data['message']);
        $text = mb_strtolower($rawMessage);

        // 1. Check greetings / help
        if ($this->matchesAny($text, ['hello', 'hi', 'hey', 'kumusta', 'kamusta', 'good morning', 'good afternoon', 'good evening', 'magandang', 'help', 'tulong', 'what can you do', 'ano ang kaya'])) {
            return response()->json([
                'reply' => "Kumusta! I'm your **Tindahan Tabi Assistant**. I can only answer questions about **Tindahan Tabi** and your store.\n\nYou can ask me about:\n• Your store's live **utang**, **payments today**, **overdue balances**, or **low stock** products\n• How to add **customers**, set **credit limits**, record **utang** or **payments**\n• How to manage **products**, scan **barcodes**, view **reports**, or update **settings**",
                'suggestions' => [
                    'How much is total utang?',
                    'Which products are low on stock?',
                    'How do I record an utang?',
                    'How do I add a customer?',
                ],
            ]);
        }

        // 2. Live store data: Payments today
        if ($this->matchesAny($text, ['payment today', 'payments today', 'bayad ngayon', 'collected today', 'kolekta ngayon', 'kita ngayon'])) {
            $start = now('Asia/Manila')->startOfDay()->utc();
            $end = $start->copy()->addDay();
            $paid = $request->user()->transactions()
                ->where('type', TransactionType::Payment)
                ->where('created_at', '>=', $start)
                ->where('created_at', '<', $end)
                ->sum('amount');

            $formatted = '₱'.number_format((float) $paid, 2);

            return response()->json([
                'reply' => "Your recorded payments today total **{$formatted}**.",
                'links' => [
                    ['label' => 'Record Payment', 'to' => '/payments/new'],
                    ['label' => 'View Transactions', 'to' => '/transactions'],
                ],
                'suggestions' => ['How much is total utang?', 'Who has overdue balance?'],
            ]);
        }

        // 3. Live store data: Overdue / top debtors
        if ($this->matchesAny($text, ['overdue', 'lampas', 'due date', 'reminder', 'reminders', 'singil', 'who owes', 'sinong may utang', 'top customer', 'pinakamalaking utang'])) {
            $customers = $ledger->customers($request->user())
                ->whereNull('archived_at')
                ->orderByDesc('outstanding_balance')
                ->get()
                ->filter(fn ($c) => Money::cents((string) $c->outstanding_balance) > 0)
                ->values();

            if ($customers->isEmpty()) {
                return response()->json([
                    'reply' => 'Good news! None of your active customers currently have an outstanding or overdue balance.',
                    'links' => [['label' => 'View Customers', 'to' => '/customers']],
                ]);
            }

            $overdue = $customers->filter(fn ($c) => Money::cents((string) $c->overdue_amount) > 0)->values();
            if ($this->matchesAny($text, ['overdue', 'lampas', 'due', 'reminder', 'singil']) && $overdue->isNotEmpty()) {
                $lines = $overdue->take(5)->map(fn ($c) => '• **'.$c->name.'**: ₱'.number_format((float) $c->overdue_amount, 2).' overdue')->implode("\n");

                return response()->json([
                    'reply' => "You have **{$overdue->count()}** customer(s) with overdue balances:\n{$lines}",
                    'links' => [
                        ['label' => 'Record Payment', 'to' => '/payments/new'],
                        ['label' => 'View Customers', 'to' => '/customers'],
                    ],
                ]);
            }

            $lines = $customers->take(5)->map(fn ($c) => '• **'.$c->name.'**: ₱'.number_format((float) $c->outstanding_balance, 2))->implode("\n");

            return response()->json([
                'reply' => "Here are your customers with the highest outstanding balances:\n{$lines}",
                'links' => [
                    ['label' => 'View Customers', 'to' => '/customers'],
                    ['label' => 'Record Payment', 'to' => '/payments/new'],
                ],
            ]);
        }

        // 4. Live store data: Low stock / out of stock
        if ($this->matchesAny($text, ['low stock', 'low_stock', 'out of stock', 'ubos', 'konti', 'kulang na stock', 'stock alert', 'ilan ang product', 'how many product'])) {
            $totalProducts = $request->user()->products()->where('is_active', true)->count();
            $lowStock = $request->user()->products()
                ->where('is_active', true)
                ->whereRaw('stock <= low_stock_threshold')
                ->orderBy('stock')
                ->limit(5)
                ->get();

            if ($lowStock->isEmpty()) {
                return response()->json([
                    'reply' => "All **{$totalProducts}** active products in your store currently have healthy stock levels.",
                    'links' => [['label' => 'View Products', 'to' => '/products']],
                ]);
            }

            $lines = $lowStock->map(fn ($p) => '• **'.$p->name.'**: '.$p->stock.' '.$p->unit.' left (threshold: '.$p->low_stock_threshold.')')->implode("\n");

            return response()->json([
                'reply' => "You have **{$lowStock->count()}** active product(s) running low on stock (out of {$totalProducts} active products):\n{$lines}",
                'links' => [
                    ['label' => 'Manage Products', 'to' => '/products'],
                    ['label' => 'Add Product', 'to' => '/products/new'],
                ],
            ]);
        }

        // 5. Live store data: Total utang / store summary
        if ($this->matchesAny($text, ['total utang', 'magkano utang', 'magkano ang utang', 'how much utang', 'outstanding', 'store summary', 'dashboard summary', 'ilang customer', 'how many customer'])) {
            $summary = DB::query()->fromSub($ledger->customers($request->user()), 'balances')
                ->selectRaw('COALESCE(SUM(outstanding_balance), 0) AS total_outstanding, COALESCE(SUM(overdue_amount), 0) AS overdue_amount')
                ->selectRaw('COUNT(*) AS total_customers')
                ->selectRaw('COUNT(CASE WHEN outstanding_balance > 0 THEN 1 END) AS customers_with_balance')
                ->first();

            $totalUtang = '₱'.number_format((float) ($summary->total_outstanding ?? 0), 2);
            $overdue = '₱'.number_format((float) ($summary->overdue_amount ?? 0), 2);
            $withBalance = (int) ($summary->customers_with_balance ?? 0);
            $totalCustomers = (int) ($summary->total_customers ?? 0);

            return response()->json([
                'reply' => "Here is your current **Tindahan Tabi** store summary:\n• **Total Utang:** {$totalUtang}\n• **Overdue Amount:** {$overdue}\n• **Customers with Balance:** {$withBalance} out of {$totalCustomers} customer(s)",
                'links' => [
                    ['label' => 'Go to Dashboard', 'to' => '/dashboard'],
                    ['label' => 'View Customers', 'to' => '/customers'],
                ],
            ]);
        }

        // 6. How-to: Add / edit / archive customer & credit limit
        if ($this->matchesAny($text, ['customer', 'suki', 'mamimili', 'credit limit', 'limit', 'archive'])) {
            return response()->json([
                'reply' => "To manage **Customers** in Tindahan Tabi:\n1. Go to **Customers** → **Add Customer**.\n2. Enter the customer's **Name** (required), plus optional **Phone**, **Address**, **Notes**, and **Credit Limit**.\n3. You can also view a customer's ledger, edit their details, or archive them from their profile page.",
                'links' => [
                    ['label' => 'View Customers', 'to' => '/customers'],
                    ['label' => 'Add Customer', 'to' => '/customers/new'],
                ],
                'suggestions' => ['How do I record an utang?', 'How do I record a payment?'],
            ]);
        }

        // 7. How-to: Record Utang
        if ($this->matchesAny($text, ['add utang', 'record utang', 'new utang', 'pautang', 'maglista', 'credit', 'utang'])) {
            return response()->json([
                'reply' => "To record a new **Utang** in Tindahan Tabi:\n1. Open **Add Utang** from the sidebar (or mobile menu).\n2. Select the **Customer**.\n3. Enter the **Amount** (or select products), set an optional **Due Date** and **Notes**.\n4. If the utang exceeds the customer's **Credit Limit**, you can optionally override it with a reason.\n5. Click **Save Utang**.",
                'links' => [
                    ['label' => 'Add Utang', 'to' => '/utang/new'],
                    ['label' => 'View Transactions', 'to' => '/transactions'],
                ],
                'suggestions' => ['How do I record a payment?', 'How much is total utang?'],
            ]);
        }

        // 8. How-to: Record Payment
        if ($this->matchesAny($text, ['payment', 'bayad', 'magbayad', 'collect', 'kolekta'])) {
            return response()->json([
                'reply' => "To record a **Payment** in Tindahan Tabi:\n1. Go to **Payments** from the sidebar (or mobile menu).\n2. Choose the **Customer** who is paying.\n3. Enter the **Payment Amount** and optional notes.\n4. Save the payment — Tindahan Tabi automatically updates their remaining balance!",
                'links' => [
                    ['label' => 'Record Payment', 'to' => '/payments/new'],
                    ['label' => 'View Transactions', 'to' => '/transactions'],
                ],
            ]);
        }

        // 9. How-to: Products, Stock & Barcode
        if ($this->matchesAny($text, ['product', 'paninda', 'item', 'stock', 'inventory', 'barcode', 'sku', 'presyo', 'price'])) {
            return response()->json([
                'reply' => "To manage **Products & Inventory** in Tindahan Tabi:\n1. Open **Products** (or **Add Product**) to add items with Name, Price, Unit (e.g., pcs, pack, kg), Stock, and Low Stock Threshold.\n2. You can tap the **Barcode** icon next to SKU to scan a product barcode with your camera.\n3. Products at or below their threshold automatically appear in **Low Stock** alerts on your Dashboard.",
                'links' => [
                    ['label' => 'View Products', 'to' => '/products'],
                    ['label' => 'Add Product', 'to' => '/products/new'],
                ],
            ]);
        }

        // 10. How-to: Reports
        if ($this->matchesAny($text, ['report', 'reports', 'aging', 'profit', 'loss', 'sales', 'kita', 'ulat'])) {
            return response()->json([
                'reply' => "In **Reports**, Tindahan Tabi provides:\n• **Aging Report** — see overdue balances by age\n• **Collections Report** — track daily, weekly, or monthly payments\n• **Product Sales Report** — view top-selling items and revenue\n• **Profit & Loss** — compare utang vs. payments over time",
                'links' => [['label' => 'Open Reports', 'to' => '/reports']],
            ]);
        }

        // 11. How-to: Transactions / History
        if ($this->matchesAny($text, ['transaction', 'transactions', 'history', 'listahan', 'kasaysayan'])) {
            return response()->json([
                'reply' => "You can view every recorded **Utang** and **Payment** in **Transactions**. Click any row to see its full breakdown, items, and notes.",
                'links' => [['label' => 'View Transactions', 'to' => '/transactions']],
            ]);
        }

        // 12. How-to: Settings / Account / Store Profile / Phone Login
        if ($this->matchesAny($text, ['setting', 'settings', 'profile', 'store name', 'password', 'account', 'login', 'phone', 'tindahan tabi'])) {
            if ($this->matchesAny($text, ['what is tindahan tabi', 'about tindahan tabi', 'ano ang tindahan tabi'])) {
                return response()->json([
                    'reply' => "**Tindahan Tabi** is your digital sari-sari store utang and inventory manager. It helps you track customer credit (utang), record payments, manage products & low-stock alerts, set credit limits, and view store reports.",
                    'links' => [['label' => 'Go to Dashboard', 'to' => '/dashboard']],
                ]);
            }

            return response()->json([
                'reply' => "In **Settings**, you can update your **Store Name**, **Store Phone**, **Store Address**, **Account Profile**, and **Password**.",
                'links' => [['label' => 'Open Settings', 'to' => '/settings']],
            ]);
        }

        // 13. Strict off-topic refusal
        return response()->json([
            'reply' => "Sorry, I can only answer questions about **Tindahan Tabi** and your store.\n\nTry asking me about your **total utang**, **overdue customers**, **low stock products**, **payments today**, or how to use **Customers**, **Add Utang**, **Payments**, **Products**, **Reports**, or **Settings**.",
            'suggestions' => [
                'How much is total utang?',
                'Which products are low on stock?',
                'How do I add a customer?',
                'How do I record a payment?',
            ],
        ]);
    }

    /**
     * @param  string[]  $keywords
     */
    private function matchesAny(string $text, array $keywords): bool
    {
        foreach ($keywords as $keyword) {
            if (str_contains($text, $keyword)) {
                return true;
            }
        }

        return false;
    }
}
