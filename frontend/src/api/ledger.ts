import axios from 'axios'
import api from './axios'
import type {
  AgingReport,
  CollectionsReport,
  Customer,
  CustomerInput,
  Product,
  ProductInput,
  ProductSalesReport,
  ProfitLossReport,
  Result,
  Transaction,
  TransactionInput,
} from '../types/ledger'

export async function getLedgerData<T>(
  path: string,
  signal: AbortSignal,
): Promise<T> {
  return (await api.get<T>(path, {
    signal,
    timeout: 15000,
    headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
  })).data
}

async function write<T>(
  method: 'post' | 'patch' | 'delete',
  path: string,
  payload?: unknown,
): Promise<T> {
  await api.get('/sanctum/csrf-cookie', { timeout: 15000 })
  return (await api.request<T>({ method, url: path, data: payload, timeout: 15000 })).data
}

export const saveCustomer = (data: CustomerInput, id?: string) =>
  write<Result<Customer>>(
    id ? 'patch' : 'post',
    id ? `/api/customers/${id}` : '/api/customers',
    data,
  )
export const archiveCustomer = (id: number) =>
  write<Result<Customer>>('patch', `/api/customers/${id}/archive`)
export const deleteCustomer = (id: number) =>
  write<Result<{ message: string }>>('delete', `/api/customers/${id}`)
export const recordTransaction = (data: TransactionInput) =>
  write<Result<Transaction>>('post', '/api/transactions', data)
export const logout = () => write('post', '/api/logout')
export const updateAccountProfile = (data: {
  name: string
  store_name: string
  store_phone: string
  store_address: string
}) => write<{ message: string; user: unknown }>('patch', '/api/account/profile', data)
export const changeAccountPassword = (data: {
  current_password: string
  password: string
  password_confirmation: string
}) => write<{ message: string }>('patch', '/api/account/password', data)

export const saveProduct = (data: ProductInput, id?: string) =>
  write<Result<Product>>(
    id ? 'patch' : 'post',
    id ? `/api/products/${id}` : '/api/products',
    data,
  )

export const deleteProduct = (id: string) =>
  write<Result<{ message: string }>>('delete', `/api/products/${id}`)

export const archiveProduct = (id: string) =>
  write<Result<Product>>('patch', `/api/products/${id}/archive`)

// Reports API
export const getAgingReport = (params?: { as_of?: string }) => {
  const searchParams = new URLSearchParams()
  if (params?.as_of) searchParams.set('as_of', params.as_of)
  const query = searchParams.toString() ? `?${searchParams.toString()}` : ''
  return getLedgerData<{ data: AgingReport }>(`/api/reports/aging${query}`, new AbortController().signal)
}

export const getCollectionsReport = (params?: { period?: 'daily' | 'weekly' | 'monthly'; start_date?: string; end_date?: string }) => {
  const searchParams = new URLSearchParams()
  if (params?.period) searchParams.set('period', params.period)
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  const query = searchParams.toString() ? `?${searchParams.toString()}` : ''
  return getLedgerData<{ data: CollectionsReport }>(`/api/reports/collections${query}`, new AbortController().signal)
}

export const getProductSalesReport = (params?: { start_date?: string; end_date?: string; limit?: number }) => {
  const searchParams = new URLSearchParams()
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  if (params?.limit) searchParams.set('limit', String(params.limit))
  const query = searchParams.toString() ? `?${searchParams.toString()}` : ''
  return getLedgerData<{ data: ProductSalesReport }>(`/api/reports/product-sales${query}`, new AbortController().signal)
}

export const getProfitLossReport = (params?: { start_date?: string; end_date?: string }) => {
  const searchParams = new URLSearchParams()
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  const query = searchParams.toString() ? `?${searchParams.toString()}` : ''
  return getLedgerData<{ data: ProfitLossReport }>(`/api/reports/profit-loss${query}`, new AbortController().signal)
}

export type ChatbotLink = {
  label: string
  to: string
}

export type ChatbotResponse = {
  reply: string
  links?: ChatbotLink[]
  suggestions?: string[]
}

export const askChatbot = (message: string) =>
  write<ChatbotResponse>('post', '/api/chatbot', { message })

export type ApiProblem = {
  message: string
  fields: Record<string, string>
  unauthenticated: boolean
}

export function apiProblem(error: unknown): ApiProblem {
  const fallback = {
    message: 'Unable to complete this request. Please try again.',
    fields: {},
    unauthenticated: false,
  }
  if (!axios.isAxiosError<{ errors?: Record<string, string[]> }>(error))
    return fallback
  const status = error.response?.status
  if (status === 401)
    return {
      ...fallback,
      message: 'Your session expired. Please log in again.',
      unauthenticated: true,
    }
  if (status === 403)
    return {
      ...fallback,
      message: 'You do not have permission to view or change this record.',
    }
  if (status === 404)
    return { ...fallback, message: 'This record could not be found.' }
  if (status === 419)
    return {
      ...fallback,
      message: 'Your session has expired. Please try again.',
    }
  if (status === 422) {
    const fields = Object.fromEntries(
      Object.entries(error.response?.data.errors ?? {}).map(([key, values]) => [
        key,
        values[0],
      ]),
    )
    return {
      ...fallback,
      message: Object.values(fields)[0] ?? 'Please check the form details.',
      fields,
    }
  }
  if (status === 429)
    return {
      ...fallback,
      message: 'Too many requests. Please wait a moment and try again.',
    }
  if (!error.response)
    return {
      ...fallback,
      message: 'Cannot reach the server. Check your connection and try again.',
    }
  return fallback
}
