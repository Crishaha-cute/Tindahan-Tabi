import { Link, useSearchParams } from 'react-router-dom'
import { useState, useCallback, useEffect, useRef } from 'react'
import { deleteProduct, archiveProduct } from '../api/ledger'
import { useLedgerQuery } from '../hooks/use-ledger-query'
import type { Page, Product } from '../types/ledger'
import { money } from '../utils/format'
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
} from 'lucide-react'
import './products.css'

type SortField = 'name' | 'price' | 'stock' | 'created_at'
type SortDirection = 'asc' | 'desc'

function Products() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const [status, setStatus] = useState(searchParams.get('status') ?? 'active')
  const [sortField, setSortField] = useState<SortField>('created_at')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [deleting, setDeleting] = useState<number | null>(null)
  const [archiving, setArchiving] = useState<number | null>(null)
  const [bulkAction, setBulkAction] = useState<string>('')
  const [showFilters, setShowFilters] = useState(false)
  const [scanningBarcode, setScanningBarcode] = useState(false)
  const page = Number(searchParams.get('page') ?? '1')

  const params = new URLSearchParams()
  if (search) params.set('search', search)
  if (status !== 'active') params.set('status', status)
  if (sortField !== 'created_at') params.set('sort', sortField)
  if (sortDirection !== 'desc') params.set('order', sortDirection)
  params.set('page', String(page))

  const query = useLedgerQuery<Page<Product>>(`/api/products?${params}`)

  // Refs for dropdowns - used for keyboard navigation and outside click
  const dropdownRefs = useRef<Record<string, HTMLDivElement | null>>({})

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      // Check if click is outside any dropdown
      Object.values(dropdownRefs.current).forEach((ref) => {
        if (ref && ref.contains) {
          if (!ref.contains(target)) {
            const actionMenu = target.closest('.action-menu')
            const filterButton = target.closest('.btn-secondary[aria-controls="filter-panel"]')
            if (!actionMenu && !filterButton) {
              setShowFilters(false)
            }
          }
        }
      })
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const updateFilter = useCallback((nextSearch: string, nextStatus: string, nextPage: number, nextSort?: SortField, nextOrder?: SortDirection) => {
    const nextParams = new URLSearchParams()
    if (nextSearch) nextParams.set('search', nextSearch)
    if (nextStatus !== 'active') nextParams.set('status', nextStatus)
    if (nextSort && nextSort !== 'created_at') nextParams.set('sort', nextSort)
    if (nextOrder && nextOrder !== 'desc') nextParams.set('order', nextOrder)
    nextParams.set('page', String(nextPage))
    setSearchParams(nextParams, { replace: true })
  }, [setSearchParams])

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
    setDeleting(product.id)
    try {
      await deleteProduct(String(product.id))
      query.refresh()
    } finally {
      setDeleting(null)
    }
  }

  const handleArchive = async (product: Product) => {
    const action = product.is_active ? 'archive' : 'activate'
    if (!window.confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} "${product.name}"?`)) return
    setArchiving(product.id)
    try {
      await archiveProduct(String(product.id))
      query.refresh()
    } finally {
      setArchiving(null)
    }
  }

  const handleBulkAction = async () => {
    if (!bulkAction || selectedIds.size === 0) return
    const confirmMsg = bulkAction === 'archive' ? 'Archive selected products?' : 'Activate selected products?'
    if (!window.confirm(confirmMsg)) return
    setArchiving(-1) // bulk indicator
    try {
      for (const id of selectedIds) {
        await archiveProduct(String(id))
      }
      setSelectedIds(new Set())
      setBulkAction('')
      query.refresh()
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
    const products = query.data?.data ?? []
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

  const handleBarcodeScan = async () => {
    if (!('BarcodeDetector' in window)) {
      alert('Barcode scanning is not supported in this browser. Please use Chrome/Edge on Android or Safari on iOS.')
      return
    }
    setScanningBarcode(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      const video = document.createElement('video')
      video.srcObject = stream
      video.setAttribute('playsinline', 'true')
      video.play()
      await new Promise<void>((resolve, reject) => {
        video.onloadeddata = () => resolve()
        video.onerror = () => reject(new Error('Video load failed'))
        setTimeout(() => reject(new Error('Timeout')), 5000)
      })
      const barcodeDetector = new (window as any).BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39'] })
      const barcodes = await barcodeDetector.detect(video)
      stream.getTracks().forEach(track => track.stop())
      if (barcodes.length > 0) {
        const barcode = barcodes[0].rawValue
        setSearch(barcode)
        updateFilter(barcode, status, 1)
      } else {
        alert('No barcode detected. Try again.')
      }
    } catch (error) {
      console.error('Barcode scan error:', error)
      alert('Failed to scan barcode. Make sure you granted camera permission.')
    } finally {
      setScanningBarcode(false)
    }
  }

  const products = query.data?.data ?? []
  const meta = query.data?.meta

  const getStockStatus = (product: Product) => {
    if (product.stock <= 0) return { label: 'Out of Stock', className: 'stock-out' }
    if (product.stock <= product.low_stock_threshold) return { label: 'Low Stock', className: 'stock-low' }
    return { label: 'In Stock', className: 'stock-ok' }
  }

  const renderSortableHeader = (label: string, field: SortField) => (
    <th onClick={() => handleSort(field)} style={{ cursor: 'pointer', userSelect: 'none' }}>
      <div className="sortable-header">
        <span>{label}</span>
        {sortField === field && (
          <span className="sort-icon">
            {sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </span>
        )}
      </div>
    </th>
  )

  return (
    <main className="products-page">
      <header className="d-page-title">
        <h1>Products</h1>
        <div className="page-actions">
          <button
            type="button"
            className="btn-icon"
            onClick={handleBarcodeScan}
            disabled={scanningBarcode}
            title="Scan barcode to find product"
            aria-label="Scan barcode"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleBarcodeScan()
              }
            }}
          >
            {scanningBarcode ? <Loader2 size={18} className="spin" /> : <Barcode size={18} />}
          </button>
          <Link to="/products/new" className="btn-primary">
            <Plus size={18} />
            <span>Add Product</span>
          </Link>
        </div>
      </header>

      <div className="products-toolbar">
        <label className="search-input-wrapper">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              updateFilter(event.target.value, status, 1, sortField, sortDirection)
            }}
            aria-label="Search products"
          />
        </label>

        <div className="toolbar-actions">
          <button
            type="button"
            className={`btn-secondary ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters(!showFilters)}
            aria-expanded={showFilters}
            aria-controls="filter-panel"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setShowFilters(!showFilters)
              }
              if (e.key === 'Escape') {
                e.preventDefault()
                setShowFilters(false)
              }
            }}
          >
            <Filter size={18} />
            <span>Filters</span>
          </button>

          {selectedIds.size > 0 && (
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
          )}
        </div>
      </div>

      {showFilters && (
        <div id="filter-panel" className="filter-panel">
          <div className="filter-group">
            <label>Status</label>
            <select value={status} onChange={(e) => {
              setStatus(e.target.value)
              updateFilter(search, e.target.value, 1, sortField, sortDirection)
            }}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="all">All</option>
            </select>
          </div>
          <div className="filter-group">
            <label>Sort by</label>
            <select value={sortField} onChange={(e) => {
              setSortField(e.target.value as SortField)
              updateFilter(search, status, 1, e.target.value as SortField, sortDirection)
            }}>
              <option value="name">Name</option>
              <option value="price">Price</option>
              <option value="stock">Stock</option>
              <option value="created_at">Date Added</option>
            </select>
          </div>
          <div className="filter-group">
            <label>Order</label>
            <select value={sortDirection} onChange={(e) => {
              setSortDirection(e.target.value as SortDirection)
              updateFilter(search, status, 1, sortField, e.target.value as SortDirection)
            }}>
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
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
            <table className="products-table" role="grid">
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
                  <th>Product</th>
                  {renderSortableHeader('SKU', 'name')}
                  {renderSortableHeader('Unit', 'name')}
                  {renderSortableHeader('Price', 'price')}
                  {renderSortableHeader('Stock', 'stock')}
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
                        <div className="action-menu" data-product-id={product.id} ref={(el) => { if (el) dropdownRefs.current[product.id] = el; }}>
                          <button
                            type="button"
                            className="btn-icon-only"
                            aria-expanded="false"
                            aria-haspopup="true"
                            aria-label={`Actions for ${product.name}`}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                e.currentTarget.dispatchEvent(new MouseEvent('click'))
                              }
                            }}
                          >
                            <MoreVertical size={18} />
                          </button>
                          <div className="action-dropdown" role="menu" id={`dropdown-${product.id}`}>
                            <Link to={`/products/${product.id}/edit`} className="dropdown-item" role="menuitem" onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                              }
                            }}>
                              <Edit size={16} /> Edit
                            </Link>
                            <button
                              type="button"
                              className="dropdown-item"
                              role="menuitem"
                              onClick={() => navigator.clipboard.writeText(String(product.id))}
                              title="Copy product ID"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  navigator.clipboard.writeText(String(product.id))
                                }
                              }}
                            >
                              <Copy size={16} /> Copy ID
                            </button>
                            <button
                              type="button"
                              className="dropdown-item"
                              role="menuitem"
                              onClick={() => handleArchive(product)}
                              disabled={archiving === product.id || archiving === -1}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  handleArchive(product)
                                }
                              }}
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
                              role="menuitem"
                              onClick={() => handleDelete(product)}
                              disabled={deleting === product.id}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  handleDelete(product)
                                }
                              }}
                            >
                              <Trash2 size={16} /> Delete
                            </button>
                          </div>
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
                onClick={() => updateFilter(search, status, page - 1, sortField, sortDirection)}
              >
                Previous
              </button>
              <span>Page {meta.current_page} of {meta.last_page} ({meta.total} products)</span>
              <button
                type="button"
                disabled={page >= meta.last_page}
                onClick={() => updateFilter(search, status, page + 1, sortField, sortDirection)}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </main>
  )
}

export default Products