import { useEffect, useState, type FormEvent, useRef, useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../api/axios'
import { apiProblem, saveProduct } from '../api/ledger'
import BarcodeScannerModal from '../components/barcode-scanner-modal'
import type { Product, ProductInput, Result } from '../types/ledger'
import {
  Image,
  X,
  Loader2,
  Barcode,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  Copy,
  MoreVertical,
  Trash2,
  Archive,
} from 'lucide-react'
import './product-form.css'

function ProductForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditing = Boolean(id)
  const [formData, setFormData] = useState<ProductInput>({
    name: '',
    category: '',
    sku: '',
    unit: 'pcs',
    price: '0.00',
    stock: 0,
    low_stock_threshold: 5,
    description: '',
    image_url: '',
    is_active: true,
  })
  const [originalData, setOriginalData] = useState<ProductInput | null>(null)
  const [errors, setErrors] = useState<Partial<Record<keyof ProductInput, string>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const [showActions, setShowActions] = useState(false)
  const [scannerOpen, setScannerOpen] = useState(false)
  const dropdownRefs = useRef<Record<string, HTMLDivElement | null>>({})

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      // Check if click is outside any dropdown
      Object.values(dropdownRefs.current).forEach(ref => {
        if (ref && !ref.contains(target)) {
          const actionMenu = target.closest('.action-menu')
          if (!actionMenu) {
            setShowActions(false)
          }
        }
      })
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imagePreviewRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    api.get<Result<Product>>(`/api/products/${id}`, { signal: controller.signal })
      .then(({ data }) => {
        const product = data.data
        const dataToSet = {
          name: product.name,
          category: product.category ?? '',
          sku: product.sku ?? '',
          unit: product.unit,
          price: product.price,
          stock: product.stock,
          low_stock_threshold: product.low_stock_threshold,
          description: product.description ?? '',
          image_url: product.image_url ?? '',
          is_active: product.is_active,
        }
        setFormData(dataToSet)
        setOriginalData(dataToSet)
        if (product.image_url) setImagePreview(product.image_url)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setSubmitError(apiProblem(error).message)
      })
    return () => controller.abort()
  }, [id])

  const handleChange = useCallback((field: keyof ProductInput, value: string | number | boolean) => {
    setFormData((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    setSubmitError('')
  }, [])

  const isValidUrl = (url: string) => {
    if (url.startsWith('/storage/')) return true
    try {
      const parsed = new URL(url)
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
    } catch {
      return false
    }
  }

  const validateForm = () => {
    const newErrors: Partial<Record<keyof ProductInput, string>> = {}

    if (!formData.name || !formData.name.trim()) {
      newErrors.name = 'Product name is required'
    } else if (formData.name.trim().length > 255) {
      newErrors.name = 'Product name must not exceed 255 characters'
    }

    if (!formData.unit || !formData.unit.trim()) {
      newErrors.unit = 'Unit is required'
    } else if (formData.unit.trim().length > 20) {
      newErrors.unit = 'Unit must not exceed 20 characters'
    }

    if (formData.price === undefined || formData.price === null || String(formData.price).trim() === '') {
      newErrors.price = 'Price is required'
    } else {
      const price = Number(formData.price)
      if (isNaN(price) || price < 0) {
        newErrors.price = 'Price must be a valid positive number'
      }
    }

    const rawStock = formData.stock as unknown as string | number
    if (rawStock === '' || rawStock === undefined || rawStock === null || isNaN(Number(rawStock)) || Number(rawStock) < 0) {
      newErrors.stock = 'Stock must be 0 or greater'
    } else if (!Number.isInteger(Number(rawStock))) {
      newErrors.stock = 'Stock must be a whole number (e.g. 1, 5, 10)'
    }

    const rawThreshold = formData.low_stock_threshold as unknown as string | number
    if (rawThreshold === '' || rawThreshold === undefined || rawThreshold === null || isNaN(Number(rawThreshold)) || Number(rawThreshold) < 0) {
      newErrors.low_stock_threshold = 'Threshold must be 0 or greater'
    } else if (!Number.isInteger(Number(rawThreshold))) {
      newErrors.low_stock_threshold = 'Threshold must be a whole number (e.g. 1, 5, 10)'
    }

    if (formData.image_url && formData.image_url.trim()) {
      if (!isValidUrl(formData.image_url.trim())) {
        newErrors.image_url = 'Image URL must be a valid web link starting with http:// or https://'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validateForm()) return
    setSubmitting(true)
    setSubmitError('')

    const payload: ProductInput = {
      ...formData,
      name: formData.name.trim(),
      category: formData.category && formData.category.trim() ? formData.category.trim() : null,
      sku: formData.sku && formData.sku.trim() ? formData.sku.trim() : null,
      unit: formData.unit.trim(),
      price: String(Number(formData.price).toFixed(2)),
      stock: Math.floor(Number(formData.stock) || 0),
      low_stock_threshold: Math.floor(Number(formData.low_stock_threshold) || 0),
      description: formData.description && formData.description.trim() ? formData.description.trim() : null,
      image_url: formData.image_url && formData.image_url.trim() ? formData.image_url.trim() : null,
      is_active: formData.is_active ?? true,
    }

    try {
      await saveProduct(payload, id)
      navigate('/products', { replace: true })
    } catch (error: unknown) {
      const problem = apiProblem(error)
      setErrors(problem.fields as Partial<Record<keyof ProductInput, string>>)
      setSubmitError(problem.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleImageUrlChange = (url: string) => {
    handleChange('image_url', url)
    setImagePreview(url || null)
  }

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, image_url: 'Please select an image file' }))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image_url: 'Image must be less than 5MB' }))
      return
    }

    setUploadingImage(true)
    setErrors((prev) => {
      if (!prev.image_url) return prev
      const next = { ...prev }
      delete next.image_url
      return next
    })

    const reader = new FileReader()
    reader.onload = (e) => setImagePreview(e.target?.result as string)
    reader.readAsDataURL(file)

    try {
      await api.get('/sanctum/csrf-cookie', { timeout: 15000 })
      const payload = new FormData()
      payload.append('image', file)
      const { data } = await api.post<{ url: string }>('/api/products/image', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 30000,
      })
      handleChange('image_url', data.url)
      setImagePreview(data.url)
    } catch (error) {
      const problem = apiProblem(error)
      setErrors((prev) => ({
        ...prev,
        image_url: problem.message || 'Failed to upload image. Please try again.',
      }))
      setImagePreview(formData.image_url || null)
    } finally {
      setUploadingImage(false)
    }
  }

  const clearImage = () => {
    handleChange('image_url', '')
    setImagePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleDelete = async () => {
    if (!id) return
    if (!window.confirm('Delete this product? This cannot be undone.')) return
    setDeleting(true)
    try {
      await api.delete(`/api/products/${id}`)
      navigate('/products', { replace: true })
    } catch (error) {
      setSubmitError(apiProblem(error).message)
    } finally {
      setDeleting(false)
    }
  }

  const handleArchive = async () => {
    if (!id) return
    const action = formData.is_active ? 'archive' : 'activate'
    if (!window.confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} this product?`)) return
    setArchiving(true)
    try {
      await saveProduct({ ...formData, is_active: !formData.is_active }, id)
      navigate('/products', { replace: true })
    } catch (error) {
      setSubmitError(apiProblem(error).message)
    } finally {
      setArchiving(false)
    }
  }

  const handleBarcodeScan = () => {
    setScannerOpen(true)
  }

  const handleDuplicate = async () => {
    if (!id || !originalData) return
    setSubmitting(true)
    try {
      const result = await saveProduct({
        ...formData,
        name: `${formData.name.slice(0, 249)} (copy)`,
        sku: '',
        is_active: true,
      })
      navigate(`/products/${result.data.id}/edit`, { replace: true })
    } catch (error) {
      setSubmitError(apiProblem(error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const hasChanges = originalData && JSON.stringify(formData) !== JSON.stringify(originalData)
  const errorSummaryRef = useRef<HTMLDivElement>(null)

  // Focus error summary on validation failure
  useEffect(() => {
    if (Object.keys(errors).length > 0 && errorSummaryRef.current) {
      errorSummaryRef.current.focus()
    }
  }, [errors])

  return (
    <div className="product-form-page">
      <div className="ledger-page-heading product-page-heading">
        <Link to="/products" className="d-page-title__back">Back</Link>
        <div className="d-page-title__content">
          <h1>{isEditing ? 'Edit Product' : 'Add Product'}</h1>
          {isEditing && hasChanges && (
            <span className="unsaved-badge">Unsaved changes</span>
          )}
        </div>
        {isEditing && (
          <div className="d-page-title__actions">
            <div className="action-menu" ref={(el) => { if (el) dropdownRefs.current.actions = el; }}>
              <button
                type="button"
                className="btn-icon-only"
                aria-expanded={showActions}
                aria-haspopup="true"
                onClick={() => setShowActions(!showActions)}
                disabled={!originalData || submitting}
                aria-label="More actions"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setShowActions(!showActions)
                  }
                  if (e.key === 'Escape') {
                    e.preventDefault()
                    setShowActions(false)
                  }
                }}
              >
                <MoreVertical size={18} />
              </button>
              <div className="action-dropdown" role="menu" id="action-dropdown" hidden={!showActions}>
                <button
                  type="button"
                  className="dropdown-item"
                  role="menuitem"
                  onClick={handleDuplicate}
                  disabled={submitting}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleDuplicate()
                    }
                  }}
                >
                  <Copy size={16} /> Duplicate
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  role="menuitem"
                  onClick={handleArchive}
                  disabled={archiving}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleArchive()
                    }
                  }}
                >
                  {formData.is_active ? (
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
                  onClick={handleDelete}
                  disabled={deleting}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleDelete()
                    }
                  }}
                >
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {submitError && <div className="error-message" role="alert">{submitError}</div>}

      {Object.entries(errors).filter(([, message]) => Boolean(message)).length > 0 && (
        <div
          ref={errorSummaryRef}
          className="error-summary"
          role="alert"
          tabIndex={-1}
        >
          <h3>There are errors in the form</h3>
          <ul>
            {Object.entries(errors)
              .filter(([, message]) => Boolean(message))
              .map(([field, message]) => (
                <li key={field}>
                  <a href={`#${field}`} onClick={(e) => {
                    e.preventDefault()
                    const target = document.getElementById(field)
                    target?.focus()
                  }}>
                    {message}
                  </a>
                </li>
              ))}
          </ul>
        </div>
      )}

      <form onSubmit={handleSubmit} className="d-form">
        <div className="form-grid">
          <div className="form-section">
            <h2>Basic Information</h2>
            <label>
              Name <span className="required">*</span>
              <input
                id="name"
                value={formData.name}
                onChange={(event) => handleChange('name', event.target.value)}
                required
                placeholder="e.g., Coca Cola 500ml"
                autoFocus
                aria-describedby={errors.name ? 'name-error' : undefined}
              />
            </label>
            {errors.name && <p id="name-error" className="field-error" role="alert">{errors.name}</p>}

            <label>
              Category
              <select
                id="category"
                value={formData.category ?? ''}
                onChange={(event) => handleChange('category', event.target.value)}
                aria-describedby={errors.category ? 'category-error' : undefined}
              >
                <option value="">Select category (optional)</option>
                <option value="Food">Food</option>
                <option value="Beverages">Beverages</option>
                <option value="Hygiene">Hygiene</option>
                <option value="Household & Cleaning">Household &amp; Cleaning</option>
              </select>
            </label>
            {errors.category && <p id="category-error" className="field-error" role="alert">{errors.category}</p>}

            <div className="field-row">
              <label>
                SKU
                <div className="input-with-icon">
                  <input
                    id="sku"
                    value={formData.sku ?? ''}
                    onChange={(event) => handleChange('sku', event.target.value)}
                    placeholder="Auto or manual"
                    aria-describedby={errors.sku ? 'sku-error' : undefined}
                  />
                  <button
                    type="button"
                    className="btn-icon-small"
                    onClick={handleBarcodeScan}
                    aria-label="Scan barcode for SKU"
                    title="Scan barcode"
                  >
                    <Barcode size={16} />
                  </button>
                </div>
              </label>
              <label>
                Unit <span className="required">*</span>
                <input
                  id="unit"
                  value={formData.unit}
                  onChange={(event) => handleChange('unit', event.target.value)}
                  required
                  placeholder="pcs"
                  list="unit-suggestions"
                  aria-describedby={errors.unit ? 'unit-error' : undefined}
                />
              </label>
            </div>
            {errors.sku && <p id="sku-error" className="field-error" role="alert">{errors.sku}</p>}
            {errors.unit && <p id="unit-error" className="field-error" role="alert">{errors.unit}</p>}
            <datalist id="unit-suggestions">
              <option value="pcs" />
              <option value="pack" />
              <option value="box" />
              <option value="bottle" />
              <option value="can" />
              <option value="sachet" />
              <option value="kg" />
              <option value="g" />
              <option value="L" />
              <option value="ml" />
            </datalist>

            <label>
              Description
              <textarea
                id="description"
                value={formData.description ?? ''}
                onChange={(event) => handleChange('description', event.target.value)}
                rows={3}
                placeholder="Optional description, ingredients, etc."
              />
            </label>
          </div>

          <div className="form-section">
            <h2>Pricing & Inventory</h2>
            <div className="field-row">
              <label>
                Price <span className="required">*</span>
                <div className="input-with-prefix">
                  <span className="currency-prefix">₱</span>
                  <input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={(event) => handleChange('price', event.target.value)}
                    required
                    placeholder="0.00"
                    aria-describedby={errors.price ? 'price-error' : undefined}
                  />
                </div>
              </label>
              {errors.price && <p id="price-error" className="field-error" role="alert">{errors.price}</p>}
            </div>

            <div className="field-row">
              <label>
                Stock <span className="required">*</span>
                <input
                  id="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={formData.stock ?? 0}
                  onChange={(event) => handleChange('stock', event.target.value === '' ? '' : Number(event.target.value))}
                  required
                  aria-describedby={errors.stock ? 'stock-error' : undefined}
                />
              </label>
              <label>
                Low Stock Threshold <span className="required">*</span>
                <input
                  id="low_stock_threshold"
                  type="number"
                  min="0"
                  step="1"
                  value={formData.low_stock_threshold ?? 5}
                  onChange={(event) => handleChange('low_stock_threshold', event.target.value === '' ? '' : Number(event.target.value))}
                  required
                  aria-describedby={errors.low_stock_threshold ? 'threshold-error' : undefined}
                />
              </label>
            </div>
            {errors.stock && <p id="stock-error" className="field-error" role="alert">{errors.stock}</p>}
            {errors.low_stock_threshold && <p id="threshold-error" className="field-error" role="alert">{errors.low_stock_threshold}</p>}

            <div className="stock-indicator">
              <span className="indicator-label">Stock Status:</span>
              <span className={`indicator-value ${formData.stock <= 0 ? 'out' : formData.stock <= formData.low_stock_threshold ? 'low' : 'ok'}`}>
                {formData.stock <= 0 ? (
                  <>
                    <AlertTriangle size={14} /> Out of Stock
                  </>
                ) : formData.stock <= formData.low_stock_threshold ? (
                  <>
                    <AlertTriangle size={14} /> Low Stock ({formData.stock} left)
                  </>
                ) : (
                  <>
                    <CheckCircle size={14} /> In Stock ({formData.stock} available)
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="form-section">
            <h2>Product Image</h2>
            <div className="image-upload-area">
              <div className="image-preview" ref={imagePreviewRef}>
                {imagePreview ? (
                  <>
                    <img src={imagePreview} alt="Product preview" />
                    {uploadingImage && <div className="upload-overlay"><Loader2 size={24} className="spin" /></div>}
                    <button
                      type="button"
                      className="remove-image"
                      onClick={clearImage}
                      aria-label="Remove image"
                      disabled={uploadingImage}
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <>
                    <label className="upload-placeholder" htmlFor="image-upload">
                      <Image size={32} />
                      <span>Click to upload or drag & drop</span>
                      <small>PNG, JPG up to 5MB</small>
                    </label>
                    <input
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      ref={fileInputRef}
                      onChange={handleFileSelect}
                      className="file-input"
                    />
                  </>
                )}
              </div>
              <label>
                Image URL (alternative)
                <input
                  id="image_url"
                  type="text"
                  value={formData.image_url ?? ''}
                  onChange={(event) => handleImageUrlChange(event.target.value)}
                  placeholder="https://example.com/image.jpg"
                  aria-describedby={errors.image_url ? 'image_url-error' : undefined}
                />
              </label>
              {errors.image_url && <p id="image_url-error" className="field-error" role="alert">{errors.image_url}</p>}
            </div>
          </div>

          <div className="form-section">
            <h2>Status</h2>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.is_active ?? true}
                onChange={(event) => handleChange('is_active', event.target.checked)}
              />
              <span className="checkbox-custom"></span>
              <span>Active — Visible in product lists and available for sales</span>
            </label>
          </div>
        </div>

        <div className="form-actions">
          <Link to="/products" className="btn-secondary">
            <RotateCcw size={16} /> Cancel
          </Link>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={16} className="spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle size={16} />
                {isEditing ? 'Update Product' : 'Save Product'}
              </>
            )}
          </button>
        </div>
      </form>

      <BarcodeScannerModal
        open={scannerOpen}
        title="Scan Product Barcode (SKU)"
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => handleChange('sku', code)}
      />
    </div>
  )
}

export default ProductForm