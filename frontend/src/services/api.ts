// INTEGRASI: ganti isi fungsi ini dengan fetch ke REST API NestJS
// (mis. GET /api/proker?period=...)
import { prokerSeed, users } from '../data/mock'
import type { Proker, ProkerStatus, User } from '../types'

let prokerDb: Proker[] = structuredClone(prokerSeed)

function wait<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), 150))
}

export const api = {
  listProker(period: string): Promise<Proker[]> {
    return wait(period === '2027' ? [...prokerDb] : [])
  },

  addProker(payload: Omit<Proker, 'id'>): Promise<Proker> {
    const created: Proker = {
      ...payload,
      id: `p${Date.now()}`,
    }
    prokerDb = [created, ...prokerDb]
    return wait(created)
  },

  setStatus(id: string, status: ProkerStatus): Promise<boolean> {
    prokerDb = prokerDb.map((proker) =>
      proker.id === id ? { ...proker, status } : proker,
    )
    return wait(true)
  },

  async login(nim: string, password: string): Promise<User> {
    const found = users.find((user) => user.nim === nim)
    if (!found) {
      throw new Error(
        'NIM tidak terdaftar. Hanya NIM terdaftar yang bisa masuk.',
      )
    }
    if (password !== 'immapa123') {
      throw new Error('Password salah.')
    }
    return wait(found)
  },
}
