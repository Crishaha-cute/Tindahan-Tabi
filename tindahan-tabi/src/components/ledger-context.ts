import { createContext, useContext } from 'react'

export type Notice = {
  type: 'success' | 'error'
  title: string
  message: string
}
export const LedgerContext = createContext<(notice: Notice) => void>(() => {})
export const useNotice = () => useContext(LedgerContext)
