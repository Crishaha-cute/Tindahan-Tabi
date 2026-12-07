<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\Product;
use App\Models\Customer;
use App\TransactionType;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class ReportsController extends Controller
{
    /**
     * Utang Aging Report
     * Customers grouped by overdue periods
     */
    public function aging(Request $request): JsonResponse
    {
        $data = $request->validate([
            'as_of' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $asOf = ! empty($data['as_of']) ? Carbon::parse($data['as_of'], 'Asia/Manila')->endOfDay() : now('Asia/Manila')->endOfDay();

        $aging = $request->user()->customers()
            ->whereNull('archived_at')
            ->with([
                'transactions' => function ($query) use ($asOf) {
                    $query->where('type', TransactionType::Utang)
                        ->where('created_at', '<=', $asOf->copy()->utc())
                        ->with('paymentAllocations');
                },
            ])
            ->get()
            ->map(function ($customer) use ($asOf) {
                $utangs = $customer->transactions->filter(fn ($t) => $t->type === TransactionType::Utang);
                $overdue1to7 = 0;
                $overdue8to30 = 0;
                $overdue31to60 = 0;
                $overdue60plus = 0;
                $current = 0;

                foreach ($utangs as $utang) {
                    $allocated = $utang->paymentAllocations->sum('amount');
                    $remaining = max(0, (float) $utang->amount - (float) $allocated);

                    if ($remaining <= 0) continue;

                    $dueDate = $utang->due_date ? Carbon::parse($utang->due_date, 'Asia/Manila')->startOfDay() : null;
                    if (!$dueDate) {
                        $current += $remaining;
                        continue;
                    }

                    $daysOverdue = (int) $dueDate->diffInDays($asOf->copy()->startOfDay(), false);
                    if ($daysOverdue <= 0) {
                        $current += $remaining;
                    } elseif ($daysOverdue <= 7) {
                        $overdue1to7 += $remaining;
                    } elseif ($daysOverdue <= 30) {
                        $overdue8to30 += $remaining;
                    } elseif ($daysOverdue <= 60) {
                        $overdue31to60 += $remaining;
                    } else {
                        $overdue60plus += $remaining;
                    }
                }

                $totalOutstanding = $current + $overdue1to7 + $overdue8to30 + $overdue31to60 + $overdue60plus;

                if ($totalOutstanding <= 0) return null;

                return [
                    'customer_id' => $customer->id,
                    'customer_name' => $customer->name,
                    'customer_phone' => $customer->phone,
                    'current' => number_format($current, 2, '.', ''),
                    'overdue_1_7' => number_format($overdue1to7, 2, '.', ''),
                    'overdue_8_30' => number_format($overdue8to30, 2, '.', ''),
                    'overdue_31_60' => number_format($overdue31to60, 2, '.', ''),
                    'overdue_60_plus' => number_format($overdue60plus, 2, '.', ''),
                    'total_outstanding' => number_format($totalOutstanding, 2, '.', ''),
                ];
            })
            ->filter()
            ->values();

        $totals = [
            'current' => $aging->sum('current'),
            'overdue_1_7' => $aging->sum('overdue_1_7'),
            'overdue_8_30' => $aging->sum('overdue_8_30'),
            'overdue_31_60' => $aging->sum('overdue_31_60'),
            'overdue_60_plus' => $aging->sum('overdue_60_plus'),
            'total_outstanding' => $aging->sum('total_outstanding'),
        ];

        return response()->json([
            'data' => [
                'customers' => $aging,
                'totals' => $totals,
                'as_of' => $asOf->toDateString(),
            ],
        ]);
    }

    /**
     * Collections Report
     * Payments collected by period
     */
    public function collections(Request $request): JsonResponse
    {
        $data = $request->validate([
            'period' => ['nullable', 'in:daily,weekly,monthly'],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $period = $data['period'] ?? 'daily';
        $endDate = ! empty($data['end_date']) ? Carbon::parse($data['end_date'], 'Asia/Manila')->endOfDay() : now('Asia/Manila')->endOfDay();
        $startDate = ! empty($data['start_date']) ? Carbon::parse($data['start_date'], 'Asia/Manila')->startOfDay() : $endDate->copy()->subDays(30)->startOfDay();

        $query = $request->user()->transactions()
            ->where('type', TransactionType::Payment)
            ->where('created_at', '>=', $startDate)
            ->where('created_at', '<=', $endDate);

        $payments = $query->with('customer')->orderBy('created_at')->get();

        // Group by period
        $grouped = $payments->groupBy(function ($payment) use ($period) {
            $date = Carbon::parse($payment->created_at);
            return match ($period) {
                'daily' => $date->format('Y-m-d'),
                'weekly' => $date->format('Y-\\WW'),
                'monthly' => $date->format('Y-m'),
                default => $date->format('Y-m-d'),
            };
        });

        $series = $grouped->map(function ($periodPayments, $periodKey) {
            $total = $periodPayments->sum('amount');
            $count = $periodPayments->count();
            $byCustomer = $periodPayments->groupBy('customer_id')->map(function ($custPayments) {
                return [
                    'customer_name' => $custPayments->first()->customer->name,
                    'amount' => $custPayments->sum('amount'),
                    'count' => $custPayments->count(),
                ];
            })->values();

            return [
                'period' => $periodKey,
                'total_amount' => number_format($total, 2, '.', ''),
                'transaction_count' => $count,
                'by_customer' => $byCustomer,
            ];
        })->values();

        $grandTotal = $payments->sum('amount');

        return response()->json([
            'data' => [
                'series' => $series,
                'grand_total' => number_format($grandTotal, 2, '.', ''),
                'total_transactions' => $payments->count(),
                'period' => $period,
                'date_range' => [
                    'start' => $startDate->toDateString(),
                    'end' => $endDate->toDateString(),
                ],
            ],
        ]);
    }

    /**
     * Product Sales Report
     * Top selling products by quantity and revenue
     */
    public function productSales(Request $request): JsonResponse
    {
        $data = $request->validate([
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $endDate = ! empty($data['end_date']) ? Carbon::parse($data['end_date'], 'Asia/Manila')->endOfDay() : now('Asia/Manila')->endOfDay();
        $startDate = ! empty($data['start_date']) ? Carbon::parse($data['start_date'], 'Asia/Manila')->startOfDay() : $endDate->copy()->subDays(30)->startOfDay();
        $limit = $data['limit'] ?? 20;

        $items = TransactionItem::query()
            ->join('transactions', 'transaction_items.transaction_id', '=', 'transactions.id')
            ->where('transactions.user_id', $request->user()->id)
            ->where('transactions.type', TransactionType::Utang)
            ->where('transactions.created_at', '>=', $startDate)
            ->where('transactions.created_at', '<=', $endDate)
            ->select([
                'transaction_items.name',
                DB::raw('SUM(transaction_items.quantity) as total_quantity'),
                DB::raw('SUM(transaction_items.subtotal) as total_revenue'),
                DB::raw('COUNT(DISTINCT transactions.id) as transaction_count'),
                DB::raw('AVG(transaction_items.unit_price) as avg_unit_price'),
            ])
            ->groupBy('transaction_items.name')
            ->orderByDesc('total_revenue')
            ->limit($limit)
            ->get();

        $totalRevenue = $items->sum('total_revenue');
        $totalQuantity = $items->sum('total_quantity');
        $productImages = $request->user()->products()->pluck('image_url', 'name');
        $items = $items->map(function ($item) use ($productImages) {
            $item->image_url = $productImages[$item->name] ?? null;

            return $item;
        });
        $totalTransactions = Transaction::query()
            ->where('user_id', $request->user()->id)
            ->where('type', TransactionType::Utang)
            ->where('created_at', '>=', $startDate)
            ->where('created_at', '<=', $endDate)
            ->count();

        return response()->json([
            'data' => [
                'products' => $items->map(function ($item) {
                    return [
                        'name' => $item->name,
                        'image_url' => $item->image_url,
                        'total_quantity' => (int) $item->total_quantity,
                        'total_revenue' => number_format($item->total_revenue, 2, '.', ''),
                        'avg_unit_price' => number_format($item->avg_unit_price, 2, '.', ''),
                        'transaction_count' => (int) $item->transaction_count,
                    ];
                })->values(),
                'summary' => [
                    'total_revenue' => number_format($totalRevenue, 2, '.', ''),
                    'total_quantity' => $totalQuantity,
                    'total_transactions' => $totalTransactions,
                ],
                'date_range' => [
                    'start' => $startDate->toDateString(),
                    'end' => $endDate->toDateString(),
                ],
            ],
        ]);
    }

    /**
     * Profit/Loss Summary
     * Revenue, payments collected, outstanding, net position
     */
    public function profitLoss(Request $request): JsonResponse
    {
        $data = $request->validate([
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $endDate = ! empty($data['end_date']) ? Carbon::parse($data['end_date'], 'Asia/Manila')->endOfDay() : now('Asia/Manila')->endOfDay();
        $startDate = ! empty($data['start_date']) ? Carbon::parse($data['start_date'], 'Asia/Manila')->startOfDay() : $endDate->copy()->subDays(30)->startOfDay();

        // Revenue (utang recorded in period)
        $utangQuery = $request->user()->transactions()
            ->where('type', TransactionType::Utang)
            ->where('created_at', '>=', $startDate)
            ->where('created_at', '<=', $endDate);

        $utangTotal = $utangQuery->sum('amount');
        $utangCount = $utangQuery->count();

        // Payments collected in period
        $paymentQuery = $request->user()->transactions()
            ->where('type', TransactionType::Payment)
            ->where('created_at', '>=', $startDate)
            ->where('created_at', '<=', $endDate);

        $paymentTotal = $paymentQuery->sum('amount');
        $paymentCount = $paymentQuery->count();

        // Outstanding at end of period (all utangs minus all payments up to end date)
        $allUtangs = $request->user()->transactions()
            ->where('type', TransactionType::Utang)
            ->where('created_at', '<=', $endDate)
            ->sum('amount');

        $allPayments = $request->user()->transactions()
            ->where('type', TransactionType::Payment)
            ->where('created_at', '<=', $endDate)
            ->sum('amount');

        $outstanding = max(0, $allUtangs - $allPayments);

        // Net position (collections - new utang in period)
        $netPosition = $paymentTotal - $utangTotal;

        // Monthly breakdown for the period
        $monthly = [];
        $cursor = $startDate->copy()->startOfMonth();
        while ($cursor <= $endDate) {
            $monthEnd = $cursor->copy()->endOfMonth();
            if ($monthEnd > $endDate) $monthEnd = $endDate;

            $monthUtang = $request->user()->transactions()
                ->where('type', TransactionType::Utang)
                ->where('created_at', '>=', $cursor)
                ->where('created_at', '<=', $monthEnd)
                ->sum('amount');

            $monthPayments = $request->user()->transactions()
                ->where('type', TransactionType::Payment)
                ->where('created_at', '>=', $cursor)
                ->where('created_at', '<=', $monthEnd)
                ->sum('amount');

            $monthly[] = [
                'month' => $cursor->format('Y-m'),
                'utang' => number_format($monthUtang, 2, '.', ''),
                'payments' => number_format($monthPayments, 2, '.', ''),
                'net' => number_format($monthPayments - $monthUtang, 2, '.', ''),
            ];

            $cursor->addMonth();
        }

        return response()->json([
            'data' => [
                'summary' => [
                    'utang_recorded' => number_format($utangTotal, 2, '.', ''),
                    'utang_count' => $utangCount,
                    'payments_collected' => number_format($paymentTotal, 2, '.', ''),
                    'payment_count' => $paymentCount,
                    'outstanding_balance' => number_format($outstanding, 2, '.', ''),
                    'net_position' => number_format($netPosition, 2, '.', ''),
                ],
                'monthly' => $monthly,
                'date_range' => [
                    'start' => $startDate->toDateString(),
                    'end' => $endDate->toDateString(),
                ],
            ],
        ]);
    }
}