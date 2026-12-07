import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart2,
  Calendar,
  Clock,
  Download,
  Filter,
  History,
  LayoutGrid,
  Package,
  Printer,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  getAgingReport,
  getCollectionsReport,
  getProductSalesReport,
  getProfitLossReport,
} from '../api/ledger'
import type { AgingReport, CollectionsReport, ProductSalesReport, ProfitLossReport } from '../types/ledger'
import { money } from '../utils/format'
import './reports.css'

type ReportTab = 'aging' | 'collections' | 'product-sales' | 'profit-loss'

const defaultStartDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
const defaultEndDate = new Date().toISOString().split('T')[0]
const defaultAsOfDate = new Date().toISOString().split('T')[0]
const reportTabs: ReportTab[] = ['aging', 'collections', 'product-sales', 'profit-loss']
const reportPeriods = ['daily', 'weekly', 'monthly'] as const

function Reports() {
  const [searchParams, setSearchParams] = useSearchParams()

  const [activeTab, setActiveTab] = useState<ReportTab>(() =>
    reportTabs.includes(searchParams.get('tab') as ReportTab)
      ? searchParams.get('tab') as ReportTab
      : 'aging'
  )
  const [startDate, setStartDate] = useState(() =>
    searchParams.get('start_date') ?? defaultStartDate
  )
  const [endDate, setEndDate] = useState(() =>
    searchParams.get('end_date') ?? defaultEndDate
  )
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>(() =>
    reportPeriods.includes(searchParams.get('period') as typeof reportPeriods[number])
      ? searchParams.get('period') as typeof reportPeriods[number]
      : 'daily'
  )
  const [asOfDate, setAsOfDate] = useState(() =>
    searchParams.get('as_of') ?? defaultAsOfDate
  )
  const [limit, setLimit] = useState(() => {
    const value = Number(searchParams.get('limit') ?? '20')
    return Number.isInteger(value) ? Math.min(100, Math.max(1, value)) : 20
  })

  const [agingData, setAgingData] = useState<AgingReport | null>(null)
  const [collectionsData, setCollectionsData] = useState<CollectionsReport | null>(null)
  const [productSalesData, setProductSalesData] = useState<ProductSalesReport | null>(null)
  const [profitLossData, setProfitLossData] = useState<ProfitLossReport | null>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams()
    params.set('tab', activeTab)
    if (startDate) params.set('start_date', startDate)
    if (endDate) params.set('end_date', endDate)
    if (period) params.set('period', period)
    if (asOfDate) params.set('as_of', asOfDate)
    if (limit) params.set('limit', String(limit))
    if (params.toString() !== searchParams.toString()) {
      setSearchParams(params, { replace: true })
    }
  }, [activeTab, startDate, endDate, period, asOfDate, limit, searchParams, setSearchParams])

  useEffect(() => {
    let cancelled = false

    const fetchData = async () => {
      setLoading(true)
      setError(null)

      try {
        if (activeTab === 'aging') {
          const result = await getAgingReport({ as_of: asOfDate })
          if (!cancelled) setAgingData(result.data)
        } else if (activeTab === 'collections') {
          const result = await getCollectionsReport({ period, start_date: startDate, end_date: endDate })
          if (!cancelled) setCollectionsData(result.data)
        } else if (activeTab === 'product-sales') {
          const result = await getProductSalesReport({ start_date: startDate, end_date: endDate, limit })
          if (!cancelled) setProductSalesData(result.data)
        } else if (activeTab === 'profit-loss') {
          const result = await getProfitLossReport({ start_date: startDate, end_date: endDate })
          if (!cancelled) setProfitLossData(result.data)
        }
      } catch {
        if (!cancelled) setError('Failed to load report. Please try again.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [activeTab, startDate, endDate, period, asOfDate, limit])

  const handleTabChange = (tab: ReportTab) => {
    setActiveTab(tab)
  }

  const escapeCsvCell = (value: string | number | null | undefined) => {
    const str = String(value ?? '')
    return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
  }

  const canExport =
    (activeTab === 'aging' && Boolean(agingData)) ||
    (activeTab === 'collections' && Boolean(collectionsData)) ||
    (activeTab === 'product-sales' && Boolean(productSalesData)) ||
    (activeTab === 'profit-loss' && Boolean(profitLossData))

  const handleExportCsv = () => {
    let filename = 'tindahan-tabi-report.csv'
    let rows: Array<Array<string | number | null | undefined>> = []

    if (activeTab === 'aging' && agingData) {
      filename = `utang-aging-${agingData.as_of}.csv`
      rows = [
        ['Customer', 'Phone', 'Current', '1-7 Days', '8-30 Days', '31-60 Days', '60+ Days', 'Total Outstanding'],
        ...agingData.customers.map((c) => [
          c.customer_name,
          c.customer_phone ?? '',
          c.current,
          c.overdue_1_7,
          c.overdue_8_30,
          c.overdue_31_60,
          c.overdue_60_plus,
          c.total_outstanding,
        ]),
      ]
    } else if (activeTab === 'collections' && collectionsData) {
      filename = `collections-${collectionsData.period}-${collectionsData.date_range.start}-to-${collectionsData.date_range.end}.csv`
      rows = [
        ['Period', 'Transactions', 'Total Collected'],
        ...collectionsData.series.map((s) => [s.period, s.transaction_count, s.total_amount]),
        ['Grand Total', collectionsData.total_transactions, collectionsData.grand_total],
      ]
    } else if (activeTab === 'product-sales' && productSalesData) {
      filename = `product-sales-${productSalesData.date_range.start}-to-${productSalesData.date_range.end}.csv`
      rows = [
        ['Product', 'Quantity Sold', 'Total Revenue', 'Average Unit Price', 'Transactions'],
        ...productSalesData.products.map((p) => [
          p.name,
          p.total_quantity,
          p.total_revenue,
          p.avg_unit_price,
          p.transaction_count,
        ]),
      ]
    } else if (activeTab === 'profit-loss' && profitLossData) {
      filename = `utang-payments-${profitLossData.date_range.start}-to-${profitLossData.date_range.end}.csv`
      rows = [
        ['Month', 'New Utang', 'Payments Collected', 'Net Change'],
        ...profitLossData.monthly.map((m) => [m.month, m.utang, m.payments, m.net]),
      ]
    }

    if (!rows.length) return

    const csvContent = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const renderAgingReport = () => {
    if (!agingData) return null
    const { customers, totals, as_of } = agingData

    return (
      <div className="report-content">
        <div className="report-header-row">
          <h3><Clock size={20} /> Utang Aging Report</h3>
          <span className="report-as-of">As of {as_of}</span>
        </div>

        <div className="aging-summary">
          <div className="summary-card current">
            <div className="card-header">
              <span className="summary-label">Current</span>
              <Calendar size={16} className="card-icon" />
            </div>
            <span className="summary-value">{money(totals.current)}</span>
          </div>
          <div className="summary-card overdue-1-7">
            <div className="card-header">
              <span className="summary-label">1–7 Days</span>
              <History size={16} className="card-icon" />
            </div>
            <span className="summary-value">{money(totals.overdue_1_7)}</span>
          </div>
          <div className="summary-card overdue-8-30">
            <div className="card-header">
              <span className="summary-label">8–30 Days</span>
              <History size={16} className="card-icon" />
            </div>
            <span className="summary-value">{money(totals.overdue_8_30)}</span>
          </div>
          <div className="summary-card overdue-31-60">
            <div className="card-header">
              <span className="summary-label">31–60 Days</span>
              <History size={16} className="card-icon" />
            </div>
            <span className="summary-value">{money(totals.overdue_31_60)}</span>
          </div>
          <div className="summary-card overdue-60-plus">
            <div className="card-header">
              <span className="summary-label">60+ Days</span>
              <History size={16} className="card-icon" />
            </div>
            <span className="summary-value">{money(totals.overdue_60_plus)}</span>
          </div>
          <div className="summary-card total">
            <div className="card-header">
              <span className="summary-label">Total Outstanding</span>
              <Wallet size={16} className="card-icon" />
            </div>
            <span className="summary-value">{money(totals.total_outstanding)}</span>
          </div>
        </div>

        {customers.length === 0 ? (
          <div className="empty-state">
            <Users size={48} strokeWidth={1.5} />
            <p>No overdue balances found.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th className="numeric">Current</th>
                  <th className="numeric">1–7 Days</th>
                  <th className="numeric">8–30 Days</th>
                  <th className="numeric">31–60 Days</th>
                  <th className="numeric">60+ Days</th>
                  <th className="numeric total">Total</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.customer_id}>
                    <td>{customer.customer_name}</td>
                    <td>{customer.customer_phone ?? '—'}</td>
                    <td className="numeric">{money(customer.current)}</td>
                    <td className="numeric">{money(customer.overdue_1_7)}</td>
                    <td className="numeric">{money(customer.overdue_8_30)}</td>
                    <td className="numeric">{money(customer.overdue_31_60)}</td>
                    <td className="numeric">{money(customer.overdue_60_plus)}</td>
                    <td className="numeric total">{money(customer.total_outstanding)}</td>
                  </tr>
                ))}
                <tr className="totals-row">
                  <td colSpan={2}><strong>Totals</strong></td>
                  <td className="numeric"><strong>{money(totals.current)}</strong></td>
                  <td className="numeric"><strong>{money(totals.overdue_1_7)}</strong></td>
                  <td className="numeric"><strong>{money(totals.overdue_8_30)}</strong></td>
                  <td className="numeric"><strong>{money(totals.overdue_31_60)}</strong></td>
                  <td className="numeric"><strong>{money(totals.overdue_60_plus)}</strong></td>
                  <td className="numeric total"><strong>{money(totals.total_outstanding)}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  const renderCollectionsReport = () => {
    if (!collectionsData) return null
    const { series, grand_total, total_transactions, date_range, period: reportPeriod } = collectionsData

    return (
      <div className="report-content">
        <div className="report-header-row">
          <h3><TrendingUp size={20} /> Collections Report</h3>
          <span className="report-period">{reportPeriod.charAt(0).toUpperCase() + reportPeriod.slice(1)}</span>
        </div>

        <div className="collections-summary">
          <div className="summary-card total">
            <div className="card-header">
              <span className="summary-label">Total Collected</span>
              <TrendingUp size={16} className="card-icon" />
            </div>
            <span className="summary-value">{money(grand_total)}</span>
          </div>
          <div className="summary-card">
            <div className="card-header">
              <span className="summary-label">Transactions</span>
              <BarChart2 size={16} className="card-icon" />
            </div>
            <span className="summary-value">{total_transactions}</span>
          </div>
          <div className="summary-card">
            <div className="card-header">
              <span className="summary-label">Period</span>
              <Calendar size={16} className="card-icon" />
            </div>
            <span className="summary-value date-range">{date_range.start} to {date_range.end}</span>
          </div>
        </div>

        {series.length === 0 ? (
          <div className="empty-state">
            <Wallet size={48} strokeWidth={1.5} />
            <p>No collections found for this period.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>{reportPeriod.charAt(0).toUpperCase() + reportPeriod.slice(1)} Period</th>
                  <th className="numeric">Amount</th>
                  <th className="numeric">Transactions</th>
                </tr>
              </thead>
              <tbody>
                {series.map((period) => (
                  <tr key={period.period}>
                    <td>{period.period}</td>
                    <td className="numeric">{money(period.total_amount)}</td>
                    <td className="numeric">{period.transaction_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Customer breakdown for the selected period */}
        {series.length > 0 && (
          <div className="collections-breakdown">
            <details>
              <summary><Users size={16} /> View by Customer</summary>
              <div className="details-content">
                {series.map((period) => (
                  <div key={period.period} className="period-breakdown">
                    <h4>{period.period}</h4>
                    <table className="report-table small">
                      <thead>
                        <tr>
                          <th>Customer</th>
                          <th className="numeric">Amount</th>
                          <th className="numeric">Payments</th>
                        </tr>
                      </thead>
                      <tbody>
                        {period.by_customer.map((cust, idx) => (
                          <tr key={idx}>
                            <td>{cust.customer_name}</td>
                            <td className="numeric">{money(cust.amount)}</td>
                            <td className="numeric">{cust.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </details>
          </div>
        )}
      </div>
    )
  }

  const renderProductSalesReport = () => {
    if (!productSalesData) return null
    const { products, summary, date_range } = productSalesData

    return (
      <div className="report-content">
        <div className="report-header-row">
          <h3><Package size={20} /> Product Sales Report</h3>
          <span className="report-period">{date_range.start} to {date_range.end}</span>
        </div>

        <div className="sales-summary">
          <div className="summary-card total">
            <div className="card-header">
              <span className="summary-label">Revenue shown</span>
              <TrendingUp size={16} className="card-icon" />
            </div>
            <span className="summary-value">{money(summary.total_revenue)}</span>
          </div>
          <div className="summary-card">
            <div className="card-header">
              <span className="summary-label">Units Sold</span>
              <Package size={16} className="card-icon" />
            </div>
            <span className="summary-value">{summary.total_quantity}</span>
          </div>
          <div className="summary-card">
            <div className="card-header">
              <span className="summary-label">Transactions</span>
              <BarChart2 size={16} className="card-icon" />
            </div>
            <span className="summary-value">{summary.total_transactions}</span>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="empty-state">
            <Package size={48} strokeWidth={1.5} />
            <p>No sales found for this period.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="numeric">Qty Sold</th>
                  <th className="numeric">Revenue</th>
                  <th className="numeric">Avg Price</th>
                  <th className="numeric">Transactions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product, idx) => (
                  <tr key={idx}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            style={{ width: '1.75rem', height: '1.75rem', borderRadius: '0.4rem', objectFit: 'cover', flexShrink: 0, border: '1px solid #dce2d8' }}
                            loading="lazy"
                          />
                        ) : (
                          <span style={{ width: '1.75rem', height: '1.75rem', borderRadius: '0.4rem', background: '#f0f3e9', display: 'grid', placeItems: 'center', flexShrink: 0, color: '#61756a' }} aria-hidden="true">
                            <Package size={14} />
                          </span>
                        )}
                        <span>{product.name}</span>
                      </div>
                    </td>
                    <td className="numeric">{product.total_quantity}</td>
                    <td className="numeric">{money(product.total_revenue)}</td>
                    <td className="numeric">{money(product.avg_unit_price)}</td>
                    <td className="numeric">{product.transaction_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  const renderProfitLossReport = () => {
    if (!profitLossData) return null
    const { summary, monthly, date_range } = profitLossData

    return (
      <div className="report-content">
        <div className="report-header-row">
          <h3><LayoutGrid size={20} /> Utang &amp; Payment Summary</h3>
          <span className="report-period">{date_range.start} to {date_range.end}</span>
        </div>
        <p className="report-note">This compares ledger entries; it is not a profit calculation. Product costs and store expenses are not included.</p>

        <div className="pnl-summary">
          <div className="summary-card">
            <div className="card-header">
              <span className="summary-label">Utang Recorded</span>
              <TrendingDown size={16} className="card-icon utang" />
            </div>
            <span className="summary-value utang">{money(summary.utang_recorded)}</span>
          </div>
          <div className="summary-card">
            <div className="card-header">
              <span className="summary-label">Utang Count</span>
              <BarChart2 size={16} className="card-icon" />
            </div>
            <span className="summary-value">{summary.utang_count}</span>
          </div>
          <div className="summary-card">
            <div className="card-header">
              <span className="summary-label">Payments Collected</span>
              <TrendingUp size={16} className="card-icon payment" />
            </div>
            <span className="summary-value payment">{money(summary.payments_collected)}</span>
          </div>
          <div className="summary-card">
            <div className="card-header">
              <span className="summary-label">Payment Count</span>
              <BarChart2 size={16} className="card-icon" />
            </div>
            <span className="summary-value">{summary.payment_count}</span>
          </div>
          <div className="summary-card">
            <div className="card-header">
              <span className="summary-label">Outstanding Balance</span>
              <Wallet size={16} className="card-icon outstanding" />
            </div>
            <span className="summary-value outstanding">{money(summary.outstanding_balance)}</span>
          </div>
          <div className="summary-card net">
            <div className="card-header">
              <span className="summary-label">Payments minus utang</span>
              {Number(summary.net_position) >= 0 ? (
                <ArrowUpRight size={16} className="card-icon positive" />
              ) : (
                <ArrowDownRight size={16} className="card-icon negative" />
              )}
            </div>
            <span className={`summary-value ${Number(summary.net_position) >= 0 ? 'positive' : 'negative'}`}>
              {money(summary.net_position)}
            </span>
          </div>
        </div>

        {monthly.length > 0 && (
          <div className="monthly-breakdown">
            <h4><Calendar size={18} /> Monthly Breakdown</h4>
            <div className="table-wrapper">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th className="numeric">Utang</th>
                    <th className="numeric">Payments</th>
                    <th className="numeric">Net</th>
                  </tr>
                </thead>
                <tbody>
                  {monthly.map((month) => (
                    <tr key={month.month}>
                      <td>{month.month}</td>
                      <td className="numeric utang">{money(month.utang)}</td>
                      <td className="numeric payment">{money(month.payments)}</td>
                      <td className={`numeric ${Number(month.net) >= 0 ? 'positive' : 'negative'}`}>
                        {money(month.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    )
  }

  const renderFilters = () => {
    const showDateRange = activeTab !== 'aging'
    const showPeriod = activeTab === 'collections'
    const showAsOf = activeTab === 'aging'
    const showLimit = activeTab === 'product-sales'

    const tabs: { id: ReportTab; label: string; icon: LucideIcon }[] = [
      { id: 'aging', label: 'Utang Aging', icon: Clock },
      { id: 'collections', label: 'Collections', icon: TrendingUp },
      { id: 'product-sales', label: 'Product Sales', icon: Package },
      { id: 'profit-loss', label: 'Utang & Payments', icon: LayoutGrid },
    ]

    return (
      <div className="report-controls">
        <div className="report-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`report-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => handleTabChange(tab.id)}
            >
              <tab.icon size={18} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="report-filters">
          <div className="filters-header">
            <Filter size={16} />
            <span>Filters</span>
          </div>

          <div className="filters-grid">
            {showAsOf && (
              <div className="filter-group">
                <label htmlFor="as-of">As of Date</label>
                <input
                  id="as-of"
                  type="date"
                  value={asOfDate}
                  onChange={(e) => setAsOfDate(e.target.value)}
                />
              </div>
            )}

            {showDateRange && (
              <>
                <div className="filter-group">
                  <label htmlFor="start-date">Start Date</label>
                  <input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="filter-group">
                  <label htmlFor="end-date">End Date</label>
                  <input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}

            {showPeriod && (
              <div className="filter-group">
                <label htmlFor="period">Group By</label>
                <select
                  id="period"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as 'daily' | 'weekly' | 'monthly')}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            )}

            {showLimit && (
              <div className="filter-group">
                <label htmlFor="limit">Top Products</label>
                <input
                  id="limit"
                  type="number"
                  min="1"
                  max="100"
                  value={limit}
                  onChange={(e) => setLimit(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
                />
              </div>
            )}
          </div>

          <div className="filters-actions">
             <button
               className="export-btn"
               type="button"
               onClick={handleExportCsv}
               disabled={!canExport || loading}
               title="Export current report as CSV"
             >
               <Download size={16} />
               <span>Export CSV</span>
             </button>
             <button className="export-btn" type="button" onClick={() => window.print()} title="Print or save as PDF">
               <Printer size={16} />
               <span>Print / PDF</span>
             </button>
          </div>
        </div>
      </div>
    )
  }

  if (loading && !agingData && !collectionsData && !productSalesData && !profitLossData) {
    return (
      <div className="reports-page">
        <header className="ledger-page-heading">
          <div><p className="dashboard__eyebrow">Store insights</p><h1>Reports</h1></div>
        </header>
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Analyzing your store data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="reports-page">
      <header className="ledger-page-heading">
        <div>
          <p className="dashboard__eyebrow">Store insights</p>
          <h1>Reports</h1>
          <p>Review balances, collections and recorded product sales.</p>
        </div>
      </header>

      {error && <div className="error-message" role="alert">{error}</div>}

      {renderFilters()}

      <div className={`report-main-container ${loading ? 'loading-overlay' : ''}`}>
        {loading && <div className="data-refresh-indicator">Refreshing data...</div>}
        {activeTab === 'aging' && renderAgingReport()}
        {activeTab === 'collections' && renderCollectionsReport()}
        {activeTab === 'product-sales' && renderProductSalesReport()}
        {activeTab === 'profit-loss' && renderProfitLossReport()}
      </div>
    </div>
  )
}

export default Reports
