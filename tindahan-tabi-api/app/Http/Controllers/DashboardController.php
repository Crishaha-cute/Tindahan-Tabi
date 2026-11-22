<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProductResource;
use App\Http\Resources\TransactionResource;
use App\Ledger;
use App\Money;
use App\Models\Product;
use App\TransactionType;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function __invoke(Request $request, Ledger $ledger): JsonResponse
    {
        $summary = DB::query()->fromSub($ledger->customers($request->user()), 'balances')
            ->selectRaw('COALESCE(SUM(outstanding_balance), 0) AS total_outstanding, COALESCE(SUM(overdue_amount), 0) AS overdue_amount')
            ->selectRaw('COUNT(CASE WHEN outstanding_balance > 0 THEN 1 END) AS customers_with_balance')
            ->selectRaw('COUNT(CASE WHEN overdue_amount > 0 THEN 1 END) AS overdue_customers')->first();
        $start = now('Asia/Manila')->startOfDay()->utc();
        $end = $start->copy()->addDay();
        $paid = $request->user()->transactions()->where('type', TransactionType::Payment)
            ->where('created_at', '>=', $start)->where('created_at', '<', $end)->sum('amount');
        $recent = $request->user()->transactions()->with('customer')->orderByDesc('id')->limit(8)->get();

        // Get trend data for last 7 days
        $trendStart = now('Asia/Manila')->subDays(6)->startOfDay()->utc();
        $trendData = $request->user()->transactions()
            ->where('created_at', '>=', $trendStart)
            ->selectRaw('DATE(created_at) as date')
            ->selectRaw('COALESCE(SUM(CASE WHEN type = ? THEN amount ELSE 0 END), 0) as utang', [TransactionType::Utang->value])
            ->selectRaw('COALESCE(SUM(CASE WHEN type = ? THEN amount ELSE 0 END), 0) as payments', [TransactionType::Payment->value])
            ->groupBy('date')
            ->orderBy('date')
            ->get()
            ->mapWithKeys(fn ($row) => [$row->date => ['date' => $row->date, 'utang' => $row->utang, 'payments' => $row->payments]])
            ->toArray();

        // Fill in missing dates
        $trend = [];
        for ($i = 0; $i < 7; $i++) {
            $date = now('Asia/Manila')->subDays(6 - $i)->format('Y-m-d');
            $trend[] = $trendData[$date] ?? ['date' => $date, 'utang' => '0.00', 'payments' => '0.00'];
        }

        // Get low stock products
        $lowStockProducts = Product::query()
            ->where('user_id', $request->user()->id)
            ->where('is_active', true)
            ->whereRaw('stock <= low_stock_threshold')
            ->orderBy('stock')
            ->orderBy('name')
            ->limit(10)
            ->get();

        return response()->json(['data' => [
            'total_outstanding' => Money::decimal(Money::cents((string) $summary->total_outstanding)),
            'payments_today' => Money::decimal(Money::cents((string) $paid)),
            'customers_with_balance' => (int) $summary->customers_with_balance,
            'overdue_amount' => Money::decimal(Money::cents((string) $summary->overdue_amount)),
            'overdue_customers' => (int) $summary->overdue_customers,
            'recent_transactions' => TransactionResource::collection($recent),
            'trend' => $trend,
            'low_stock_products' => ProductResource::collection($lowStockProducts),
        ]]);
    }
}
