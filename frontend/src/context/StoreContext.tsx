import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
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
import { api, getToken, type RawMasterItem } from '../services/api'
import type {
  ActivityLog,
  CendrawakuJobdesk,
  JobdeskStatus,
  MasterItem,
  MasterItemKey,
  Member,
  Mom,
  PosterRequest,
  PosterStatus,
  Rapat,
  Role,
  Surat,
  SuratStatus,
  Transaksi,
  UndanganEksternal,
  UndanganStatus,
} from '../types'
import { useAuth } from './AuthContext'

function useStoreState() {
  const { user, period } = useAuth()

  const [surat, setSurat] = useState<Surat[]>(suratSeed)
  const [mom, setMom] = useState<Mom[]>(momSeed)
  const [rapat, setRapat] = useState<Rapat[]>(rapatSeed)
  const [trx, setTrx] = useState<Transaksi[]>(transaksiSeed)
  const [posters, setPosters] = useState<PosterRequest[]>([])
  const [undangans, setUndangans] = useState<UndanganEksternal[]>([])
  const [jobdesks, setJobdesks] = useState<CendrawakuJobdesk[]>([])
  const [members, setMembers] = useState<Member[]>(membersSeed)
  const [jenisSurat, setJenisSurat] = useState<MasterItem[]>(jenisSuratSeed)
  const [jenisRapat, setJenisRapat] = useState<MasterItem[]>(jenisRapatSeed)
  const [sumber, setSumber] = useState<MasterItem[]>(sumberDanaSeed)
  const [masterRaw, setMasterRaw] = useState<RawMasterItem[]>([])
  const [log, setLog] = useState<ActivityLog[]>([])
  const [nomorSurat, setNomorSurat] = useState(suratSeed.length)
  const [nomorMom, setNomorMom] = useState(momSeed.length)

  // Sinkronkan data live dari PostgreSQL saat user login atau periode berubah
  useEffect(() => {
    if (!user || !getToken()) return
    let active = true

    Promise.all([
      api.listSurat(period).catch(() => null),
      api.listMom(period).catch(() => null),
      api.listRapat(period).catch(() => null),
      api.listKeuangan(period).catch(() => null),
      api.listPoster(period).catch(() => null),
      api.listUndangan(period).catch(() => null),
      api.listJobdesk(period).catch(() => null),
      api.listMembers().catch(() => null),
      api.getCounters(period).catch(() => null),
      api.listMasterItems().catch(() => null),
      api.listActivityLog(period).catch(() => null),
    ]).then(
      ([
        suratRows,
        momRows,
        rapatRows,
        trxRows,
        posterRows,
        undanganRows,
        jobdeskRows,
        memberRows,
        counters,
        masters,
        logs,
      ]) => {
        if (!active) return
        if (suratRows) setSurat(suratRows)
        if (momRows) setMom(momRows)
        if (rapatRows) setRapat(rapatRows)
        if (trxRows) setTrx(trxRows)
        if (posterRows) setPosters(posterRows)
        if (undanganRows) setUndangans(undanganRows)
        if (jobdeskRows) setJobdesks(jobdeskRows)
        if (memberRows) setMembers(memberRows)
        if (counters) {
          setNomorSurat(counters.nomorSurat)
          setNomorMom(counters.nomorMom)
        }
        if (masters) {
          setMasterRaw(masters)
          setJenisSurat(masters.filter((i) => i.category === 'JENIS_SURAT'))
          setJenisRapat(masters.filter((i) => i.category === 'JENIS_RAPAT'))
          setSumber(masters.filter((i) => i.category === 'SUMBER_DANA'))
        }
        if (logs) setLog(logs)
      },
    )

    return () => {
      active = false
    }
  }, [user, period])

  const recordLog = (by: string, aksi: string, modul: string) => {
    setLog((prev) => [
      { at: new Date().toLocaleString('id-ID'), by, aksi, modul },
      ...prev,
    ])
  }

  const generateNomor = (kode = '', tanggal = new Date()): string => {
    const seq = String(nomorSurat + 1).padStart(3, '0')
    const middle = kode ? `${kode}/IMMAPA` : 'IMMAPA'
    return `${seq}/${middle}/${ROMAN_MONTHS[tanggal.getMonth()]}/${tanggal.getFullYear()}`
  }

  const getItemSetter = (key: MasterItemKey) => {
    if (key === 'js') return setJenisSurat
    if (key === 'jr') return setJenisRapat
    return setSumber
  }

  const getMasterCategory = (
    key: MasterItemKey,
  ): 'JENIS_SURAT' | 'JENIS_RAPAT' | 'SUMBER_DANA' => {
    if (key === 'js') return 'JENIS_SURAT'
    if (key === 'jr') return 'JENIS_RAPAT'
    return 'SUMBER_DANA'
  }

  return {
    surat,
    mom,
    rapat,
    trx,
    posters,
    undangans,
    jobdesks,
    members,
    jenisSurat,
    jenisRapat,
    sumber,
    log,
    nomorSurat,
    nomorMom,
    recordLog,

    setNomorSuratManual: (angkaBaru: number, by: string) => {
      const safe = Math.max(0, Math.floor(angkaBaru))
      setNomorSurat(safe)
      recordLog(
        by,
        `Mengubah No. Surat menjadi ${String(safe).padStart(3, '0')}`,
        'Surat',
      )
      api.updateCounters({ periodId: period, nomorSurat: safe }).catch(() => {})
    },

    setNomorMomManual: (angkaBaru: number, by: string) => {
      const safe = Math.max(0, Math.floor(angkaBaru))
      setNomorMom(safe)
      recordLog(
        by,
        `Mengubah No. MOM menjadi ${String(safe).padStart(3, '0')}`,
        'MOM',
      )
      api.updateCounters({ periodId: period, nomorMom: safe }).catch(() => {})
    },

    addSurat: (
      payload: Omit<Surat, 'id' | 'status' | 'tgl' | 'by'>,
      by: string,
    ) => {
      const tempId = `s${Date.now()}`
      const optimistic: Surat = {
        ...payload,
        by,
        id: tempId,
        status: 'Direview',
        tgl: new Date().toISOString().slice(0, 10),
      }
      setSurat((prev) => [optimistic, ...prev])
      setNomorSurat((n) => n + 1)
      recordLog(by, `Mengajukan surat: ${payload.perihal}`, 'Surat')

      api
        .addSurat({ ...payload, periodId: period })
        .then((saved) => {
          setSurat((prev) => prev.map((x) => (x.id === tempId ? saved : x)))
        })
        .catch(() => {})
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
                    ? generateNomor()
                    : item.nomor,
              }
            : item,
        ),
      )
      recordLog(by, `Surat → ${status}`, 'Surat')

      api
        .setSuratStatus(id, status, extra.catatan)
        .then((saved) => {
          setSurat((prev) => prev.map((x) => (x.id === id ? saved : x)))
        })
        .catch(() => {})
    },

    updateSuratNomor: (id: string, nomorBaru: string, by: string) => {
      const clean = nomorBaru.trim()
      if (!clean) return
      setSurat((prev) =>
        prev.map((item) => (item.id === id ? { ...item, nomor: clean } : item)),
      )
      recordLog(by, `Mengubah nomor surat menjadi ${clean}`, 'Surat')
      api.updateSuratNomor(id, clean).catch(() => {})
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
      api.replaceSuratFile(id, fileName, fileUrl).catch(() => {})
    },

    addMom: async (
      payload: Omit<Mom, 'id' | 'nomor'> & { nomor?: string },
      by: string,
    ): Promise<Mom> => {
      const tanggal = payload.tgl ? new Date(payload.tgl) : new Date()
      const validDate = Number.isNaN(tanggal.getTime()) ? new Date() : tanggal
      const currentMomSeq = nomorMom
      const nextMomSeq = nomorMom + 1
      const autoNomor = `${String(currentMomSeq).padStart(3, '0')}/MOM/IMMAPA/${ROMAN_MONTHS[validDate.getMonth()]}/${validDate.getFullYear()}`
      const finalNomor = payload.nomor?.trim() || autoNomor

      try {
        const saved = await api.addMom({
          periodId: period,
          unitId: payload.unitId,
          jenis: payload.jenis,
          tgl: payload.tgl,
          by: payload.by,
          nomor: finalNomor,
          tempat: payload.tempat,
          rapatId: payload.rapatId,
        })
        setMom((prev) => [saved, ...prev])
        setNomorMom(nextMomSeq)
        recordLog(by, `Membuat MOM ${saved.nomor} (${saved.jenis})`, 'MOM')
        return saved
      } catch {
        const fallback: Mom = {
          ...payload,
          id: `m${Date.now()}`,
          nomor: finalNomor,
        }
        setMom((prev) => [fallback, ...prev])
        setNomorMom(nextMomSeq)
        recordLog(by, `Membuat MOM ${finalNomor} (${payload.jenis})`, 'MOM')
        return fallback
      }
    },

    updateMom: (id: string, patch: Partial<Mom>, by: string) => {
      setMom((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      )
      recordLog(by, `Memperbarui notulensi MOM`, 'MOM')
      api.updateMom(id, patch).catch(() => {})
    },

    toggleTask: (momId: string, taskIndex: number) => {
      let updatedTasks: Mom['tasks'] | undefined
      setMom((prev) =>
        prev.map((item) => {
          if (item.id !== momId) return item
          updatedTasks = item.tasks.map((task, idx) =>
            idx === taskIndex ? { ...task, selesai: !task.selesai } : task,
          )
          return { ...item, tasks: updatedTasks }
        }),
      )
      if (updatedTasks) {
        api.updateMom(momId, { tasks: updatedTasks }).catch(() => {})
      }
    },

    addRapat: (payload: Omit<Rapat, 'id'>, by: string) => {
      const tempId = `r${Date.now()}`
      setRapat((prev) => [...prev, { ...payload, id: tempId }])
      recordLog(by, `Jadwal rapat: ${payload.judul}`, 'Kalender')

      api
        .addRapat({ ...payload, periodId: period })
        .then((saved) => {
          setRapat((prev) => prev.map((x) => (x.id === tempId ? saved : x)))
        })
        .catch(() => {})
    },

    addTrx: (payload: Omit<Transaksi, 'id'>, by: string) => {
      const tempId = `t${Date.now()}`
      setTrx((prev) => [{ ...payload, id: tempId }, ...prev])
      recordLog(by, `${payload.tipe} Rp${payload.nominal}`, 'Keuangan')

      api
        .addTrx({ ...payload, periodId: period })
        .then((saved) => {
          setTrx((prev) => prev.map((x) => (x.id === tempId ? saved : x)))
        })
        .catch(() => {})
    },

    addPoster: (
      payload: Omit<PosterRequest, 'id' | 'status' | 'tgl' | 'by'>,
      by: string,
    ) => {
      const tempId = `pr${Date.now()}`
      const optimistic: PosterRequest = {
        ...payload,
        id: tempId,
        status: 'Diajukan',
        by,
        tgl: new Date().toISOString().slice(0, 10),
      }
      setPosters((prev) => [optimistic, ...prev])
      recordLog(by, `Request desain "${payload.namaKegiatan}" → Kominfo`, 'Kominfo')

      api
        .addPoster({ ...payload, periodId: period })
        .then((saved) => {
          setPosters((prev) => prev.map((x) => (x.id === tempId ? saved : x)))
        })
        .catch(() => {})
    },

    setPosterStatus: (
      id: string,
      status: PosterStatus,
      by: string,
      catatanKominfo?: string,
    ) => {
      setPosters((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status,
                catatanKominfo: catatanKominfo ?? item.catatanKominfo,
              }
            : item,
        ),
      )
      recordLog(by, `Status request desain → ${status}`, 'Kominfo')
      api.setPosterStatus(id, status, catatanKominfo).catch(() => {})
    },

    addUndangan: (
      payload: Omit<UndanganEksternal, 'id' | 'by'>,
      by: string,
    ) => {
      const tempId = `und${Date.now()}`
      const optimistic: UndanganEksternal = {
        ...payload,
        id: tempId,
        by,
      }
      setUndangans((prev) => [optimistic, ...prev])
      recordLog(
        by,
        `Catat undangan eksternal: ${payload.namaAcara} (${payload.penyelenggara})`,
        'Eksternal',
      )

      api
        .addUndangan({ ...payload, periodId: period })
        .then((saved) => {
          setUndangans((prev) => prev.map((x) => (x.id === tempId ? saved : x)))
        })
        .catch(() => {})
    },

    setUndanganStatus: (
      id: string,
      status: UndanganStatus,
      by: string,
      catatan?: string,
    ) => {
      setUndangans((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status, catatan: catatan ?? item.catatan }
            : item,
        ),
      )
      recordLog(by, `Status undangan eksternal → ${status}`, 'Eksternal')
      api.setUndanganStatus(id, status, catatan).catch(() => {})
    },

    toggleUndanganPublikasiIg: (id: string, by: string) => {
      let nextVal = true
      setUndangans((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item
          nextVal = !item.publikasiIg
          return { ...item, publikasiIg: nextVal }
        }),
      )
      recordLog(
        by,
        `Status publikasi IG undangan eksternal → ${nextVal ? 'Sudah Dipublikasi' : 'Belum Dipublikasi'}`,
        'Kominfo',
      )
    },

    addJobdesk: (
      payload: Omit<CendrawakuJobdesk, 'id' | 'by'>,
      by: string,
    ) => {
      const tempId = `jd${Date.now()}`
      setJobdesks((prev) => [{ ...payload, id: tempId, by }, ...prev])
      recordLog(by, `Tambah job desk "${payload.judul}"`, 'Cendrawaku')

      api
        .addJobdesk({ ...payload, periodId: period })
        .then((saved) => {
          setJobdesks((prev) => prev.map((x) => (x.id === tempId ? saved : x)))
        })
        .catch(() => {})
    },

    setJobdeskStatus: (id: string, status: JobdeskStatus, by: string) => {
      setJobdesks((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      )
      recordLog(by, `Status job desk → ${status}`, 'Cendrawaku')
      api.setJobdeskStatus(id, status).catch(() => {})
    },

    deleteJobdesk: (id: string, by: string) => {
      setJobdesks((prev) => prev.filter((item) => item.id !== id))
      recordLog(by, `Hapus job desk`, 'Cendrawaku')
      api.deleteJobdesk(id).catch(() => {})
    },

    addMember: async (
      member: Member & { unitId: string; role: Role },
      by: string,
    ): Promise<{ tempPassword: string }> => {
      const saved = await api.addMember({
        nim: member.nim,
        nama: member.nama,
        unitId: member.unitId,
        role: member.role,
      })
      setMembers((prev) => [
        ...prev,
        {
          nim: member.nim,
          nama: member.nama,
          jabatan: member.jabatan,
          aktif: true,
          memberships: [{ unitId: member.unitId, role: member.role }],
        },
      ])
      recordLog(by, `Tambah anggota ${member.nama} (${member.nim})`, 'Anggota')
      return { tempPassword: saved.tempPassword }
    },

    toggleMember: (nim: string, by: string) => {
      setMembers((prev) =>
        prev.map((member) =>
          member.nim === nim ? { ...member, aktif: !member.aktif } : member,
        ),
      )
      recordLog(by, `Ubah status anggota ${nim}`, 'Anggota')
      api.toggleMember(nim).catch(() => {})
    },

    resetPw: async (nim: string, by: string): Promise<string> => {
      const res = await api.resetPassword(nim)
      recordLog(by, `Reset password ${nim}`, 'Anggota')
      return res.tempPassword
    },

    deleteMember: async (nim: string, by: string): Promise<void> => {
      await api.deleteMember(nim)
      setMembers((prev) => prev.filter((member) => member.nim !== nim))
      recordLog(by, `Hapus akun anggota ${nim}`, 'Anggota')
    },

    addItem: (key: MasterItemKey, nama: string) => {
      getItemSetter(key)((prev) => [
        ...prev,
        { nama, aktif: true, dipakai: false },
      ])
      api
        .addMasterItem(getMasterCategory(key), nama)
        .then((saved) => setMasterRaw((prev) => [...prev, saved]))
        .catch(() => {})
    },

    toggleItem: (key: MasterItemKey, nama: string) => {
      getItemSetter(key)((prev) =>
        prev.map((item) =>
          item.nama === nama ? { ...item, aktif: !item.aktif } : item,
        ),
      )
      const cat = getMasterCategory(key)
      const found = masterRaw.find((m) => m.category === cat && m.nama === nama)
      if (found) {
        api.toggleMasterItem(found.id).catch(() => {})
      }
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
