import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { ROLE_PERMISSIONS } from '../constants/permissions'
import { api, clearSession, getSavedUser, getToken } from '../services/api'
import type { Action, Period, User } from '../types'

interface AuthContextValue {
  user: User | null
  setUser: (user: User | null) => void
  periods: Period[]
  activePeriod: Period | null
  period: string
  setPeriod: (period: string) => void
  refreshPeriods: () => Promise<Period[]>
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
  const [periods, setPeriods] = useState<Period[]>([])
  const [period, setPeriod] = useState<string>('')

  const refreshPeriods = useCallback(async () => {
    try {
      const list = await api.listPeriods()
      setPeriods(list)
      const active = list.find((p) => p.active) ?? list[0] ?? null
      setPeriod((prev) => {
        if (prev && list.some((p) => p.id === prev)) return prev
        return active?.id ?? ''
      })
      return list
    } catch {
      return []
    }
  }, [])

  useEffect(() => {
    void refreshPeriods()
  }, [refreshPeriods])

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

  const activePeriod = periods.find((p) => p.active) ?? periods[0] ?? null
  const currentPeriod = periods.find((p) => p.id === period) ?? activePeriod
  const readOnly = currentPeriod ? !currentPeriod.active : false

  // Izin aksi dengan pengecekan scope unit:
  // - KETUA_WAKIL / WAKIL_KETUA / SEKJEN (unitId: '*') berlaku di semua unit sesuai ROLE_PERMISSIONS
  // - SEKRETARIS_INTI berlaku global untuk aksi kesekretariatan (surat, MOM, rapat, proker)
  // - BENDAHARA_INTI berlaku global untuk aksi keuangan (finance.add) di semua divisi & kas umum
  // - KADIV_KABINET & KETUA/WAKIL CENDRAWAKU dapat mengubah status proker divisinya sendiri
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
        membership.role === 'BENDAHARA_INTI' &&
        action === 'finance.add'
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
      value={{
        user,
        setUser,
        periods,
        activePeriod,
        period,
        setPeriod,
        refreshPeriods,
        readOnly,
        can,
        canEditUnit,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
