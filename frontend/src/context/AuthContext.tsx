import { createContext, useContext, useState, type ReactNode } from 'react'
import { ROLE_PERMISSIONS } from '../constants/permissions'
import { periods, users } from '../data/mock'
import type { Action, User } from '../types'

interface AuthContextValue {
  user: User | null
  setUser: (user: User | null) => void
  period: string
  setPeriod: (period: string) => void
  readOnly: boolean
  can: (action: Action) => boolean
}

const AuthContext = createContext<AuthContextValue>(null!)

export function useAuth(): AuthContextValue {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [period, setPeriod] = useState('2027')

  const currentPeriod = periods.find((p) => p.id === period)
  const readOnly = !currentPeriod?.active

  // Rangkap jabatan: izin diberikan jika SALAH SATU membership memenuhi syarat
  const can = (action: Action): boolean =>
    !readOnly &&
    Boolean(
      user?.memberships.some((membership) =>
        ROLE_PERMISSIONS[action].includes(membership.role),
      ),
    )

  return (
    <AuthContext.Provider
      value={{ user, setUser, period, setPeriod, readOnly, can }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export { users }
