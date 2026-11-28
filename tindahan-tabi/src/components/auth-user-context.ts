import { createContext, useContext } from 'react'

export type AuthUser = {
  id: number
  name: string
  email: string
  avatar?: string | null
  store_name?: string | null
  store_phone?: string | null
  store_address?: string | null
}

export const AuthUserContext = createContext<AuthUser | null>(null)

export function useAuthUser() {
  const user = useContext(AuthUserContext)

  if (!user) {
    throw new Error('useAuthUser must be used inside AuthUserContext.Provider')
  }

  return user
}
