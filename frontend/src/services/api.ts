import { units } from '../data/mock'
import type {
  ActivityLog,
  CendrawakuJobdesk,
  ImportMemberRowInput,
  ImportMembersResult,
  JobdeskStatus,
  MasterItem,
  Member,
  Mom,
  Period,
  PosterRequest,
  PosterStatus,
  Proker,
  ProkerDetail,
  ProkerDivisi,
  ProkerJobdesk,
  ProkerPanitia,
  ProkerStatus,
  Rapat,
  Role,
  Surat,
  SuratStatus,
  Transaksi,
  UndanganEksternal,
  UndanganStatus,
  User,
} from '../types'

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:3000/api'

const API_ORIGIN = API_BASE.replace(/\/api$/, '')

export function resolveApiFileUrl(fileUrl: string): string {
  if (/^https?:\/\//i.test(fileUrl)) return fileUrl
  if (fileUrl.startsWith('/api/')) return `${API_ORIGIN}${fileUrl}`
  if (fileUrl.startsWith('/')) return `${API_BASE}${fileUrl}`
  return `${API_BASE}/${fileUrl}`
}

const TOKEN_KEY = 'immapa_access_token'
const REFRESH_KEY = 'immapa_refresh_token'
const USER_KEY = 'immapa_user'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setSession(
  token: string,
  user: User,
  refreshToken?: string,
): void {
  localStorage.setItem(TOKEN_KEY, token)
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function getSavedUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
  localStorage.removeItem(USER_KEY)
}

async function tryRefreshAccessToken(): Promise<boolean> {
  const refreshToken = localStorage.getItem(REFRESH_KEY)
  if (!refreshToken) return false
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    if (!res.ok) return false
    const data = (await res.json()) as {
      accessToken: string
      refreshToken?: string
    }
    localStorage.setItem(TOKEN_KEY, data.accessToken)
    if (data.refreshToken) localStorage.setItem(REFRESH_KEY, data.refreshToken)
    return true
  } catch {
    return false
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  retried = false,
): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(init.headers as Record<string, string> | undefined),
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  })

  if (res.status === 401 && !retried && path !== '/auth/login') {
    const refreshed = await tryRefreshAccessToken()
    if (refreshed) return request<T>(path, init, true)
  }

  if (!res.ok) {
    let message = `Request gagal (${res.status})`
    try {
      const data = await res.json()
      if (data?.message) {
        message = Array.isArray(data.message)
          ? data.message.join(', ')
          : String(data.message)
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message)
  }

  return res.json() as Promise<T>
}

export interface RawMasterItem extends MasterItem {
  id: string
  category: 'JENIS_SURAT' | 'JENIS_RAPAT' | 'SUMBER_DANA'
}

export interface RawActivityLog {
  id: string
  by: string
  aksi: string
  modul: string
  createdAt: string
}

export interface KeuanganSummary {
  periodId: string
  unitId: string | null
  totalTransaksi: number
  totalMasuk: number
  totalKeluar: number
  saldo: number
  byProker: Record<string, { masuk: number; keluar: number; sisa: number }>
}

async function fetchAllPages<T>(
  buildUrl: (page: number, limit: number) => string,
  limit = 100,
): Promise<T[]> {
  const all: T[] = []
  let page = 1
  while (true) {
    const batch = await request<T[]>(buildUrl(page, limit))
    all.push(...batch)
    if (batch.length < limit || page >= 50) break
    page++
  }
  return all
}

