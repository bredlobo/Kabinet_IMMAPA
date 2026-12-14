import { createContext, useContext, useState, type ReactNode } from 'react'
import { ROMAN_MONTHS } from '../constants/permissions'
import {
  jenisRapatSeed,
  jenisSuratSeed,
  membersSeed,
  momSeed,
  rapatSeed,
  sumberDanaSeed,
  suratSeed,
  transaksiSeed,
} from '../data/mock'
import type {
  ActivityLog,
  MasterItem,
  MasterItemKey,
  Member,
  Mom,
  Rapat,
  Surat,
  SuratStatus,
  Transaksi,
} from '../types'

// INTEGRASI: tiap aksi di bawah = 1 endpoint NestJS
// (POST /surat, PATCH /surat/:id/status, POST /mom, POST /transaksi, dst.)
function useStoreState() {
  const [surat, setSurat] = useState<Surat[]>(suratSeed)
  const [mom, setMom] = useState<Mom[]>(momSeed)
  const [rapat, setRapat] = useState<Rapat[]>(rapatSeed)
  const [trx, setTrx] = useState<Transaksi[]>(transaksiSeed)
  const [members, setMembers] = useState<Member[]>(membersSeed)
  const [jenisSurat, setJenisSurat] = useState<MasterItem[]>(jenisSuratSeed)
  const [jenisRapat, setJenisRapat] = useState<MasterItem[]>(jenisRapatSeed)
  const [sumber, setSumber] = useState<MasterItem[]>(sumberDanaSeed)
  const [log, setLog] = useState<ActivityLog[]>([])
  const [counter, setCounter] = useState(suratSeed.length + 1)
  const [nomorMasukSekretaris, setNomorMasukSekretaris] = useState(
    suratSeed.length,
  )
  const [nomorMom, setNomorMom] = useState(momSeed.length)

  const recordLog = (by: string, aksi: string, modul: string) => {
    setLog((prev) => [
      { at: new Date().toLocaleString('id-ID'), by, aksi, modul },
      ...prev,
    ])
  }

  const previewNomor = (kode: string, dateStr?: string): string => {
    const tanggal = dateStr ? new Date(dateStr) : new Date()
    const validDate = Number.isNaN(tanggal.getTime()) ? new Date() : tanggal
    const seq = String(counter).padStart(3, '0')
    return `${seq}/${kode}/IMMAPA/${ROMAN_MONTHS[validDate.getMonth()]}/${validDate.getFullYear()}`
  }

  const generateNomor = (kode: string, tanggal = new Date()): string => {
    const seq = String(counter).padStart(3, '0')
    const createdNomor = `${seq}/${kode}/IMMAPA/${ROMAN_MONTHS[tanggal.getMonth()]}/${tanggal.getFullYear()}`
    setCounter((c) => c + 1)
    return createdNomor
  }

  const getItemSetter = (key: MasterItemKey) => {
    if (key === 'js') return setJenisSurat
    if (key === 'jr') return setJenisRapat
    return setSumber
  }

  return {
    surat,
    mom,
    rapat,
    trx,
    members,
    jenisSurat,
    jenisRapat,
    sumber,
    log,
    counter,
    nomorMasukSekretaris,
    nomorMom,
    recordLog,
    previewNomor,

    setNomorMasukManual: (angkaBaru: number, by: string) => {
      const safe = Math.max(0, Math.floor(angkaBaru))
      setNomorMasukSekretaris(safe)
      setCounter(safe + 1)
      recordLog(
        by,
        `Mengubah No. Surat menjadi ${String(safe).padStart(3, '0')}`,
        'Surat',
      )
    },

    setNomorMomManual: (angkaBaru: number, by: string) => {
      const safe = Math.max(0, Math.floor(angkaBaru))
      setNomorMom(safe)
      recordLog(
        by,
        `Mengubah No. MOM menjadi ${String(safe).padStart(3, '0')}`,
        'MOM',
      )
    },

    addSurat: (
      payload: Omit<Surat, 'id' | 'status' | 'tgl' | 'by'>,
      by: string,
    ) => {
      setSurat((prev) => [
        {
          ...payload,
          by,
          id: `s${Date.now()}`,
          status: 'Direview',
          tgl: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ])
      setNomorMasukSekretaris((n) => n + 1)
      recordLog(by, `Mengajukan surat: ${payload.perihal}`, 'Surat')
    },

    setSuratStatus: (
      id: string,
      status: SuratStatus,
      by: string,
      extra: Partial<Surat> = {},
    ) => {
      setSurat((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                ...extra,
                status,
                nomor:
                  status === 'Selesai' && !item.nomor
                    ? generateNomor('SRT')
                    : item.nomor,
              }
            : item,
        ),
      )
      recordLog(by, `Surat → ${status}`, 'Surat')
    },

    updateSuratNomor: (id: string, nomorBaru: string, by: string) => {
      const clean = nomorBaru.trim()
      if (!clean) return
      setSurat((prev) =>
        prev.map((item) => (item.id === id ? { ...item, nomor: clean } : item)),
      )
      recordLog(by, `Mengubah nomor surat menjadi ${clean}`, 'Surat')
    },

    replaceSuratFileAndResubmit: (
      id: string,
      fileName: string,
      fileUrl: string,
      by: string,
    ) => {
      setSurat((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                fileName,
                fileUrl,
                revisiKe: (item.revisiKe ?? 0) + 1,
                status: 'Direview',
                tgl: new Date().toISOString().slice(0, 10),
              }
            : item,
        ),
      )
      recordLog(
        by,
        `Mengganti file revisi (${fileName}) & mengajukan ulang surat`,
        'Surat',
      )
    },

    addMom: (
      payload: Omit<Mom, 'id' | 'nomor'> & { nomor?: string },
      by: string,
    ): Mom => {
      const tanggal = payload.tgl ? new Date(payload.tgl) : new Date()
      const validDate = Number.isNaN(tanggal.getTime()) ? new Date() : tanggal
      const nextMomSeq = nomorMom + 1
      const autoNomor = `${String(nextMomSeq).padStart(3, '0')}/MOM/IMMAPA/${ROMAN_MONTHS[validDate.getMonth()]}/${validDate.getFullYear()}`
      const finalNomor = payload.nomor?.trim() || autoNomor
      const created: Mom = {
        ...payload,
        id: `m${Date.now()}`,
        nomor: finalNomor,
      }
      setMom((prev) => [created, ...prev])
      setNomorMom(nextMomSeq)
      recordLog(by, `Membuat MOM ${finalNomor} (${payload.jenis})`, 'MOM')
      return created
    },

    updateMom: (id: string, patch: Partial<Mom>, by: string) => {
      setMom((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      )
      recordLog(by, `Memperbarui notulensi MOM`, 'MOM')
    },

    toggleTask: (momId: string, taskIndex: number) => {
      setMom((prev) =>
        prev.map((item) =>
          item.id === momId
            ? {
                ...item,
                tasks: item.tasks.map((task, idx) =>
                  idx === taskIndex ? { ...task, selesai: !task.selesai } : task,
                ),
              }
            : item,
        ),
      )
    },

    addRapat: (payload: Omit<Rapat, 'id'>, by: string) => {
      setRapat((prev) => [...prev, { ...payload, id: `r${Date.now()}` }])
      recordLog(by, `Jadwal rapat: ${payload.judul}`, 'Kalender')
    },

    addTrx: (payload: Omit<Transaksi, 'id'>, by: string) => {
      setTrx((prev) => [{ ...payload, id: `t${Date.now()}` }, ...prev])
      recordLog(by, `${payload.tipe} Rp${payload.nominal}`, 'Keuangan')
    },

    addMember: (member: Member, by: string) => {
      setMembers((prev) => [...prev, member])
      recordLog(by, `Tambah anggota ${member.nama}`, 'Anggota')
    },

    toggleMember: (nim: string, by: string) => {
      setMembers((prev) =>
        prev.map((member) =>
          member.nim === nim ? { ...member, aktif: !member.aktif } : member,
        ),
      )
      recordLog(by, `Ubah status anggota ${nim}`, 'Anggota')
    },

    resetPw: (nim: string, by: string): string => {
      recordLog(by, `Reset password ${nim}`, 'Anggota')
      return Math.random().toString(36).slice(2, 10) + 'A1'
    },

    addItem: (key: MasterItemKey, nama: string) => {
      getItemSetter(key)((prev) => [...prev, { nama, aktif: true, dipakai: false }])
    },

    toggleItem: (key: MasterItemKey, nama: string) => {
      getItemSetter(key)((prev) =>
        prev.map((item) =>
          item.nama === nama ? { ...item, aktif: !item.aktif } : item,
        ),
      )
    },

    importMembers: (rows: Member[]) => {
      setMembers((prev) => [
        ...prev,
        ...rows.filter((row) => !prev.some((member) => member.nim === row.nim)),
      ])
    },
  }
}

type StoreContextValue = ReturnType<typeof useStoreState>

const StoreContext = createContext<StoreContextValue>(null!)

export function useStore(): StoreContextValue {
  return useContext(StoreContext)
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreState()
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
