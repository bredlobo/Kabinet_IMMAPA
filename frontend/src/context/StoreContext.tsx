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
  ImportMemberRowInput,
  ImportMembersResult,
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
import { useToast } from './ToastContext'

function getErrMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback
}

function useStoreState() {
  const { user, period } = useAuth()
  const { notify } = useToast()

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
  const [nomorSurat, setNomorSurat] = useState(0)
  const [nomorMom, setNomorMom] = useState(0)

  // Sinkronkan data live dari PostgreSQL saat user login atau periode berubah
  useEffect(() => {
    if (!user || !getToken() || !period) return
    let active = true

    Promise.allSettled([
      api.listSurat(period),
      api.listMom(period),
      api.listRapat(period),
      api.listKeuangan(period),
      api.listPoster(period),
      api.listUndangan(period),
      api.listJobdesk(period),
      api.listMembers(),
      api.getCounters(period),
      api.listMasterItems(),
      api.listActivityLog(period),
    ]).then((results) => {
      if (!active) return
      const [
        suratRes,
        momRes,
        rapatRes,
        trxRes,
        posterRes,
        undanganRes,
        jobdeskRes,
        memberRes,
        countersRes,
        mastersRes,
        logsRes,
      ] = results

      if (suratRes.status === 'fulfilled') setSurat(suratRes.value)
      if (momRes.status === 'fulfilled') setMom(momRes.value)
      if (rapatRes.status === 'fulfilled') setRapat(rapatRes.value)
      if (trxRes.status === 'fulfilled') setTrx(trxRes.value)
      if (posterRes.status === 'fulfilled') setPosters(posterRes.value)
      if (undanganRes.status === 'fulfilled') setUndangans(undanganRes.value)
      if (jobdeskRes.status === 'fulfilled') setJobdesks(jobdeskRes.value)
      if (memberRes.status === 'fulfilled') setMembers(memberRes.value)
      if (countersRes.status === 'fulfilled') {
        setNomorSurat(countersRes.value.nomorSurat)
        setNomorMom(countersRes.value.nomorMom)
      }
      if (mastersRes.status === 'fulfilled') {
        setMasterRaw(mastersRes.value)
        setJenisSurat(
          mastersRes.value.filter((i) => i.category === 'JENIS_SURAT'),
        )
        setJenisRapat(
          mastersRes.value.filter((i) => i.category === 'JENIS_RAPAT'),
        )
        setSumber(mastersRes.value.filter((i) => i.category === 'SUMBER_DANA'))
      }
      if (logsRes.status === 'fulfilled') setLog(logsRes.value)
    })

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

    setNomorSuratManual: async (angkaBaru: number, by: string) => {
      const safe = Math.max(0, Math.floor(angkaBaru))
      const prevVal = nomorSurat
      setNomorSurat(safe)
      try {
        const res = await api.updateCounters({
          periodId: period,
          nomorSurat: safe,
        })
        setNomorSurat(res.nomorSurat)
        recordLog(
          by,
          `Mengubah No. Surat menjadi ${String(res.nomorSurat).padStart(3, '0')}`,
          'Surat',
        )
      } catch (err) {
        setNomorSurat(prevVal)
        notify(getErrMessage(err, 'Gagal mengubah nomor surat'), 'error')
        throw err
      }
    },

    setNomorMomManual: async (angkaBaru: number, by: string) => {
      const safe = Math.max(0, Math.floor(angkaBaru))
      const prevVal = nomorMom
      setNomorMom(safe)
      try {
        const res = await api.updateCounters({
          periodId: period,
          nomorMom: safe,
        })
        setNomorMom(res.nomorMom)
        recordLog(
          by,
          `Mengubah No. MOM menjadi ${String(res.nomorMom).padStart(3, '0')}`,
          'MOM',
        )
      } catch (err) {
        setNomorMom(prevVal)
        notify(getErrMessage(err, 'Gagal mengubah nomor MOM'), 'error')
        throw err
      }
    },

    addSurat: async (
      payload: Omit<Surat, 'id' | 'status' | 'tgl' | 'by'>,
      by: string,
    ): Promise<Surat> => {
      try {
        const saved = await api.addSurat({ ...payload, periodId: period })
        setSurat((prev) => [saved, ...prev])
        recordLog(by, `Mengajukan surat: ${saved.perihal}`, 'Surat')
        return saved
      } catch (err) {
        notify(getErrMessage(err, 'Gagal mengajukan surat'), 'error')
        throw err
      }
    },

    setSuratStatus: async (
      id: string,
      status: SuratStatus,
      by: string,
      extra: Partial<Surat> = {},
    ): Promise<Surat> => {
      const prevList = surat
      try {
        const saved = await api.setSuratStatus(id, status, extra.catatan)
        setSurat((prev) => prev.map((x) => (x.id === id ? saved : x)))
        if (status === 'Selesai') {
          const counters = await api.getCounters(period)
          setNomorSurat(counters.nomorSurat)
        }
        recordLog(by, `Surat → ${status}`, 'Surat')
        return saved
      } catch (err) {
        setSurat(prevList)
        notify(getErrMessage(err, 'Gagal mengubah status surat'), 'error')
        throw err
      }
    },

    updateSuratNomor: async (id: string, nomorBaru: string, by: string) => {
      const clean = nomorBaru.trim()
      if (!clean) return
      const prevList = surat
      try {
        const saved = await api.updateSuratNomor(id, clean)
        setSurat((prev) => prev.map((item) => (item.id === id ? saved : item)))
        recordLog(by, `Mengubah nomor surat menjadi ${saved.nomor}`, 'Surat')
      } catch (err) {
        setSurat(prevList)
        notify(getErrMessage(err, 'Gagal mengubah nomor surat'), 'error')
        throw err
      }
    },

    replaceSuratFileAndResubmit: async (
      id: string,
      fileName: string,
      fileUrl: string,
      by: string,
    ) => {
      const prevList = surat
      try {
        const saved = await api.replaceSuratFile(id, fileName, fileUrl)
        setSurat((prev) => prev.map((item) => (item.id === id ? saved : item)))
        recordLog(
          by,
          `Mengganti file revisi (${fileName}) & mengajukan ulang surat`,
          'Surat',
        )
        return saved
      } catch (err) {
        setSurat(prevList)
        notify(getErrMessage(err, 'Gagal mengganti file revisi'), 'error')
        throw err
      }
    },

    updateSurat: async (
      id: string,
      patch: Partial<Pick<Surat, 'jenis' | 'perihal' | 'tujuan' | 'ket'>>,
      by: string,
    ): Promise<Surat> => {
      const prevList = surat
      try {
        const saved = await api.updateSurat(id, patch)
        setSurat((prev) => prev.map((item) => (item.id === id ? saved : item)))
        recordLog(by, `Edit surat: ${saved.perihal}`, 'Surat')
        return saved
      } catch (err) {
        setSurat(prevList)
        notify(getErrMessage(err, 'Gagal mengubah surat'), 'error')
        throw err
      }
    },

    deleteSurat: async (id: string, by: string): Promise<void> => {
      const prevList = surat
      setSurat((prev) => prev.filter((item) => item.id !== id))
      try {
        await api.deleteSurat(id)
        recordLog(by, `Menghapus surat`, 'Surat')
      } catch (err) {
        setSurat(prevList)
        notify(getErrMessage(err, 'Gagal menghapus surat'), 'error')
        throw err
      }
    },

    addMom: async (
      payload: Omit<Mom, 'id' | 'nomor'> & { nomor?: string },
      by: string,
    ): Promise<Mom> => {
      const tanggal = payload.tgl ? new Date(payload.tgl) : new Date()
      const validDate = Number.isNaN(tanggal.getTime()) ? new Date() : tanggal
      const autoNomor = `${String(nomorMom).padStart(3, '0')}/MOM/IMMAPA/${ROMAN_MONTHS[validDate.getMonth()]}/${validDate.getFullYear()}`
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
        setNomorMom((n) => n + 1)
        recordLog(by, `Membuat MOM ${saved.nomor} (${saved.jenis})`, 'MOM')
        return saved
      } catch (err) {
        notify(getErrMessage(err, 'Gagal membuat MOM'), 'error')
        throw err
      }
    },

    updateMom: async (
      id: string,
      patch: Partial<Mom>,
      by: string,
    ): Promise<Mom> => {
      const prevList = mom
      try {
        const saved = await api.updateMom(id, patch)
        setMom((prev) => prev.map((item) => (item.id === id ? saved : item)))
        recordLog(by, `Memperbarui notulensi MOM`, 'MOM')
        return saved
      } catch (err) {
        setMom(prevList)
        notify(getErrMessage(err, 'Gagal menyimpan notulensi MOM'), 'error')
        throw err
      }
    },

    deleteMom: async (id: string, by: string): Promise<void> => {
      const prevList = mom
      setMom((prev) => prev.filter((item) => item.id !== id))
      try {
        await api.deleteMom(id)
        recordLog(by, `Menghapus MOM`, 'MOM')
      } catch (err) {
        setMom(prevList)
        notify(getErrMessage(err, 'Gagal menghapus MOM'), 'error')
        throw err
      }
    },

    toggleTask: async (momId: string, taskIndex: number) => {
      const prevList = mom
      const targetMom = mom.find((item) => item.id === momId)
      if (!targetMom || !targetMom.tasks[taskIndex]) return

      const updatedTasks = targetMom.tasks.map((task, idx) =>
        idx === taskIndex ? { ...task, selesai: !task.selesai } : task,
      )
      setMom((prev) =>
        prev.map((item) =>
          item.id === momId ? { ...item, tasks: updatedTasks } : item,
        ),
      )

      try {
        const taskWithId = targetMom.tasks[taskIndex] as Mom['tasks'][number] & {
          id?: string
        }
        if (taskWithId.id) {
          await api.toggleMomTask(taskWithId.id)
        } else {
          const saved = await api.updateMom(momId, { tasks: updatedTasks })
          setMom((prev) =>
            prev.map((item) => (item.id === momId ? saved : item)),
          )
        }
      } catch (err) {
        setMom(prevList)
        notify(getErrMessage(err, 'Gagal mengubah status tugas MOM'), 'error')
        throw err
      }
    },

    addRapat: async (
      payload: Omit<Rapat, 'id'>,
      by: string,
    ): Promise<Rapat> => {
      try {
        const saved = await api.addRapat({ ...payload, periodId: period })
        setRapat((prev) => [...prev, saved])
        recordLog(by, `Jadwal rapat: ${saved.judul}`, 'Kalender')
        return saved
      } catch (err) {
        notify(getErrMessage(err, 'Gagal menyimpan jadwal rapat'), 'error')
        throw err
      }
    },

    updateRapat: async (
      id: string,
      patch: Partial<Omit<Rapat, 'id'>>,
      by: string,
    ): Promise<Rapat> => {
      const prevList = rapat
      try {
        const saved = await api.updateRapat(id, patch)
        setRapat((prev) => prev.map((item) => (item.id === id ? saved : item)))
        recordLog(by, `Edit jadwal rapat: ${saved.judul}`, 'Kalender')
        return saved
      } catch (err) {
        setRapat(prevList)
        notify(getErrMessage(err, 'Gagal mengubah jadwal rapat'), 'error')
        throw err
      }
    },

    deleteRapat: async (id: string, by: string): Promise<void> => {
      const prevList = rapat
      setRapat((prev) => prev.filter((item) => item.id !== id))
      try {
        await api.deleteRapat(id)
        recordLog(by, `Menghapus jadwal rapat`, 'Kalender')
      } catch (err) {
        setRapat(prevList)
        notify(getErrMessage(err, 'Gagal menghapus jadwal rapat'), 'error')
        throw err
      }
    },

    addTrx: async (
      payload: Omit<Transaksi, 'id'>,
      by: string,
    ): Promise<Transaksi> => {
      try {
        const saved = await api.addTrx({ ...payload, periodId: period })
        setTrx((prev) => [saved, ...prev])
        recordLog(by, `${saved.tipe} Rp${saved.nominal}`, 'Keuangan')
        return saved
      } catch (err) {
        notify(getErrMessage(err, 'Gagal menyimpan transaksi'), 'error')
        throw err
      }
    },

    updateTrx: async (
      id: string,
      patch: Partial<
        Pick<
          Transaksi,
          'prokerId' | 'tipe' | 'sumber' | 'tgl' | 'nominal' | 'ket' | 'nota'
        >
      >,
      by: string,
    ): Promise<Transaksi> => {
      const prevList = trx
      try {
        const saved = await api.updateTrx(id, patch)
        setTrx((prev) => prev.map((item) => (item.id === id ? saved : item)))
        recordLog(by, `Edit transaksi Rp${saved.nominal}`, 'Keuangan')
        return saved
      } catch (err) {
        setTrx(prevList)
        notify(getErrMessage(err, 'Gagal mengubah transaksi'), 'error')
        throw err
      }
    },

    cancelTrx: async (
      id: string,
      alasanBatal: string,
      by: string,
    ): Promise<Transaksi> => {
      const prevList = trx
      try {
        const saved = await api.cancelTrx(id, alasanBatal)
        setTrx((prev) => prev.map((item) => (item.id === id ? saved : item)))
        recordLog(by, `Batalkan transaksi: ${alasanBatal}`, 'Keuangan')
        return saved
      } catch (err) {
        setTrx(prevList)
        notify(getErrMessage(err, 'Gagal membatalkan transaksi'), 'error')
        throw err
      }
    },

    addPoster: async (
      payload: Omit<PosterRequest, 'id' | 'status' | 'tgl' | 'by'>,
      by: string,
    ): Promise<PosterRequest> => {
      try {
        const saved = await api.addPoster({ ...payload, periodId: period })
        setPosters((prev) => [saved, ...prev])
        recordLog(
          by,
          `Request desain "${saved.namaKegiatan}" → Kominfo`,
          'Kominfo',
        )
        return saved
      } catch (err) {
        notify(getErrMessage(err, 'Gagal mengirim request desain'), 'error')
        throw err
      }
    },

    setPosterStatus: async (
      id: string,
      status: PosterStatus,
      by: string,
      catatanKominfo?: string,
    ): Promise<PosterRequest> => {
      const prevList = posters
      try {
        const saved = await api.setPosterStatus(id, status, catatanKominfo)
        setPosters((prev) => prev.map((item) => (item.id === id ? saved : item)))
        recordLog(by, `Status request desain → ${status}`, 'Kominfo')
        return saved
      } catch (err) {
        setPosters(prevList)
        notify(
          getErrMessage(err, 'Gagal mengubah status request desain'),
          'error',
        )
        throw err
      }
    },

    updatePoster: async (
      id: string,
      patch: Partial<
        Omit<PosterRequest, 'id' | 'unitId' | 'status' | 'tgl' | 'by'>
      >,
      by: string,
    ): Promise<PosterRequest> => {
      const prevList = posters
      try {
        const saved = await api.updatePoster(id, patch)
        setPosters((prev) => prev.map((item) => (item.id === id ? saved : item)))
        recordLog(by, `Edit request desain "${saved.namaKegiatan}"`, 'Kominfo')
        return saved
      } catch (err) {
        setPosters(prevList)
        notify(getErrMessage(err, 'Gagal mengubah request desain'), 'error')
        throw err
      }
    },

    deletePoster: async (id: string, by: string): Promise<void> => {
      const prevList = posters
      setPosters((prev) => prev.filter((item) => item.id !== id))
      try {
        await api.deletePoster(id)
        recordLog(by, `Menghapus request desain`, 'Kominfo')
      } catch (err) {
        setPosters(prevList)
        notify(getErrMessage(err, 'Gagal menghapus request desain'), 'error')
        throw err
      }
    },

    addUndangan: async (
      payload: Omit<UndanganEksternal, 'id' | 'by'>,
      by: string,
    ): Promise<UndanganEksternal> => {
      try {
        const saved = await api.addUndangan({ ...payload, periodId: period })
        setUndangans((prev) => [saved, ...prev])
        recordLog(
          by,
          `Catat undangan eksternal: ${saved.namaAcara} (${saved.penyelenggara})`,
          'Eksternal',
        )
        return saved
      } catch (err) {
        notify(getErrMessage(err, 'Gagal mencatat undangan eksternal'), 'error')
        throw err
      }
    },

    setUndanganStatus: async (
      id: string,
      status: UndanganStatus,
      by: string,
      catatan?: string,
    ): Promise<UndanganEksternal> => {
      const prevList = undangans
      try {
        const saved = await api.setUndanganStatus(id, status, catatan)
        setUndangans((prev) =>
          prev.map((item) => (item.id === id ? saved : item)),
        )
        recordLog(by, `Status undangan eksternal → ${status}`, 'Eksternal')
        return saved
      } catch (err) {
        setUndangans(prevList)
        notify(getErrMessage(err, 'Gagal mengubah status undangan'), 'error')
        throw err
      }
    },

    toggleUndanganPublikasiIg: async (id: string, by: string) => {
      const prevList = undangans
      const current = undangans.find((u) => u.id === id)
      if (!current) return
      const nextVal = !current.publikasiIg

      setUndangans((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, publikasiIg: nextVal } : item,
        ),
      )

      try {
        const saved = await api.setUndanganPublikasiIg(id, nextVal)
        setUndangans((prev) =>
          prev.map((item) => (item.id === id ? saved : item)),
        )
        recordLog(
          by,
          `Status publikasi IG undangan eksternal → ${nextVal ? 'Sudah Dipublikasi' : 'Belum Dipublikasi'}`,
          'Kominfo',
        )
      } catch (err) {
        setUndangans(prevList)
        notify(
          getErrMessage(err, 'Gagal mengubah status publikasi IG'),
          'error',
        )
        throw err
      }
    },

    updateUndangan: async (
      id: string,
      patch: Partial<Omit<UndanganEksternal, 'id' | 'by'>>,
      by: string,
    ): Promise<UndanganEksternal> => {
      const prevList = undangans
      try {
        const saved = await api.updateUndangan(id, patch)
        setUndangans((prev) =>
          prev.map((item) => (item.id === id ? saved : item)),
        )
        recordLog(by, `Edit undangan eksternal: ${saved.namaAcara}`, 'Eksternal')
        return saved
      } catch (err) {
        setUndangans(prevList)
        notify(getErrMessage(err, 'Gagal mengubah catatan undangan'), 'error')
        throw err
      }
    },

    deleteUndangan: async (id: string, by: string): Promise<void> => {
      const prevList = undangans
      setUndangans((prev) => prev.filter((item) => item.id !== id))
      try {
        await api.deleteUndangan(id)
        recordLog(by, `Menghapus catatan undangan eksternal`, 'Eksternal')
      } catch (err) {
        setUndangans(prevList)
        notify(getErrMessage(err, 'Gagal menghapus catatan undangan'), 'error')
        throw err
      }
    },

    addJobdesk: async (
      payload: Omit<CendrawakuJobdesk, 'id' | 'by'>,
      by: string,
    ): Promise<CendrawakuJobdesk> => {
      try {
        const saved = await api.addJobdesk({ ...payload, periodId: period })
        setJobdesks((prev) => [saved, ...prev])
        recordLog(by, `Tambah job desk "${saved.judul}"`, 'Cendrawaku')
        return saved
      } catch (err) {
        notify(getErrMessage(err, 'Gagal menambahkan job desk'), 'error')
        throw err
      }
    },

    setJobdeskStatus: async (
      id: string,
      status: JobdeskStatus,
      by: string,
    ): Promise<CendrawakuJobdesk> => {
      const prevList = jobdesks
      setJobdesks((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      )
      try {
        const saved = await api.setJobdeskStatus(id, status)
        setJobdesks((prev) =>
          prev.map((item) => (item.id === id ? saved : item)),
        )
        recordLog(by, `Status job desk → ${status}`, 'Cendrawaku')
        return saved
      } catch (err) {
        setJobdesks(prevList)
        notify(getErrMessage(err, 'Gagal mengubah status job desk'), 'error')
        throw err
      }
    },

    deleteJobdesk: async (id: string, by: string) => {
      const prevList = jobdesks
      setJobdesks((prev) => prev.filter((item) => item.id !== id))
      try {
        await api.deleteJobdesk(id)
        recordLog(by, `Hapus job desk`, 'Cendrawaku')
      } catch (err) {
        setJobdesks(prevList)
        notify(getErrMessage(err, 'Gagal menghapus job desk'), 'error')
        throw err
      }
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

    toggleMember: async (nim: string, by: string) => {
      const prevList = members
      setMembers((prev) =>
        prev.map((member) =>
          member.nim === nim ? { ...member, aktif: !member.aktif } : member,
        ),
      )
      try {
        await api.toggleMember(nim)
        recordLog(by, `Ubah status anggota ${nim}`, 'Anggota')
      } catch (err) {
        setMembers(prevList)
        notify(getErrMessage(err, 'Gagal mengubah status anggota'), 'error')
        throw err
      }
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

    updateMember: async (
      nim: string,
      payload: { nama?: string; role: Role; unitId: string },
      by: string,
    ): Promise<void> => {
      await api.updateMember(nim, payload)
      const fresh = await api.listMembers()
      setMembers(fresh)
      recordLog(
        by,
        `Ubah peran/divisi ${nim} → ${payload.role} (${payload.unitId})`,
        'Anggota',
      )
    },

    importMembers: async (
      rows: ImportMemberRowInput[],
      by: string,
    ): Promise<ImportMembersResult> => {
      const result = await api.importMembers(rows)
      const fresh = await api.listMembers()
      setMembers(fresh)
      recordLog(
        by,
        `Impor Excel anggota: ${result.created} berhasil, ${result.failedCount} gagal`,
        'Anggota',
      )
      return result
    },

    addItem: async (key: MasterItemKey, nama: string) => {
      try {
        const saved = await api.addMasterItem(getMasterCategory(key), nama)
        setMasterRaw((prev) => [...prev, saved])
        getItemSetter(key)((prev) => [
          ...prev,
          { nama: saved.nama, aktif: saved.aktif, dipakai: saved.dipakai },
        ])
      } catch (err) {
        notify(getErrMessage(err, 'Gagal menambahkan item master'), 'error')
        throw err
      }
    },

    toggleItem: async (key: MasterItemKey, nama: string) => {
      const cat = getMasterCategory(key)
      const found = masterRaw.find((m) => m.category === cat && m.nama === nama)
      if (!found) return
      const setter = getItemSetter(key)
      setter((prev) =>
        prev.map((item) =>
          item.nama === nama ? { ...item, aktif: !item.aktif } : item,
        ),
      )
      try {
        await api.toggleMasterItem(found.id)
      } catch (err) {
        setter((prev) =>
          prev.map((item) =>
            item.nama === nama ? { ...item, aktif: !item.aktif } : item,
          ),
        )
        notify(getErrMessage(err, 'Gagal mengubah status master'), 'error')
        throw err
      }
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
