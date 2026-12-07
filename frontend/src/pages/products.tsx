import { Link, useSearchParams } from 'react-router-dom'
import { useState, useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { apiProblem, deleteProduct, saveProduct } from '../api/ledger'
import BarcodeScannerModal from '../components/barcode-scanner-modal'
import { useNotice } from '../components/ledger-context'
import { useLedgerQuery } from '../hooks/use-ledger-query'
import type { Page, Product, ProductInput } from '../types/ledger'
import { dateTime, money } from '../utils/format'
import {
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  Barcode,
  Trash2,
  Archive,
  RotateCcw,
  AlertTriangle,
  Package,
  MoreVertical,
  Copy,
  Plus,
  Loader2,
  Edit,
  X,
} from 'lucide-react'
import './products.css'

type SortField = 'name' | 'price' | 'stock' | 'created_at'
type SortDirection = 'asc' | 'desc'

function productInput(product: Product, is_active = product.is_active): ProductInput {
  return {
    name: product.name,
    category: product.category,
    sku: product.sku,
    unit: product.unit,
    price: product.price,
    stock: product.stock,
    low_stock_threshold: product.low_stock_threshold,
    description: product.description,
    image_url: product.image_url,
    is_active,
  }
}

function Products() {
  const notify = useNotice()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const rawStatus = searchParams.get('status')
  const status =
    rawStatus === 'inactive' || rawStatus === 'low_stock' || rawStatus === 'all'
      ? rawStatus
      : 'active'
  const rawCategory = searchParams.get('category') ?? ''
  const category =
    rawCategory === 'Food' ||
    rawCategory === 'Beverages' ||
    rawCategory === 'Hygiene' ||
    rawCategory === 'Household & Cleaning'
      ? rawCategory
      : ''
  const [sortField, setSortField] = useState<SortField>('created_at')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [deleting, setDeleting] = useState<number | null>(null)
  const [archiving, setArchiving] = useState<number | null>(null)
  const [bulkAction, setBulkAction] = useState<string>('')
  const [showFilters, setShowFilters] = useState(false)
  const [scanningBarcode, setScanningBarcode] = useState(false)
  const [openMenuId, setOpenMenuId] = useState<number | null>(null)
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number; maxHeight: number } | null>(null)
  const [actionError, setActionError] = useState('')
  const page = Number(searchParams.get('page') ?? '1')

  const params = new URLSearchParams()
  if (search.trim()) params.set('search', search.trim())
  params.set('status', status)
  if (category) params.set('category', category)
  params.set('sort', sortField)
  params.set('direction', sortDirection)
  params.set('page', String(page))

  const query = useLedgerQuery<Page<Product>>(`/api/products?${params}`)

  // Refs for dropdowns - used for keyboard navigation and outside click
  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('.action-menu') && !target.closest('.action-dropdown')) {
        setOpenMenuId(null)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const updateFilter = useCallback((nextSearch: string, nextStatus: string, nextPage: number, nextCategory = category) => {
    setSelectedIds(new Set())
    const nextParams = new URLSearchParams()
    if (nextSearch.trim()) nextParams.set('search', nextSearch.trim())
    nextParams.set('status', nextStatus)
    if (nextCategory) nextParams.set('category', nextCategory)
    nextParams.set('page', String(nextPage))
    setSearchParams(nextParams, { replace: true })
  }, [category, setSearchParams])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return
    setActionError('')
    setDeleting(product.id)
    try {
      await deleteProduct(String(product.id))
      setOpenMenuId(null)
      notify({ type: 'success', title: 'Product deleted', message: `${product.name} was removed from your catalogue.` })
      query.refresh()
    } catch (error) {
      setActionError(apiProblem(error).message)
    } finally {
      setDeleting(null)
    }
  }

  const handleArchive = async (product: Product) => {
    const action = product.is_active ? 'archive' : 'activate'
    if (!window.confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} "${product.name}"?`)) return
    setActionError('')
    setArchiving(product.id)
    try {
      await saveProduct(productInput(product, !product.is_active), String(product.id))
      setOpenMenuId(null)
      notify({
        type: 'success',
        title: product.is_active ? 'Product archived' : 'Product activated',
        message: `${product.name} was ${product.is_active ? 'archived' : 'activated'}.`,
      })
      query.refresh()
    } catch (error) {
      setActionError(apiProblem(error).message)
    } finally {
      setArchiving(null)
    }
  }

  const handleBulkAction = async () => {
    if (!bulkAction || selectedIds.size === 0) return
    const confirmMsg = bulkAction === 'archive' ? 'Archive selected products?' : 'Activate selected products?'
    if (!window.confirm(confirmMsg)) return
    setArchiving(-1) // bulk indicator
    setActionError('')
    try {
      const selectedProducts = (query.data?.data ?? []).filter((product) => selectedIds.has(product.id))
      for (const product of selectedProducts) {
        await saveProduct(productInput(product, bulkAction === 'activate'), String(product.id))
      }
      setSelectedIds(new Set())
      setBulkAction('')
      notify({ type: 'success', title: 'Products updated', message: `${selectedProducts.length} products were updated.` })
      query.refresh()
    } catch (error) {
      setActionError(apiProblem(error).message)
    } finally {
      setArchiving(null)
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAllRef = useRef<HTMLInputElement>(null)

  const toggleSelectAll = () => {
    const products = [...(query.data?.data ?? [])].sort((left, right) => {
      const direction = sortDirection === 'asc' ? 1 : -1
      if (sortField === 'price') return (Number(left.price) - Number(right.price)) * direction
      if (sortField === 'stock') return (left.stock - right.stock) * direction
      if (sortField === 'created_at') return left.created_at.localeCompare(right.created_at) * direction
      return left.name.localeCompare(right.name) * direction
    })
    if (selectedIds.size === products.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(products.map(p => p.id)))
    }
  }

  // Sync indeterminate state
  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = selectedIds.size > 0 && selectedIds.size < (query.data?.data?.length ?? 0)
    }
  }, [selectedIds, query.data?.data?.length])

  const handleBarcodeScan = () => {
    setScanningBarcode(true)
  }

  const rawProducts = query.data?.data ?? []
  const products = [...rawProducts].sort((a, b) => {
    const dir = sortDirection === 'asc' ? 1 : -1
    if (sortField === 'name') return a.name.localeCompare(b.name) * dir
    if (sortField === 'price') return (Number(a.price) - Number(b.price)) * dir
    if (sortField === 'stock') return (a.stock - b.stock) * dir
    return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir
  })
  const meta = query.data?.meta

  const getStockStatus = (product: Product) => {
    if (product.stock <= 0) return { label: 'Out of Stock', className: 'stock-out' }
    if (product.stock <= product.low_stock_threshold) return { label: 'Low Stock', className: 'stock-low' }
    return { label: 'In Stock', className: 'stock-ok' }
  }

  const renderSortableHeader = (label: string, field: SortField) => (
    <th aria-sort={sortField === field ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="sortable-header" onClick={() => handleSort(field)}>
        <span>{label}</span>
        {sortField === field && (
          <span className="sort-icon">
            {sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </span>
        )}
      </button>
    </th>
  )

  return (
    <div className="products-page">
      <header className="ledger-page-heading">
        <div>
          <p className="dashboard__eyebrow">Inventory</p>
          <h1>Products</h1>
          <p>Keep your catalogue and stock details organized.</p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn-icon"
            onClick={handleBarcodeScan}
            title="Scan barcode to find product"
            aria-label="Scan barcode"
          >
            <Barcode size={18} />
          </button>
          <Link to="/products/new" className="btn-primary">
            <Plus size={18} />
            <span>Add Product</span>
          </Link>
        </div>
      </header>

      {actionError && <div className="error-message" role="alert">{actionError}</div>}
      <div className="products-toolbar">
        <div className="products-search-bar">
          <button
            type="button"
            className={`filter-icon-btn ${status !== 'active' || category !== '' ? 'active' : ''}`}
            onClick={() => setShowFilters(true)}
            title="Filters"
            aria-label="Open filters"
            aria-expanded={showFilters}
            aria-controls="filter-modal"
          >
            <Filter size={18} />
          </button>
          <label className="search-input-wrapper">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                updateFilter(event.target.value, status, 1)
              }}
              aria-label="Search products"
            />
          </label>
        </div>

        {selectedIds.size > 0 && (
          <div className="toolbar-actions">
            <div className="bulk-actions">
              <span>{selectedIds.size} selected</span>
              <select value={bulkAction} onChange={(e) => setBulkAction(e.target.value)} aria-label="Bulk action">
                <option value="">Bulk action…</option>
                <option value="archive">Archive</option>
                <option value="activate">Activate</option>
              </select>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleBulkAction}
                disabled={!bulkAction || archiving !== null}
              >
                {archiving !== null ? 'Applying...' : 'Apply'}
              </button>
            </div>
          </div>
        )}
      </div>

      {showFilters && (
        <div
          className="filter-modal-backdrop"
          onClick={() => setShowFilters(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setShowFilters(false)
          }}
        >
          <div
            id="filter-modal"
            className="filter-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="filter-modal-header">
              <div className="filter-modal-title-wrap">
                <Filter size={18} aria-hidden="true" />
                <h2 id="filter-modal-title">Filter Products</h2>
              </div>
              <button
                type="button"
                className="filter-modal-close"
                onClick={() => setShowFilters(false)}
                aria-label="Close filters"
              >
                <X size={18} />
              </button>
            </div>

            <div className="filter-modal-body">
              <div className="filter-group">
                <label htmlFor="filter-status">Status</label>
                <select
                  id="filter-status"
                  value={status}
                  onChange={(e) => {
                    updateFilter(search, e.target.value, 1)
                  }}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="low_stock">Low stock</option>
                  <option value="all">All</option>
                </select>
              </div>
              <div className="filter-group">
                <label htmlFor="filter-category">Category</label>
                <select
                  id="filter-category"
                  value={category}
                  onChange={(e) => {
                    updateFilter(search, status, 1, e.target.value)
                  }}
                >
                  <option value="">All categories</option>
                  <option value="Food">Food</option>
                  <option value="Beverages">Beverages</option>
                  <option value="Hygiene">Hygiene</option>
                  <option value="Household & Cleaning">Household &amp; Cleaning</option>
                </select>
              </div>
              <div className="filter-group">
                <label htmlFor="filter-sort">Sort</label>
                <select
                  id="filter-sort"
                  value={sortField}
                  onChange={(e) => {
                    setSortField(e.target.value as SortField)
                    updateFilter(search, status, 1)
                  }}
                >
                  <option value="name">Name</option>
                  <option value="price">Price</option>
                  <option value="stock">Stock</option>
                  <option value="created_at">Date Added</option>
                </select>
              </div>
              <div className="filter-group">
                <label htmlFor="filter-order">Order</label>
                <select
                  id="filter-order"
                  value={sortDirection}
                  onChange={(e) => {
                    setSortDirection(e.target.value as SortDirection)
                    updateFilter(search, status, 1)
                  }}
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                </select>
              </div>
            </div>

            <div className="filter-modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSortField('created_at')
                  setSortDirection('desc')
                  updateFilter(search, 'active', 1, '')
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setShowFilters(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {query.loading && (
        <div className="loading-state">
          <Loader2 size={32} className="spin" />
          <p>Loading products…</p>
        </div>
      )}

      {query.error && <div className="error-message" role="alert">{query.error}</div>}

      {!query.loading && !query.error && products.length === 0 && (
        <div className="empty-state">
          <Package size={48} strokeWidth={1.5} />
          <h3>No products found</h3>
          <p>{search ? 'Try adjusting your search or filters.' : 'Add your first product to get started.'}</p>
          {!search && <Link to="/products/new" className="btn-primary"><Plus size={18} /> Add Product</Link>}
        </div>
      )}

      {!query.loading && !query.error && products.length > 0 && (
        <>
          {selectedIds.size > 0 && (
            <div className="bulk-banner" role="status" aria-live="polite">
              <span>{selectedIds.size} product{selectedIds.size !== 1 ? 's' : ''} selected</span>
              <button type="button" onClick={() => setSelectedIds(new Set())} aria-label="Clear selection">
                <RotateCcw size={16} />
              </button>
            </div>
          )}

          <div className="table-wrapper">
            <table className="products-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={selectedIds.size === products.length && products.length > 0}
                      onChange={toggleSelectAll}
                      aria-label="Select all products"
                    />
                  </th>
                  {renderSortableHeader('Product', 'name')}
                  <th>SKU</th>
                  <th>Unit</th>
                  {renderSortableHeader('Price', 'price')}
                  {renderSortableHeader('Stock', 'stock')}
                  {renderSortableHeader('Date added', 'created_at')}
                  <th>Status</th>
                  <th style={{ width: 100 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const stockStatus = getStockStatus(product)
                  return (
                    <tr key={product.id} className={product.is_active ? '' : 'inactive'}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(product.id)}
                          onChange={() => toggleSelect(product.id)}
                          aria-label={`Select ${product.name}`}
                        />
                      </td>
                      <td className="product-cell">
                        {product.image_url && (
                          <img src={product.image_url} alt="" className="product-thumb" loading="lazy" />
                        )}
                        <div className="product-info">
                          <strong>{product.name}</strong>
                          {product.category && <span className="product-sku">{product.category}</span>}
                          {product.description && <span className="product-desc">{product.description}</span>}
                          {product.sku && <span className="product-sku">SKU: {product.sku}</span>}
                        </div>
                      </td>
                      <td>{product.sku ?? '—'}</td>
                      <td>{product.unit}</td>
                      <td className="numeric">{money(product.price)}</td>
                      <td className="numeric">
                        <span className={`stock-badge ${stockStatus.className}`}>
                          {product.stock} {product.unit}
                        </span>
                      </td>
                      <td>{dateTime(product.created_at)}</td>
                      <td>
                        <span className={`status-badge ${product.is_active ? 'active' : 'inactive'}`}>
                          {product.is_active ? 'Active' : 'Inactive'}
                        </span>
                        {product.is_low_stock && (
                          <span className="low-stock-indicator" title="Low stock">
                            <AlertTriangle size={12} />
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="action-menu">
                          <button
                            type="button"
                            className="btn-icon-only"
                            aria-expanded={openMenuId === product.id}
                            aria-haspopup="true"
                            aria-label={`Actions for ${product.name}`}
                            aria-controls={`dropdown-${product.id}`}
                            onClick={(event) => {
                              if (openMenuId === product.id) {
                                setOpenMenuId(null)
                                return
                              }
                              const rect = event.currentTarget.getBoundingClientRect()
                              const spaceBelow = window.innerHeight - rect.bottom - 12
                              const spaceAbove = rect.top - 12
                              const openUp = spaceBelow < 160 && spaceAbove > spaceBelow
                              const availableHeight = Math.max(120, Math.min(180, openUp ? spaceAbove : spaceBelow))
                              setMenuPosition({
                                top: openUp ? rect.top - availableHeight - 4 : rect.bottom + 4,
                                right: Math.max(12, window.innerWidth - rect.right),
                                maxHeight: availableHeight,
                              })
                              setOpenMenuId(product.id)
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Escape') setOpenMenuId(null)
                            }}
                          >
                            <MoreVertical size={18} />
                          </button>
                          {openMenuId === product.id && menuPosition && createPortal(
                            <div
                              className="action-dropdown action-dropdown--portal"
                              id={`dropdown-${product.id}`}
                              style={{
                                top: `${menuPosition.top}px`,
                                right: `${menuPosition.right}px`,
                                maxHeight: `${menuPosition.maxHeight}px`,
                              }}
                            >
                              <Link to={`/products/${product.id}/edit`} className="dropdown-item" onClick={() => setOpenMenuId(null)}>
                                <Edit size={16} /> Edit
                              </Link>
                              <button
                                type="button"
                                className="dropdown-item"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(String(product.id))
                                    setOpenMenuId(null)
                                    notify({ type: 'success', title: 'Product ID copied', message: product.id.toString() })
                                  } catch {
                                    setActionError('Could not copy the product ID. Check your browser clipboard permissions.')
                                  }
                                }}
                                title="Copy product ID"
                              >
                                <Copy size={16} /> Copy ID
                              </button>
                              <button
                                type="button"
                                className="dropdown-item"
                                onClick={() => handleArchive(product)}
                                disabled={archiving === product.id || archiving === -1}
                              >
                                {product.is_active ? (
                                  <>
                                    <Archive size={16} />
                                    Archive
                                  </>
                                ) : (
                                  <>
                                    <RotateCcw size={16} />
                                    Activate
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                className="dropdown-item danger"
                                onClick={() => handleDelete(product)}
                                disabled={deleting === product.id}
                              >
                                <Trash2 size={16} /> Delete
                              </button>
                            </div>,
                            document.body,
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {meta && meta.last_page > 1 && (
            <nav className="pagination" aria-label="Products pages">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateFilter(search, status, page - 1)}
              >
                Previous
              </button>
              <span>Page {meta.current_page} of {meta.last_page} ({meta.total} products)</span>
              <button
                type="button"
                disabled={page >= meta.last_page}
                onClick={() => updateFilter(search, status, page + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}

      <BarcodeScannerModal
        open={scanningBarcode}
        title="Scan Barcode to Find Product"
        onClose={() => setScanningBarcode(false)}
        onDetected={(barcode) => {
          setSearch(barcode)
          updateFilter(barcode, status, 1)
        }}
      />
    </div>
  )
}

export default Products