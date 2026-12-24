import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Handshake,
  MapPin,
  Package,
  Plus,
  ShieldAlert,
  Ticket,
  Trash2,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Badge, Field, Modal } from '../components/ui'
import { PROKER_STATUS_CLASS } from '../constants/permissions'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { units } from '../data/mock'
import { MomPanel } from '../features/mom/MomPanel'
import { api } from '../services/api'
import type { JobdeskStatus, ProkerDivisi } from '../types'
import { formatProkerDate } from '../utils/format'

const PROKER_DIVISIONS: Array<{
  id: ProkerDivisi
  label: string
  icon: LucideIcon
}> = [
  { id: 'Logistik', label: 'Logistik', icon: Package },
  { id: 'Acara', label: 'Acara', icon: Ticket },
  { id: 'Sponsor', label: 'Sponsor', icon: Handshake },
  { id: 'PDD', label: 'PDD', icon: Camera },
]

const JOBDESK_STATUS_OPTIONS: JobdeskStatus[] = [
  'Belum Dikerjakan',
  'Sedang Dikerjakan',
  'Selesai',
]

export function ProkerDetailPage() {
  const { prokerId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user, readOnly } = useAuth()
  const store = useStore()
  const { notify } = useToast()

  const [activeDivisi, setActiveDivisi] = useState<ProkerDivisi>('Logistik')
  const [addMemberOpen, setAddMemberOpen] = useState(false)
  const [memberForm, setMemberForm] = useState({
    nim: '',
    nama: '',
    jabatan: 'Staf' as 'Koordinator' | 'Staf',
  })
  const [memberErr, setMemberErr] = useState('')
  const [savingMember, setSavingMember] = useState(false)
  const [tempPwInfo, setTempPwInfo] = useState<{
    nama: string
    nim: string
    password: string
    divisi: ProkerDivisi
  } | null>(null)

  const [addJobOpen, setAddJobOpen] = useState(false)
  const [jobForm, setJobForm] = useState({
    judul: '',
    deskripsi: '',
    pj: '',
    tenggat: '',
    status: 'Belum Dikerjakan' as JobdeskStatus,
  })
  const [jobErr, setJobErr] = useState('')
  const [savingJob, setSavingJob] = useState(false)

  const {
    data: proker,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['proker-detail', prokerId],
    queryFn: () => api.getProkerDetail(prokerId!),
    enabled: Boolean(prokerId),
    retry: false,
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-2xl bg-white/[0.05] animate-pulse" />
        <div className="h-64 rounded-2xl bg-white/[0.05] animate-pulse" />
      </div>
    )
  }

  if (isError || !proker) {
    return (
      <div className="card text-center py-12 space-y-3">
        <p className="font-head font-bold text-lg text-white">
          {isError
            ? 'Gagal memuat detail program kerja.'
            : 'Program kerja tidak ditemukan.'}
        </p>
        {isError && (
          <p className="text-xs text-maroon-300 max-w-md mx-auto">
            {error instanceof Error
              ? error.message
              : 'Endpoint detail proker belum aktif di backend.'}{' '}
            — Pastikan backend sudah di-restart (lokal) atau di-redeploy
            (Azure).
          </p>
        )}
        <div className="flex justify-center gap-2 pt-1">
          <button className="btn-ghost" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} />
            Kembali
          </button>
          <button className="btn" onClick={() => refetch()}>
            Coba Lagi
          </button>
        </div>
      </div>
    )
  }

  const ownerUnit = units.find((u) => u.id === proker.unitId)?.nama ?? proker.unitId
  const isFinished = proker.status === 'Selesai'

  const isAdminOrOwner = Boolean(
    user?.memberships.some(
      (m) =>
        m.unitId === '*' ||
        m.role === 'SEKRETARIS_INTI' ||
        (m.role === 'KADIV_KABINET' && m.unitId === proker.unitId) ||
        ((m.role === 'KETUA_WAKIL_CENDRAWAKU' ||
          m.role === 'WAKIL_CENDRAWAKU') &&
          proker.unitId === 'cendrawaku'),
    ),
  )

  const isKoordinator = proker.panitia.some(
    (p) => p.nim === user?.nim && p.jabatan === 'Koordinator',
  )
  const isRegisteredPanitia = proker.panitia.some((p) => p.nim === user?.nim)

  const canManagePanitia = !readOnly && !isFinished && (isAdminOrOwner || isKoordinator)
  const canEditJobdesk =
    !readOnly &&
    !isFinished &&
    (isAdminOrOwner ||
      isRegisteredPanitia ||
      Boolean(user?.memberships.some((m) => m.unitId === proker.unitId)))

  const divisiPanitia = proker.panitia.filter((p) => p.divisi === activeDivisi)
  const divisiJobdesks = proker.jobdesks.filter((j) => j.divisi === activeDivisi)
  const doneJobCount = divisiJobdesks.filter((j) => j.status === 'Selesai').length
  const progressPct = divisiJobdesks.length
    ? Math.round((doneJobCount / divisiJobdesks.length) * 100)
    : 0

  const refreshDetail = () =>
    queryClient.invalidateQueries({ queryKey: ['proker-detail', prokerId] })

  const handleAddPanitia = async () => {
    if (!/^\d{8,15}$/.test(memberForm.nim)) {
      setMemberErr('NIM harus berupa 8–15 digit angka')
      return
    }
    if (!memberForm.nama.trim()) {
      setMemberErr('Nama lengkap wajib diisi')
      return
    }

    setSavingMember(true)
    setMemberErr('')
    try {
      const created = await api.addProkerPanitia(proker.id, {
        divisi: activeDivisi,
        nim: memberForm.nim.trim(),
        nama: memberForm.nama.trim(),
        jabatan: memberForm.jabatan,
      })
      await refreshDetail()
      setAddMemberOpen(false)
      setMemberForm({ nim: '', nama: '', jabatan: 'Staf' })

      if (created.tempPassword) {
        setTempPwInfo({
          nama: created.nama,
          nim: created.nim,
          password: created.tempPassword,
          divisi: activeDivisi,
        })
      }
      notify(
        `${created.nama} ditambahkan ke Divisi ${activeDivisi}`,
        'success',
      )
    } catch (err) {
      setMemberErr(
        err instanceof Error ? err.message : 'Gagal menambahkan anggota divisi',
      )
    } finally {
      setSavingMember(false)
    }
  }

  const handleRemovePanitia = async (panitiaId: string, nama: string) => {
    try {
      await api.removeProkerPanitia(proker.id, panitiaId)
      await refreshDetail()
      notify(`${nama} dihapus dari kepanitiaan`, 'info')
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal menghapus panitia',
        'error',
      )
    }
  }

  const handleAddJobdesk = async () => {
    if (!jobForm.judul.trim()) {
      setJobErr('Judul job desk wajib diisi')
      return
    }
    setSavingJob(true)
    setJobErr('')
    try {
      await api.addProkerJobdesk(proker.id, {
        divisi: activeDivisi,
        judul: jobForm.judul.trim(),
        deskripsi: jobForm.deskripsi.trim(),
        pj: jobForm.pj.trim(),
        tenggat: jobForm.tenggat,
        status: jobForm.status,
      })
      await refreshDetail()
      setAddJobOpen(false)
      setJobForm({
        judul: '',
        deskripsi: '',
        pj: '',
        tenggat: '',
        status: 'Belum Dikerjakan',
      })
      notify('Job desk berhasil ditambahkan', 'success')
    } catch (err) {
      setJobErr(
        err instanceof Error ? err.message : 'Gagal menambahkan job desk',
      )
    } finally {
      setSavingJob(false)
    }
  }

  const handleToggleJobStatus = async (jobId: string, nextStatus: JobdeskStatus) => {
    try {
      await api.updateProkerJobdeskStatus(proker.id, jobId, nextStatus)
      await refreshDetail()
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal mengubah status job desk',
        'error',
      )
    }
  }

  const handleDeleteJobdesk = async (jobId: string) => {
    try {
      await api.removeProkerJobdesk(proker.id, jobId)
      await refreshDetail()
      notify('Job desk dihapus', 'info')
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal menghapus job desk',
        'error',
      )
    }
  }

  return (
    <div className="space-y-5 pb-10">
      {/* Header Proker */}
      <div className="card !p-5 sm:!p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => navigate(-1)}
            className="btn-ghost !min-h-[38px] !px-3 text-xs"
          >
            <ArrowLeft size={15} />
            Kembali
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-white/[0.06] border border-white/15 text-navy-200">
              {ownerUnit}
            </span>
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${PROKER_STATUS_CLASS[proker.status]}`}
            >
              {proker.status}
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-white/10 space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-widest text-maroon-300">
            KEPANITIAAN PROGRAM KERJA
          </p>
          <h1 className="font-head text-2xl sm:text-3xl font-extrabold text-white">
            {proker.nama}
          </h1>
          <div className="flex flex-wrap gap-4 text-xs sm:text-sm text-white/65">
            <span className="inline-flex items-center gap-1.5 num">
              <CalendarDays size={14} className="text-navy-400" />
              {formatProkerDate(proker)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} className="text-maroon-300" />
              {proker.tempat}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users size={14} className="text-emerald-300" />
              Total Panitia: <b className="text-white">{proker.panitia.length}</b>
            </span>
          </div>
        </div>

        {isFinished && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3.5 text-xs sm:text-sm text-emerald-200 flex items-start gap-2.5">
            <ShieldAlert size={18} className="shrink-0 mt-0.5 text-emerald-300" />
            <p>
              Proker ini berstatus <b>Selesai</b>. Seluruh panitia yang
              terdaftar di proker ini sudah dicabut otomatis dan akun panitia
              sementara sudah tidak terdaftar lagi.
            </p>
          </div>
        )}
      </div>

      {/* 4 Tab Divisi Proker: Logistik, Acara, Sponsor, PDD */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {PROKER_DIVISIONS.map((div) => {
          const Icon = div.icon
          const active = activeDivisi === div.id
          const pCount = proker.panitia.filter((p) => p.divisi === div.id).length
          const jCount = proker.jobdesks.filter((j) => j.divisi === div.id).length
          return (
            <button
              key={div.id}
              type="button"
              onClick={() => setActiveDivisi(div.id)}
              className={`rounded-2xl p-3.5 text-left border transition-all ${
                active
                  ? 'bg-gradient-to-br from-navy-600/45 to-maroon-800/35 border-maroon-300/50 text-white shadow-elevated'
                  : 'bg-white/[0.03] border-white/10 text-white/70 hover:bg-white/[0.07] hover:text-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon
                  size={18}
                  className={active ? 'text-maroon-300' : 'text-navy-300'}
                />
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-white/80">
                  {pCount} org
                </span>
              </div>
              <p className="font-head font-bold text-sm sm:text-base mt-2">
                {div.label}
              </p>
              <p className="text-[11px] text-white/50 mt-0.5">
                {jCount} job desk
              </p>
            </button>
          )
        })}
      </div>

      {/* PANEL 1: ANGGOTA DIVISI */}
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-head font-bold text-lg text-white flex items-center gap-2">
              <Users size={18} className="text-navy-400" />
              Anggota Divisi {activeDivisi}
            </h2>
            <p className="text-xs text-white/55 mt-0.5">
              Bisa dari pengurus kabinet lintas divisi maupun panitia baru
              (otomatis nonaktif/dihapus saat proker Selesai).
            </p>
          </div>
          {canManagePanitia && (
            <button
              type="button"
              className="btn-crimson !min-h-[38px] text-xs"
              onClick={() => {
                setMemberErr('')
                setMemberForm({ nim: '', nama: '', jabatan: 'Staf' })
                setAddMemberOpen(true)
              }}
            >
              <UserPlus size={15} />
              Tambah Anggota {activeDivisi}
            </button>
          )}
        </div>

        {!divisiPanitia.length ? (
          <div className="rounded-xl border border-dashed border-white/15 py-8 text-center text-sm text-white/50">
            Belum ada anggota terdaftar di Divisi {activeDivisi}.
          </div>
        ) : (
          <ul className="divide-y divide-white/10">
            {divisiPanitia.map((p) => (
              <li
                key={p.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-[200px]">
                  <p className="font-semibold text-white">
                    {p.nama}{' '}
                    <span className="num text-xs font-normal text-white/55">
                      ({p.nim})
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    <Badge
                      className={
                        p.jabatan === 'Koordinator'
                          ? 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/35'
                          : 'bg-white/[0.06] text-navy-200 border border-white/15'
                      }
                    >
                      {p.jabatan} {p.divisi}
                    </Badge>
                    <Badge
                      className={
                        p.isTempAccount
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-400/35'
                          : 'bg-navy-600/25 text-navy-200 border border-navy-400/35'
                      }
                    >
                      {p.isTempAccount
                        ? 'Akun Panitia Sementara'
                        : 'Pengurus Kabinet'}
                    </Badge>
                  </div>
                </div>

                {canManagePanitia && (
                  <button
                    type="button"
                    onClick={() => handleRemovePanitia(p.id, p.nama)}
                    aria-label={`Hapus ${p.nama}`}
                    className="btn-ghost !min-h-[34px] !px-2.5 text-xs !text-maroon-300 hover:!bg-maroon-500/20"
                  >
                    <Trash2 size={14} />
                    Keluarkan
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* PANEL 2: JOB DESK DIVISI */}
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-head font-bold text-lg text-white flex items-center gap-2">
              <ClipboardCheck size={18} className="text-maroon-300" />
              Job Desk Divisi {activeDivisi}
            </h2>
            <p className="text-xs text-white/55 mt-0.5">
              Progres selesai: <b className="text-white">{doneJobCount}</b> /{' '}
              {divisiJobdesks.length} ({progressPct}%)
            </p>
          </div>
          {canEditJobdesk && (
            <button
              type="button"
              className="btn !min-h-[38px] text-xs"
              onClick={() => {
                setJobErr('')
                setAddJobOpen(true)
              }}
            >
              <Plus size={15} />
              Tambah Job Desk
            </button>
          )}
        </div>

        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-navy-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {!divisiJobdesks.length ? (
          <div className="rounded-xl border border-dashed border-white/15 py-8 text-center text-sm text-white/50">
            Belum ada job desk untuk Divisi {activeDivisi}.
          </div>
        ) : (
          <div className="space-y-2">
            {divisiJobdesks.map((item) => {
              const isDone = item.status === 'Selesai'
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center gap-3 ${
                    isDone
                      ? 'border-emerald-400/20 bg-emerald-500/[0.04]'
                      : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      disabled={!canEditJobdesk}
                      onClick={() =>
                        handleToggleJobStatus(
                          item.id,
                          isDone ? 'Belum Dikerjakan' : 'Selesai',
                        )
                      }
                      aria-label="Tandai selesai"
                      className={`mt-0.5 w-7 h-7 rounded-lg border-2 grid place-items-center shrink-0 transition-colors ${
                        isDone
                          ? 'bg-emerald-500/80 border-emerald-400 text-white'
                          : 'border-white/25 text-transparent hover:border-navy-400'
                      }`}
                    >
                      <CheckCircle2 size={14} />
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`font-semibold text-sm ${
                          isDone ? 'line-through text-white/50' : 'text-white'
                        }`}
                      >
                        {item.judul}
                      </p>
                      {item.deskripsi && (
                        <p className="text-xs text-white/60 mt-0.5 whitespace-pre-line">
                          {item.deskripsi}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-3 mt-1.5 text-[11px] text-white/50">
                        {item.pj && <span>PJ: {item.pj}</span>}
                        {item.tenggat && (
                          <span className="num">Target: {item.tenggat}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pl-10 sm:pl-0">
                    {canEditJobdesk ? (
                      <select
                        aria-label="Status job desk"
                        className="input !py-1.5 !min-h-[34px] text-xs w-40"
                        value={item.status}
                        onChange={(e) =>
                          handleToggleJobStatus(
                            item.id,
                            e.target.value as JobdeskStatus,
                          )
                        }
                      >
                        {JOBDESK_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Badge className="bg-white/[0.06] text-white/75 border border-white/15">
                        {item.status}
                      </Badge>
                    )}

                    {canEditJobdesk && (
                      <button
                        type="button"
                        onClick={() => handleDeleteJobdesk(item.id)}
                        aria-label="Hapus job desk"
                        className="p-2 rounded-lg text-white/45 hover:text-maroon-300"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* PANEL 3: MOM / NOTULENSI RAPAT PROKER */}
      <MomPanel unitId={proker.unitId} allowCreate={canEditJobdesk} />

      {/* Modal Tambah Anggota Divisi Proker */}
      {addMemberOpen && (
        <Modal
          title={`Tambah Anggota Divisi ${activeDivisi}`}
          onClose={() => setAddMemberOpen(false)}
        >
          {store.members.length > 0 && (
            <Field label="Pilih dari Pengurus Kabinet (opsional)">
              <select
                className="input"
                defaultValue=""
                onChange={(e) => {
                  const found = store.members.find(
                    (m) => m.nim === e.target.value,
                  )
                  if (found) {
                    setMemberForm((prev) => ({
                      ...prev,
                      nim: found.nim,
                      nama: found.nama,
                    }))
                  }
                }}
              >
                <option value="">— Atau ketik NIM &amp; Nama baru di bawah —</option>
                {store.members
                  .filter((m) => m.aktif)
                  .map((m) => (
                    <option key={m.nim} value={m.nim}>
                      {m.nama} ({m.nim})
                    </option>
                  ))}
              </select>
            </Field>
          )}

          <Field label="NIM">
            <input
              className="input num"
              inputMode="numeric"
              maxLength={15}
              placeholder="Contoh: 104022500268"
              value={memberForm.nim}
              onChange={(e) =>
                setMemberForm({
                  ...memberForm,
                  nim: e.target.value.replace(/\D/g, '').slice(0, 15),
                })
              }
            />
          </Field>

          <Field label="Nama Lengkap">
            <input
              className="input"
              placeholder="Nama lengkap panitia"
              value={memberForm.nama}
              onChange={(e) =>
                setMemberForm({ ...memberForm, nama: e.target.value })
              }
            />
          </Field>

          <Field label="Jabatan di Divisi">
            <select
              className="input"
              value={memberForm.jabatan}
              onChange={(e) =>
                setMemberForm({
                  ...memberForm,
                  jabatan: e.target.value as 'Koordinator' | 'Staf',
                })
              }
            >
              <option value="Staf">Staf</option>
              <option value="Koordinator">Koordinator Divisi</option>
            </select>
          </Field>

          <p className="text-xs text-white/55 bg-white/[0.04] border border-white/10 rounded-xl p-3 mb-3">
            Jika NIM belum punya akun, sistem otomatis membuatkan akun panitia
            sementara (password awal <b className="num text-white">12345678</b>)
            yang akan <b>otomatis dihapus saat status proker Selesai</b>.
          </p>

          {memberErr && (
            <p className="text-xs font-semibold text-maroon-300 mb-3">
              {memberErr}
            </p>
          )}

          <button
            disabled={savingMember}
            className="btn-crimson w-full"
            onClick={handleAddPanitia}
          >
            {savingMember ? 'Menyimpan...' : `Simpan ke Divisi ${activeDivisi}`}
          </button>
        </Modal>
      )}

      {/* Popup Password Akun Panitia Sementara */}
      {tempPwInfo && (
        <Modal
          title="Akun Panitia Sementara Dibuat"
          onClose={() => setTempPwInfo(null)}
        >
          <p className="text-sm text-white/75 mb-3">
            Akun sementara untuk <b className="text-white">{tempPwInfo.nama}</b>{' '}
            (<span className="num text-navy-200">{tempPwInfo.nim}</span> · Divisi{' '}
            <b>{tempPwInfo.divisi}</b>) telah dibuat. Akun ini otomatis terhapus
            ketika proker berstatus <b>Selesai</b>.
          </p>
          <p className="num text-xl font-bold text-center tracking-wider bg-white/[0.06] border border-white/15 rounded-xl p-3.5 text-white">
            {tempPwInfo.password}
          </p>
          <button
            className="btn w-full mt-3"
            onClick={() => {
              const text = `NIM: ${tempPwInfo.nim}\nPassword Sementara: ${tempPwInfo.password}\nDivisi: ${tempPwInfo.divisi} (${proker.nama})`
              navigator.clipboard?.writeText(text)
              notify('Info login panitia disalin', 'success')
            }}
          >
            <Copy size={16} />
            Salin Info Login
          </button>
        </Modal>
      )}

      {/* Modal Tambah Job Desk */}
      {addJobOpen && (
        <Modal
          title={`Tambah Job Desk ${activeDivisi}`}
          onClose={() => setAddJobOpen(false)}
        >
          <Field label="Judul Job Desk" err={jobErr}>
            <input
              className="input"
              placeholder="Contoh: Siapkan sound system, Hubungi sponsor..."
              value={jobForm.judul}
              onChange={(e) => setJobForm({ ...jobForm, judul: e.target.value })}
            />
          </Field>
          <Field label="Catatan / Detail (opsional)">
            <textarea
              rows={3}
              className="input py-2"
              value={jobForm.deskripsi}
              onChange={(e) =>
                setJobForm({ ...jobForm, deskripsi: e.target.value })
              }
            />
          </Field>
          <div className="grid sm:grid-cols-2 gap-2.5">
            <Field label="PJ">
              <input
                className="input"
                placeholder="Nama PJ"
                value={jobForm.pj}
                onChange={(e) => setJobForm({ ...jobForm, pj: e.target.value })}
              />
            </Field>
            <Field label="Target Tanggal">
              <input
                type="date"
                className="input num"
                value={jobForm.tenggat}
                onChange={(e) =>
                  setJobForm({ ...jobForm, tenggat: e.target.value })
                }
              />
            </Field>
          </div>
          <button
            disabled={savingJob}
            className="btn-crimson w-full mt-2"
            onClick={handleAddJobdesk}
          >
            {savingJob ? 'Menyimpan...' : 'Simpan Job Desk'}
          </button>
        </Modal>
      )}
    </div>
  )
}
