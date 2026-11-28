export type Customer = {
  id: number
  name: string
  phone: string | null
  address: string | null
  notes: string | null
  credit_limit: string | null
  available_credit: string | null
  archived_at: string | null
  outstanding_balance: string
  overdue_amount: string
  created_at: string
}

export type TransactionType = 'UTANG' | 'PAYMENT'
export type TransactionItem = {
  id: number
  product_id?: number | null
  name: string
  quantity: number
  unit_price: string
  subtotal: string
  image_url?: string | null
}
export type Transaction = {
  id: number
  reference: string
  type: TransactionType
  amount: string
  customer: { id: number; name: string }
  due_date: string | null
  notes: string | null
  created_at: string
  items?: TransactionItem[]
  credit_limit_override: boolean
  credit_limit_override_reason: string | null
}
export type Page<T> = {
  data: T[]
  meta: { current_page: number; last_page: number; total: number }
}
export type Result<T> = { data: T }
export type DashboardData = {
  total_outstanding: string
  payments_today: string
  customers_with_balance: number
  overdue_amount: string
  overdue_customers: number
  recent_transactions: Transaction[]
  trend?: DashboardTrendPoint[]
  top_customers?: DashboardCustomer[]
  reminders?: DashboardReminder[]
  low_stock_products?: LowStockProduct[]
}
export type DashboardTrendPoint = {
  date: string
  utang: string
  payments: string
}
export type DashboardCustomer = {
  id: number
  name: string
  outstanding_balance: string
}
export type DashboardReminder = {
  id: number
  customer_id: number
  customer_name: string
  due_date: string
  amount: string
}
export type LowStockProduct = {
  id: number
  name: string
  stock: number
  unit: string
  image_url?: string | null
}

export type Product = {
  id: number
  name: string
  category: string | null
  sku: string | null
  unit: string
  price: string
  stock: number
  low_stock_threshold: number
  description: string | null
  image_url: string | null
  is_active: boolean
  is_low_stock: boolean
  created_at: string
  updated_at: string
}

export type ProductInput = {
  name: string
  category?: string | null
  sku?: string | null
  unit: string
  price: string
  stock: number
  low_stock_threshold: number
  description?: string | null
  image_url?: string | null
  is_active?: boolean
}
export type CustomerInput = {
  name: string
  phone: string
  address: string
  notes: string
  credit_limit: string
}
export type TransactionInput = {
  customer_id: number
  type: TransactionType
  amount?: string
  request_id: string
  notes: string
  due_date?: string | null
  credit_limit_override?: boolean
  credit_limit_override_reason?: string
  items?: {
    name: string
    quantity: number
    unit_price: string
  }[]
}

// Reports Types
export type AgingCustomer = {
  customer_id: number
  customer_name: string
  customer_phone: string | null
  current: string
  overdue_1_7: string
  overdue_8_30: string
  overdue_31_60: string
  overdue_60_plus: string
  total_outstanding: string
}

export type AgingReport = {
  customers: AgingCustomer[]
  totals: {
    current: string
    overdue_1_7: string
    overdue_8_30: string
    overdue_31_60: string
    overdue_60_plus: string
    total_outstanding: string
  }
  as_of: string
}

export type CollectionsPeriod = {
  period: string
  total_amount: string
  transaction_count: number
  by_customer: {
    customer_name: string
    amount: string
    count: number
  }[]
}

export type CollectionsReport = {
  series: CollectionsPeriod[]
  grand_total: string
  total_transactions: number
  period: string
  date_range: { start: string; end: string }
}

export type ProductSalesItem = {
  name: string
  image_url?: string | null
  total_quantity: number
  total_revenue: string
  avg_unit_price: string
  transaction_count: number
}

export type ProductSalesReport = {
  products: ProductSalesItem[]
  summary: {
    total_revenue: string
    total_quantity: number
    total_transactions: number
  }
  date_range: { start: string; end: string }
}

export type ProfitLossMonthly = {
  month: string
  utang: string
  payments: string
  net: string
}

export type ProfitLossReport = {
  summary: {
    utang_recorded: string
    utang_count: number
    payments_collected: string
    payment_count: number
    outstanding_balance: string
    net_position: string
  }
  monthly: ProfitLossMonthly[]
  date_range: { start: string; end: string }
}
