import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiProblem, getLedgerData } from '../api/ledger'

export function useLedgerQuery<T>(path: string | null) {
  const navigate = useNavigate()
  const [revision, setRevision] = useState(0)
  const key = `${path}:${revision}`
  const [result, setResult] = useState<{
    key: string
    data?: T
    error?: string
  }>()
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    getLedgerData<T>(path, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key, data })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        const problem = apiProblem(error)
        if (problem.unauthenticated) navigate('/login', { replace: true })
        setResult({ key, error: problem.message })
      },
    )
    return () => controller.abort()
  }, [key, path, navigate])
  return {
    data: result?.key === key ? result.data : undefined,
    error: result?.key === key ? result.error : undefined,
    loading: !!path && result?.key !== key,
    refresh: () => setRevision((value) => value + 1),
  }
}

export function useDebounced(value: string) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), 300)
    return () => window.clearTimeout(timer)
  }, [value])
  return debounced
}
