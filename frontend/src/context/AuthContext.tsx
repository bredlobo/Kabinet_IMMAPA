import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { ROLE_PERMISSIONS } from '../constants/permissions'
import { periods } from '../data/mock'
import { clearSession, getSavedUser, getToken } from '../services/api'
import type { Action, User } from '../types'

interface AuthContextValue {
  user: User | null
  setUser: (user: User | null) => void
  period: string
  setPeriod: (period: string) => void
  readOnly: boolean
  can: (action: Action, targetUnitId?: string) => boolean
  canEditUnit: (unitId?: string) => boolean
}

const AuthContext = createContext<AuthContextValue>(null!)

export function useAuth(): AuthContextValue {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(() =>
    getToken() ? getSavedUser() : null,
  )
  const [period, setPeriod] = useState('2027')

  const setUser = (next: User | null) => {
    if (!next) {
      clearSession()
    }
    setUserState(next)
  }

  useEffect(() => {
    if (!getToken()) {
      setUserState(null)
    }
  }, [])

  const currentPeriod = periods.find((p) => p.id === period)
  const readOnly = !currentPeriod?.active

  // Izin aksi dengan pengecekan scope unit:
  // - KETUA_WAKIL (unitId: '*') berlaku di semua unit
  // - SEKRETARIS_INTI berlaku global untuk aksi kesekretariatan (surat, MOM, rapat, proker)
  // - DIVISI, CENDRAWAKU, dan BENDAHARA_INTI hanya bisa edit di unit miliknya sendiri
  const can = (action: Action, targetUnitId?: string): boolean => {
    if (readOnly || !user) return false

    return user.memberships.some((membership) => {
      if (!ROLE_PERMISSIONS[action].includes(membership.role)) return false
      if (!targetUnitId) return true
      if (membership.unitId === '*') return true
      if (
        membership.role === 'SEKRETARIS_INTI' &&
        action !== 'finance.add'
      ) {
        return true
      }
      if (
        (membership.role === 'CENDRAWAKU' ||
          membership.role === 'KETUA_WAKIL_CENDRAWAKU' ||
          membership.role === 'WAKIL_CENDRAWAKU') &&
        membership.unitId === 'cendrawaku' &&
        (targetUnitId === 'cendrawaku' || targetUnitId.startsWith('cendrawaku-'))
      ) {
        return true
      }
      return membership.unitId === targetUnitId
    })
  }

  const canEditUnit = (unitId?: string): boolean => {
    if (readOnly || !user || !unitId) return false
    return user.memberships.some(
      (m) =>
        m.unitId === '*' ||
        m.unitId === unitId ||
        (m.role === 'SEKRETARIS_INTI' && unitId !== 'bendahara') ||
        ((m.role === 'CENDRAWAKU' ||
          m.role === 'KETUA_WAKIL_CENDRAWAKU' ||
          m.role === 'WAKIL_CENDRAWAKU') &&
          m.unitId === 'cendrawaku' &&
          (unitId === 'cendrawaku' || unitId.startsWith('cendrawaku-'))),
    )
  }

  return (
    <AuthContext.Provider
      value={{ user, setUser, period, setPeriod, readOnly, can, canEditUnit }}
    >
      {children}
    </AuthContext.Provider>
  )
}