export const api = {
  // ===== AUTH =====
  async login(nim: string, password: string): Promise<User> {
    const res = await request<{
      accessToken: string
      refreshToken?: string
      user: User
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ nim, password }),
    })
    setSession(res.accessToken, res.user, res.refreshToken)
    return res.user
  },

  changePassword(password: string) {
    return request<{ ok: boolean }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ password }),
    })
  },

  me() {
    return request<User>('/auth/me')
  },

  // ===== PROKER =====
  listProker(period: string): Promise<Proker[]> {
    return fetchAllPages<Proker>(
      (page, limit) =>
        `/proker?period=${encodeURIComponent(period)}&page=${page}&limit=${limit}`,
    )
  },

  addProker(payload: Omit<Proker, 'id'> & { periodId?: string }): Promise<Proker> {
    return request<Proker>('/proker', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  setStatus(id: string, status: ProkerStatus): Promise<Proker> {
    return request<Proker>(`/proker/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  },

  updateProker(
    id: string,
    payload: Partial<Omit<Proker, 'id'>>,
  ): Promise<Proker> {
    return request<Proker>(`/proker/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  deleteProker(id: string): Promise<{ ok: boolean; id: string }> {
    return request<{ ok: boolean; id: string }>(`/proker/${id}`, {
      method: 'DELETE',
    })
  },

  getProkerDetail(id: string): Promise<ProkerDetail> {
    return request<ProkerDetail>(`/proker/${id}/detail`)
  },

  addProkerPanitia(
    prokerId: string,
    payload: {
      divisi: ProkerDivisi
      nim: string
      nama: string
      jabatan: 'Koordinator' | 'Staf'
    },
  ): Promise<ProkerPanitia & { tempPassword?: string }> {
    return request<ProkerPanitia & { tempPassword?: string }>(
      `/proker/${prokerId}/panitia`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    )
  },

  removeProkerPanitia(
    prokerId: string,
    panitiaId: string,
  ): Promise<{ ok: boolean; id: string }> {
    return request<{ ok: boolean; id: string }>(
      `/proker/${prokerId}/panitia/${panitiaId}`,
      { method: 'DELETE' },
    )
  },

  addProkerJobdesk(
    prokerId: string,
    payload: {
      divisi: ProkerDivisi
      judul: string
      deskripsi?: string
      pj?: string
      tenggat?: string
      status?: JobdeskStatus
    },
  ): Promise<ProkerJobdesk> {
    return request<ProkerJobdesk>(`/proker/${prokerId}/jobdesk`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  updateProkerJobdeskStatus(
    prokerId: string,
    jobdeskId: string,
    status: JobdeskStatus,
  ): Promise<ProkerJobdesk> {
    return request<ProkerJobdesk>(`/proker/${prokerId}/jobdesk/${jobdeskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  },

  removeProkerJobdesk(
    prokerId: string,
    jobdeskId: string,
  ): Promise<{ ok: boolean; id: string }> {
    return request<{ ok: boolean; id: string }>(
      `/proker/${prokerId}/jobdesk/${jobdeskId}`,
      { method: 'DELETE' },
    )
  },

  // ===== SURAT =====
  listSurat(period: string): Promise<Surat[]> {
    return fetchAllPages<Surat>(
      (page, limit) =>
        `/surat?period=${encodeURIComponent(period)}&page=${page}&limit=${limit}`,
    )
  },

  addSurat(
    payload: Omit<Surat, 'id' | 'status' | 'tgl' | 'by'> & {
      periodId?: string
    },
  ): Promise<Surat> {
    return request<Surat>('/surat', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  setSuratStatus(
    id: string,
    status: SuratStatus,
    catatan?: string,
  ): Promise<Surat> {
    return request<Surat>(`/surat/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, catatan }),
    })
  },

  replaceSuratFile(
    id: string,
    fileName: string,
    fileUrl: string,
  ): Promise<Surat> {
    return request<Surat>(`/surat/${id}/replace-file`, {
      method: 'PATCH',
      body: JSON.stringify({ fileName, fileUrl }),
    })
  },

  updateSuratNomor(id: string, nomor: string): Promise<Surat> {
    return request<Surat>(`/surat/${id}/nomor`, {
      method: 'PATCH',
      body: JSON.stringify({ nomor }),
    })
  },

  updateSurat(
    id: string,
    payload: Partial<Pick<Surat, 'jenis' | 'perihal' | 'tujuan' | 'ket'>>,
  ): Promise<Surat> {
    return request<Surat>(`/surat/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  deleteSurat(id: string): Promise<{ ok: boolean; id: string }> {
    return request<{ ok: boolean; id: string }>(`/surat/${id}`, {
      method: 'DELETE',
    })
  },

  // ===== MOM =====
  listMom(period: string): Promise<Mom[]> {
    return fetchAllPages<Mom>(
      (page, limit) =>
        `/mom?period=${encodeURIComponent(period)}&page=${page}&limit=${limit}`,
    )
  },

  addMom(payload: {
    periodId?: string
    unitId?: string
    jenis: string
    tgl: string
    by?: string
    nomor?: string
    tempat?: string
    rapatId?: string
  }): Promise<Mom> {
    return request<Mom>('/mom', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  updateMom(id: string, patch: Partial<Mom>): Promise<Mom> {
    const sanitizedPatch: Record<string, unknown> = {}
    if (patch.nomor !== undefined) sanitizedPatch.nomor = patch.nomor
    if (patch.tempat !== undefined) sanitizedPatch.tempat = patch.tempat
    if (patch.hadir !== undefined) sanitizedPatch.hadir = patch.hadir
    if (patch.izin !== undefined) sanitizedPatch.izin = patch.izin
    if (patch.tanpaKeterangan !== undefined)
      sanitizedPatch.tanpaKeterangan = patch.tanpaKeterangan
    if (patch.agenda !== undefined) sanitizedPatch.agenda = patch.agenda
    if (patch.agendaItems !== undefined)
      sanitizedPatch.agendaItems = patch.agendaItems
    if (patch.bahas !== undefined) sanitizedPatch.bahas = patch.bahas
    if (patch.putusan !== undefined) sanitizedPatch.putusan = patch.putusan
    if (patch.tasks !== undefined) {
      sanitizedPatch.tasks = patch.tasks.map((t) => ({
        nama: t.nama,
        pj: t.pj,
        tenggat: t.tenggat,
        selesai: Boolean(t.selesai),
      }))
    }
    return request<Mom>(`/mom/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(sanitizedPatch),
    })
  },

  toggleMomTask(taskId: string) {
    return request<{ id: string; selesai: boolean }>(
      `/mom/tasks/${taskId}/toggle`,
      { method: 'PATCH' },
    )
  },

  deleteMom(id: string): Promise<{ ok: boolean; id: string }> {
    return request<{ ok: boolean; id: string }>(`/mom/${id}`, {
      method: 'DELETE',
    })
  },

  // ===== RAPAT =====
  listRapat(period: string): Promise<Rapat[]> {
    return fetchAllPages<Rapat>(
      (page, limit) =>
        `/rapat?period=${encodeURIComponent(period)}&page=${page}&limit=${limit}`,
    )
  },

  addRapat(payload: Omit<Rapat, 'id'> & { periodId?: string }): Promise<Rapat> {
    return request<Rapat>('/rapat', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  updateRapat(
    id: string,
    payload: Partial<Omit<Rapat, 'id'>>,
  ): Promise<Rapat> {
    return request<Rapat>(`/rapat/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  deleteRapat(id: string): Promise<{ ok: boolean; id: string }> {
    return request<{ ok: boolean; id: string }>(`/rapat/${id}`, {
      method: 'DELETE',
    })
  },

  // ===== KEUANGAN =====
  listKeuangan(period: string): Promise<Transaksi[]> {
    return fetchAllPages<Transaksi>(
      (page, limit) =>
        `/keuangan?period=${encodeURIComponent(period)}&page=${page}&limit=${limit}`,
    )
  },

  getKeuanganSummary(
    period: string,
    unitId?: string,
  ): Promise<KeuanganSummary> {
    const qs = new URLSearchParams({ period })
    if (unitId) qs.set('unitId', unitId)
    return request<KeuanganSummary>(`/keuangan/summary?${qs.toString()}`)
  },

  addTrx(
    payload: Omit<Transaksi, 'id'> & { periodId?: string },
  ): Promise<Transaksi> {
    return request<Transaksi>('/keuangan', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  updateTrx(
    id: string,
    payload: Partial<
      Pick<Transaksi, 'prokerId' | 'tipe' | 'sumber' | 'tgl' | 'nominal' | 'ket' | 'nota'>
    >,
  ): Promise<Transaksi> {
    return request<Transaksi>(`/keuangan/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  cancelTrx(id: string, alasanBatal: string): Promise<Transaksi> {
    return request<Transaksi>(`/keuangan/${id}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ alasanBatal }),
    })
  },

  // ===== MEMBERS =====
  async listMembers(): Promise<Member[]> {
    const roleLabel: Record<string, string> = {
      KETUA_WAKIL: 'Ketua Umum',
      WAKIL_KETUA: 'Wakil Ketua Umum',
      SEKJEN: 'Sekretaris Jendral',
      SEKRETARIS_INTI: 'Sekretaris Inti',
      BENDAHARA_INTI: 'Bendahara Inti',
      CENDRAWAKU: 'Panitia Cendrawaku',
      KETUA_WAKIL_CENDRAWAKU: 'Ketua Cendrawaku',
      WAKIL_CENDRAWAKU: 'Wakil Ketua Cendrawaku',
      KADIV_CENDRAWAKU: 'Kepala / Wakil Divisi Cendrawaku',
      KADIV_KABINET: 'Ketua Divisi',
      DIVISI: 'Anggota Divisi',
    }
    const rows = await request<
      Array<{
        nim: string
        nama: string
        aktif: boolean
        memberships: Array<{ unitId: string; role: Role }>
      }>
    >('/members')
    return rows.map((r) => ({
      nim: r.nim,
      nama: r.nama,
      aktif: r.aktif,
      memberships: r.memberships,
      jabatan: r.memberships.map((m) => {
        if (m.role === 'KADIV_KABINET') {
          const unitName =
            units.find((u) => u.id === m.unitId)?.nama ?? m.unitId
          return `Ketua Divisi ${unitName}`
        }
        if (m.role === 'DIVISI') {
          const unitName =
            units.find((u) => u.id === m.unitId)?.nama ?? m.unitId
          return `Anggota Divisi ${unitName}`
        }
        if (m.role === 'KETUA_WAKIL_CENDRAWAKU') {
          return 'Ketua Cendrawaku'
        }
        if (m.role === 'WAKIL_CENDRAWAKU') {
          return 'Wakil Ketua Cendrawaku'
        }
        if (m.role === 'KADIV_CENDRAWAKU') {
          const unitName =
            units.find((u) => u.id === m.unitId)?.nama ?? m.unitId
          return `Kepala/Wakil Divisi Cendrawaku · ${unitName}`
        }
        if (m.role === 'CENDRAWAKU') {
          if (m.unitId === 'cendrawaku') return 'Inti Cendrawaku'
          const unitName =
            units.find((u) => u.id === m.unitId)?.nama ?? m.unitId
          return `Cendrawaku · ${unitName}`
        }
        return roleLabel[m.role] ?? m.role
      }),
    }))
  },

  addMember(payload: {
    nim: string
    nama: string
    unitId: string
    role: Role
  }) {
    return request<{ nim: string; nama: string; tempPassword: string }>(
      '/members',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    )
  },

  toggleMember(nim: string) {
    return request<{ nim: string; aktif: boolean }>(`/members/${nim}/toggle`, {
      method: 'PATCH',
    })
  },

  resetPassword(nim: string) {
    return request<{ nim: string; tempPassword: string }>(
      `/members/${nim}/reset-password`,
      { method: 'POST' },
    )
  },

  deleteMember(nim: string) {
    return request<{ ok: boolean; nim: string }>(`/members/${nim}`, {
      method: 'DELETE',
    })
  },

  importMembers(rows: ImportMemberRowInput[]): Promise<ImportMembersResult> {
    return request<ImportMembersResult>('/members/import', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    })
  },

  updateMember(
    nim: string,
    payload: { nama?: string; role: Role; unitId: string },
  ) {
    return request<{
      nim: string
      nama: string
      aktif: boolean
      memberships: Array<{ unitId: string; role: Role }>
    }>(`/members/${nim}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  // ===== MASTER, PERIODS & COUNTERS =====
  listPeriods(): Promise<Period[]> {
    return request<Period[]>('/master/periods')
  },

  getActivePeriod(): Promise<Period | null> {
    return request<Period | null>('/master/periods/active')
  },

  closePeriod(payload: {
    newPeriodId: string
    newPeriodLabel: string
    confirmationText: string
    adminNim: string
    adminNama: string
    adminPassword?: string
  }) {
    return request<{
      archivedPeriodIds: string[]
      newPeriod: Period
      deactivatedUsersCount: number
      admin: { nim: string; nama: string; mustChangePassword: boolean }
    }>('/master/periods/close', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  getCounters(period: string) {
    return request<{
      periodId: string
      nomorSurat: number
      nomorMom: number
    }>(`/master/counters?period=${encodeURIComponent(period)}`)
  },

  updateCounters(payload: {
    periodId?: string
    nomorSurat?: number
    nomorMom?: number
  }) {
    return request<{
      periodId: string
      nomorSurat: number
      nomorMom: number
    }>('/master/counters', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  listMasterItems(): Promise<RawMasterItem[]> {
    return request<RawMasterItem[]>('/master/items')
  },

  addMasterItem(
    category: 'JENIS_SURAT' | 'JENIS_RAPAT' | 'SUMBER_DANA',
    nama: string,
  ) {
    return request<RawMasterItem>('/master/items', {
      method: 'POST',
      body: JSON.stringify({ category, nama }),
    })
  },

  toggleMasterItem(id: string) {
    return request<RawMasterItem>(`/master/items/${id}/toggle`, {
      method: 'PATCH',
    })
  },

  // ===== POSTER REQUEST (KE KOMINFO) =====
  listPoster(period: string): Promise<PosterRequest[]> {
    return fetchAllPages<PosterRequest>(
      (page, limit) =>
        `/poster?period=${encodeURIComponent(period)}&page=${page}&limit=${limit}`,
    )
  },

  addPoster(
    payload: Omit<PosterRequest, 'id' | 'status' | 'tgl' | 'by'> & {
      periodId?: string
    },
  ): Promise<PosterRequest> {
    return request<PosterRequest>('/poster', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  setPosterStatus(
    id: string,
    status: PosterStatus,
    catatanKominfo?: string,
  ): Promise<PosterRequest> {
    return request<PosterRequest>(`/poster/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, catatanKominfo }),
    })
  },

  updatePoster(
    id: string,
    payload: Partial<Omit<PosterRequest, 'id' | 'unitId' | 'status' | 'tgl' | 'by'>>,
  ): Promise<PosterRequest> {
    return request<PosterRequest>(`/poster/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  deletePoster(id: string): Promise<{ ok: boolean; id: string }> {
    return request<{ ok: boolean; id: string }>(`/poster/${id}`, {
      method: 'DELETE',
    })
  },

  // ===== UNDANGAN EKSTERNAL =====
  listUndangan(period: string): Promise<UndanganEksternal[]> {
    return fetchAllPages<UndanganEksternal>(
      (page, limit) =>
        `/undangan?period=${encodeURIComponent(period)}&page=${page}&limit=${limit}`,
    )
  },

  addUndangan(
    payload: Omit<UndanganEksternal, 'id' | 'by'> & { periodId?: string },
  ): Promise<UndanganEksternal> {
    return request<UndanganEksternal>('/undangan', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  setUndanganStatus(
    id: string,
    status: UndanganStatus,
    catatan?: string,
  ): Promise<UndanganEksternal> {
    return request<UndanganEksternal>(`/undangan/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, catatan }),
    })
  },

  setUndanganPublikasiIg(
    id: string,
    publikasiIg: boolean,
  ): Promise<UndanganEksternal> {
    return request<UndanganEksternal>(`/undangan/${id}/publikasi-ig`, {
      method: 'PATCH',
      body: JSON.stringify({ publikasiIg }),
    })
  },

  updateUndangan(
    id: string,
    payload: Partial<Omit<UndanganEksternal, 'id' | 'by'>>,
  ): Promise<UndanganEksternal> {
    return request<UndanganEksternal>(`/undangan/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  deleteUndangan(id: string): Promise<{ ok: boolean; id: string }> {
    return request<{ ok: boolean; id: string }>(`/undangan/${id}`, {
      method: 'DELETE',
    })
  },

  // ===== JOB DESK CENDRAWAKU =====
  listJobdesk(period: string): Promise<CendrawakuJobdesk[]> {
    return fetchAllPages<CendrawakuJobdesk>(
      (page, limit) =>
        `/jobdesk?period=${encodeURIComponent(period)}&page=${page}&limit=${limit}`,
    )
  },

  addJobdesk(
    payload: Omit<CendrawakuJobdesk, 'id' | 'by'> & { periodId?: string },
  ): Promise<CendrawakuJobdesk> {
    return request<CendrawakuJobdesk>('/jobdesk', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  setJobdeskStatus(
    id: string,
    status: JobdeskStatus,
  ): Promise<CendrawakuJobdesk> {
    return request<CendrawakuJobdesk>(`/jobdesk/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  },

  deleteJobdesk(id: string): Promise<{ ok: boolean; id: string }> {
    return request<{ ok: boolean; id: string }>(`/jobdesk/${id}`, {
      method: 'DELETE',
    })
  },

  // ===== FILES (UPLOAD & AUTH DOWNLOAD/PREVIEW) =====
  async uploadFile(file: File): Promise<{
    fileName: string
    storedName: string
    fileUrl: string
    mimeType?: string
    size: number
  }> {
    const send = async (token: string | null) => {
      const formData = new FormData()
      formData.append('file', file)
      return fetch(`${API_BASE}/files/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      })
    }

    let res = await send(getToken())
    if (res.status === 401 && (await tryRefreshAccessToken())) {
      res = await send(getToken())
    }

    if (!res.ok) {
      let message = `Gagal mengunggah file (${res.status})`
      try {
        const errBody = await res.json()
        if (errBody?.message) {
          message = Array.isArray(errBody.message)
            ? errBody.message.join(', ')
            : errBody.message
        }
      } catch {
        // ignore JSON parse error
      }
      throw new Error(message)
    }

    return res.json()
  },

  async fetchAuthenticatedBlob(fileUrl: string): Promise<Blob> {
    const url = resolveApiFileUrl(fileUrl)
    const send = (token: string | null) =>
      fetch(url, {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })

    let res = await send(getToken())
    if (res.status === 401 && (await tryRefreshAccessToken())) {
      res = await send(getToken())
    }

    if (!res.ok) {
      let message = `Gagal memuat file (${res.status})`
      try {
        const errBody = await res.json()
        if (errBody?.message) message = String(errBody.message)
      } catch {
        // ignore
      }
      throw new Error(message)
    }

    return res.blob()
  },

  async fetchAuthenticatedBlobUrl(fileUrl: string): Promise<string> {
    const blob = await this.fetchAuthenticatedBlob(fileUrl)
    return URL.createObjectURL(blob)
  },

  async downloadAuthenticatedFile(
    fileUrl: string,
    fileName?: string,
  ): Promise<void> {
    const blob = await this.fetchAuthenticatedBlob(fileUrl)
    const blobUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = fileName || fileUrl.split('/').pop() || 'file'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1500)
  },

  // ===== ACTIVITY LOG =====
  async listActivityLog(period: string): Promise<ActivityLog[]> {
    const rows = await request<RawActivityLog[]>(
      `/activity-log?period=${encodeURIComponent(period)}`,
    )
    return rows.map((r) => ({
      at: new Date(r.createdAt).toLocaleString('id-ID'),
      by: r.by,
      aksi: r.aksi,
      modul: r.modul,
    }))
  },
}
