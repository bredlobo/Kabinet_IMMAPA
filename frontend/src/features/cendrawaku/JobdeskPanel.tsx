import { useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  Trash2,
  User,
} from 'lucide-react'
import { Badge, Field, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import type { JobdeskStatus } from '../../types'

const STATUS_OPTIONS: JobdeskStatus[] = [
  'Belum Dikerjakan',
  'Sedang Dikerjakan',
  'Selesai',
]

const STATUS_STYLE: Record<JobdeskStatus, string> = {
  'Belum Dikerjakan': 'bg-white/[0.06] text-navy-200 border border-white/15',
  'Sedang Dikerjakan':
    'bg-amber-500/15 text-amber-300 border border-amber-400/35',
  Selesai: 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35',
}

interface JobdeskPanelProps {
  unitId: string
}

export function JobdeskPanel({ unitId }: JobdeskPanelProps) {
  const store = useStore()
  const { user, canEditUnit } = useAuth()
  const { notify } = useToast()

  const editable = canEditUnit(unitId)
  const items = store.jobdesks.filter((item) => item.unitId === unitId)

  const [filter, setFilter] = useState<'Semua' | 'Akan Dikerjakan' | 'Selesai'>(
    'Semua',
  )
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    judul: '',
    deskripsi: '',
    pj: '',
    tenggat: '',
    status: 'Belum Dikerjakan' as JobdeskStatus,
  })
  const [formError, setFormError] = useState('')

  const totalCount = items.length
  const doneCount = items.filter((i) => i.status === 'Selesai').length
  const pendingCount = totalCount - doneCount
  const progressPct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0

  const filtered = items.filter((item) => {
    if (filter === 'Selesai') return item.status === 'Selesai'
    if (filter === 'Akan Dikerjakan') return item.status !== 'Selesai'
    return true
  })

  const handleCreate = async () => {
    if (!form.judul.trim()) {
      setFormError('Judul job desk wajib diisi')
      return
    }
    try {
      await store.addJobdesk(
        {
          unitId,
          judul: form.judul.trim(),
          deskripsi: form.deskripsi.trim(),
          pj: form.pj.trim(),
          tenggat: form.tenggat,
          status: form.status,
        },
        user!.nama,
      )
      notify(`Job desk "${form.judul.trim()}" ditambahkan`, 'success')
      setForm({
        judul: '',
        deskripsi: '',
        pj: '',
        tenggat: '',
        status: 'Belum Dikerjakan',
      })
      setFormError('')
      setModalOpen(false)
    } catch {
      // Error sudah ditampilkan oleh StoreContext
    }
  }

  return (
    <div className="card space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-head font-bold text-lg text-white flex items-center gap-2">
            <ClipboardCheck size={19} className="text-maroon-300" />
            Job Desk Divisi
          </h2>
          <p className="text-xs text-white/55 mt-0.5">
            Daftar pekerjaan yang harus dikerjakan ke depannya dan yang sudah
            diselesaikan.
          </p>
        </div>

        {editable && (
          <button
            className="btn-crimson !min-h-[40px]"
            onClick={() => {
              setFormError('')
              setModalOpen(true)
            }}
          >
            <Plus size={16} />
            Tambah Job Desk
          </button>
        )}
      </div>

      {/* Ringkasan Progres */}
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
          <p className="text-[11px] font-mono uppercase tracking-wider text-white/50">
            Harus Dikerjakan
          </p>
          <p className="text-2xl font-extrabold num text-amber-300 mt-1">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
          <p className="text-[11px] font-mono uppercase tracking-wider text-white/50">
            Sudah Dikerjakan
          </p>
          <p className="text-2xl font-extrabold num text-emerald-300 mt-1">
            {doneCount}
          </p>
        </div>
        <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-white/50">
            <span>Progres</span>
            <span className="text-white font-bold">{progressPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden mt-2.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-navy-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'Semua', label: `Semua (${totalCount})` },
            { key: 'Akan Dikerjakan', label: `Akan / Sedang Dikerjakan (${pendingCount})` },
            { key: 'Selesai', label: `Sudah Dikerjakan (${doneCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors border ${
              filter === tab.key
                ? 'bg-navy-600/40 border-navy-400/50 text-white'
                : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Daftar Job Desk */}
      {!filtered.length ? (
        <div className="rounded-xl border border-dashed border-white/15 py-10 text-center text-sm text-white/50">
          {items.length
            ? 'Tidak ada job desk pada filter ini.'
            : 'Belum ada job desk. Klik "Tambah Job Desk" untuk mulai mencatat tugas divisi.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const isDone = item.status === 'Selesai'
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors ${
                  isDone
                    ? 'border-emerald-400/20 bg-emerald-500/[0.04]'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    disabled={!editable}
                    onClick={() =>
                      store.setJobdeskStatus(
                        item.id,
                        isDone ? 'Belum Dikerjakan' : 'Selesai',
                        user!.nama,
                      )
                    }
                    aria-label={
                      isDone ? 'Tandai belum selesai' : 'Tandai selesai'
                    }
                    className={`mt-0.5 w-7 h-7 rounded-lg border-2 grid place-items-center shrink-0 transition-colors ${
                      isDone
                        ? 'bg-emerald-500/80 border-emerald-400 text-white'
                        : 'border-white/25 text-transparent hover:border-navy-400'
                    }`}
                  >
                    <CheckCircle2 size={15} />
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`font-semibold text-sm sm:text-base ${
                        isDone ? 'line-through text-white/50' : 'text-white'
                      }`}
                    >
                      {item.judul}
                    </p>
                    {item.deskripsi && (
                      <p className="text-xs sm:text-sm text-white/60 mt-1 whitespace-pre-line">
                        {item.deskripsi}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-white/55">
                      {item.pj && (
                        <span className="inline-flex items-center gap-1">
                          <User size={12} className="text-navy-300" />
                          PJ: <b className="text-white/80">{item.pj}</b>
                        </span>
                      )}
                      {item.tenggat && (
                        <span className="inline-flex items-center gap-1 num">
                          <CalendarDays size={12} className="text-maroon-300" />
                          Target: {item.tenggat}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} className="text-white/40" />
                        Dicatat oleh {item.by}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-10 sm:pl-0">
                  {editable ? (
                    <select
                      aria-label="Status job desk"
                      className="input !py-1.5 !min-h-[36px] text-xs w-44"
                      value={item.status}
                      onChange={(e) =>
                        store.setJobdeskStatus(
                          item.id,
                          e.target.value as JobdeskStatus,
                          user!.nama,
                        )
                      }
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Badge className={STATUS_STYLE[item.status]}>
                      {item.status}
                    </Badge>
                  )}

                  {editable && (
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteJobdesk(item.id, user!.nama)
                        notify('Job desk dihapus', 'info')
                      }}
                      aria-label="Hapus job desk"
                      className="p-2 rounded-lg text-white/45 hover:text-maroon-300 hover:bg-white/[0.06]"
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

      {/* Modal Tambah Job Desk */}
      {modalOpen && (
        <Modal title="Tambah Job Desk" onClose={() => setModalOpen(false)}>
          <Field label="Judul Pekerjaan / Job Desk" err={formError}>
            <input
              className="input"
              placeholder="Contoh: Survey venue & sound system, Buat rundown acara..."
              value={form.judul}
              onChange={(e) => setForm({ ...form, judul: e.target.value })}
            />
          </Field>

          <Field label="Detail / Catatan (Opsional)">
            <textarea
              rows={3}
              className="input py-2.5"
              placeholder="Rincian kebutuhan, koordinasi, atau catatan tambahan..."
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
            />
          </Field>

          <div className="grid sm:grid-cols-2 gap-2.5">
            <Field label="Penanggung Jawab (PJ)">
              <input
                className="input"
                placeholder="Nama panitia / PJ"
                value={form.pj}
                onChange={(e) => setForm({ ...form, pj: e.target.value })}
              />
            </Field>
            <Field label="Target Tanggal">
              <input
                type="date"
                className="input num"
                value={form.tenggat}
                onChange={(e) => setForm({ ...form, tenggat: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Status Awal">
            <select
              className="input"
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as JobdeskStatus })
              }
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </Field>

          <button className="btn-crimson w-full mt-2" onClick={handleCreate}>
            Simpan Job Desk
          </button>
        </Modal>
      )}
    </div>
  )
}
