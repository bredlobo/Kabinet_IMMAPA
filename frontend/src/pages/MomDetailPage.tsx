import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  FileText,
  ListChecks,
  MapPin,
  Pencil,
  Plus,
  Save,
  Trash2,
  UserCheck,
  UserMinus,
  UserX,
  Users,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { units } from '../data/mock'
import type { Task } from '../types'

type AttendanceBucket = 'hadir' | 'izin' | 'tanpaKeterangan'

export function MomDetailPage() {
  const { momId } = useParams()
  const navigate = useNavigate()
  const store = useStore()
  const { user, can, readOnly } = useAuth()
  const { notify } = useToast()

  const mom = store.mom.find((item) => item.id === momId)
  const isReadOnly = readOnly || (mom ? !can('mom.add', mom.unitId) : true)

  const canEditNomor = Boolean(
    !isReadOnly &&
      user?.memberships.some((m) =>
        ['KETUA_WAKIL', 'WAKIL_KETUA', 'SEKJEN', 'SEKRETARIS_INTI'].includes(
          m.role,
        ),
      ),
  )

  const [nomor, setNomor] = useState(mom?.nomor || '')
  const [editingNomor, setEditingNomor] = useState(false)
  const [tempat, setTempat] = useState(mom?.tempat || '')
  const [hadir, setHadir] = useState<string[]>(mom?.hadir || [])
  const [izin, setIzin] = useState<string[]>(mom?.izin || [])
  const [tanpaKeterangan, setTanpaKeterangan] = useState<string[]>(
    mom?.tanpaKeterangan || [],
  )
  const [agendaItems, setAgendaItems] = useState<string[]>(
    mom?.agendaItems?.length
      ? mom.agendaItems
      : mom?.agenda
        ? [mom.agenda]
        : [''],
  )
  const [bahas, setBahas] = useState(mom?.bahas || '')
  const [tasks, setTasks] = useState<Task[]>(mom?.tasks || [])

  const [newPerson, setNewPerson] = useState('')
  const [targetBucket, setTargetBucket] = useState<AttendanceBucket>('hadir')
  const agendaInputRefs = useRef<(HTMLInputElement | null)[]>([])

  const focusAgendaInput = (index: number, moveCursorToEnd = true) => {
    requestAnimationFrame(() => {
      const el = agendaInputRefs.current[index]
      if (!el) return
      el.focus()
      if (moveCursorToEnd) {
        const len = el.value.length
        el.setSelectionRange(len, len)
      }
    })
  }

  // Sinkronkan state form jika data MOM selesai dimuat dari backend setelah refresh
  useEffect(() => {
    if (!mom) return
    setNomor(mom.nomor || '')
    setTempat(mom.tempat || '')
    setHadir(mom.hadir || [])
    setIzin(mom.izin || [])
    setTanpaKeterangan(mom.tanpaKeterangan || [])
    setAgendaItems(
      mom.agendaItems?.length
        ? mom.agendaItems
        : mom.agenda
          ? [mom.agenda]
          : [''],
    )
    setBahas(mom.bahas || '')
    setTasks(mom.tasks || [])
  }, [mom?.id])

  if (!mom) {
    return (
      <div className="card text-center py-12 space-y-3">
        <p className="font-head font-bold text-lg text-white">
          Notulensi MOM tidak ditemukan.
        </p>
        <button className="btn-ghost" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
          Kembali
        </button>
      </div>
    )
  }

  const unitName =
    units.find((u) => u.id === mom.unitId)?.nama ?? mom.unitId

  const allMemberNames = [
    ...new Set([
      ...store.members.filter((m) => m.aktif).map((m) => m.nama),
      user!.nama,
    ]),
  ]

  const assignToBucket = (name: string, bucket: AttendanceBucket) => {
    const clean = name.trim()
    if (!clean) return
    setHadir((prev) => prev.filter((x) => x !== clean))
    setIzin((prev) => prev.filter((x) => x !== clean))
    setTanpaKeterangan((prev) => prev.filter((x) => x !== clean))

    if (bucket === 'hadir') setHadir((prev) => [...prev, clean])
    if (bucket === 'izin') setIzin((prev) => [...prev, clean])
    if (bucket === 'tanpaKeterangan')
      setTanpaKeterangan((prev) => [...prev, clean])
  }

  const removeFromBucket = (name: string, bucket: AttendanceBucket) => {
    if (bucket === 'hadir') setHadir((prev) => prev.filter((x) => x !== name))
    if (bucket === 'izin') setIzin((prev) => prev.filter((x) => x !== name))
    if (bucket === 'tanpaKeterangan')
      setTanpaKeterangan((prev) => prev.filter((x) => x !== name))
  }

  const handleAddPerson = () => {
    if (!newPerson.trim()) return
    assignToBucket(newPerson, targetBucket)
    setNewPerson('')
  }

  const handleSave = async () => {
    const cleanedAgenda = agendaItems.map((a) => a.trim()).filter(Boolean)
    const sanitizedTasks = tasks.map((t) => ({
      nama: t.nama,
      pj: t.pj,
      tenggat: t.tenggat,
      selesai: Boolean(t.selesai),
    }))
    try {
      await store.updateMom(
        mom.id,
        {
          nomor: canEditNomor && nomor.trim() ? nomor.trim() : mom.nomor,
          tempat: tempat.trim(),
          hadir,
          izin,
          tanpaKeterangan,
          agenda: cleanedAgenda[0] || `Rapat ${mom.jenis}`,
          agendaItems: cleanedAgenda.length ? cleanedAgenda : [''],
          bahas,
          tasks: sanitizedTasks,
        },
        user!.nama,
      )
      setEditingNomor(false)
      notify('Notulensi MOM berhasil disimpan', 'success')
    } catch {
      // Error sudah ditampilkan oleh StoreContext
    }
  }

  const handleCopyNomor = () => {
    navigator.clipboard?.writeText(nomor)
    notify(`Nomor ${nomor} disalin`, 'info')
  }

  const updateTask = (index: number, patch: Partial<Task>) => {
    setTasks((prev) =>
      prev.map((task, idx) => (idx === index ? { ...task, ...patch } : task)),
    )
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Top Document Header Bar */}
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
              {unitName}
            </span>
            <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-maroon-500/20 border border-maroon-300/35 text-maroon-300">
              Rapat {mom.jenis}
            </span>
            {!isReadOnly && (
              <>
                <button onClick={handleSave} className="btn-crimson !min-h-[38px]">
                  <Save size={15} />
                  Simpan Notulensi
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (
                      !window.confirm(
                        `Hapus permanen MOM ${mom.nomor}? Semua tugas di dalamnya juga akan terhapus.`,
                      )
                    )
                      return
                    try {
                      await store.deleteMom(mom.id, user!.nama)
                      notify('MOM berhasil dihapus', 'success')
                      navigate(-1)
                    } catch {
                      // Error sudah ditampilkan oleh StoreContext
                    }
                  }}
                  className="btn-ghost !min-h-[38px] !px-3 text-xs !text-maroon-300"
                >
                  <Trash2 size={14} />
                  Hapus MOM
                </button>
              </>
            )}
          </div>
        </div>

        {/* Nomor Surat + Metadata */}
        <div className="pt-2 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-widest text-white/45">
              Minutes of Meeting (Notulensi Rapat)
            </p>

            {editingNomor && canEditNomor ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  className="input num max-w-sm font-bold text-white"
                  value={nomor}
                  onChange={(e) => setNomor(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setEditingNomor(false)}
                  className="btn !min-h-[40px] !px-3 text-xs"
                >
                  <Check size={14} />
                  Selesai
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-xl sm:text-2xl font-extrabold text-white break-all">
                  {nomor}
                </h1>
                <button
                  type="button"
                  onClick={handleCopyNomor}
                  aria-label="Salin nomor surat"
                  className="p-2 rounded-lg bg-white/[0.06] hover:bg-white/15 text-white/75 hover:text-white transition-colors"
                >
                  <Copy size={14} />
                </button>
                {canEditNomor && (
                  <button
                    type="button"
                    onClick={() => setEditingNomor(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-maroon-500/20 border border-maroon-300/35 text-xs font-semibold text-maroon-300 hover:bg-maroon-500 hover:text-white transition-colors"
                  >
                    <Pencil size={12} />
                    Ubah No. Surat
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3 text-xs sm:text-sm text-white/70">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 num">
              <CalendarDays size={14} className="text-navy-400" />
              {mom.tgl}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10">
              <Users size={14} className="text-maroon-300" />
              Pembuat: <b className="text-white">{mom.by}</b>
            </span>
            <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/[0.04] border border-white/10">
              <MapPin size={14} className="text-navy-400 shrink-0" />
              <input
                disabled={isReadOnly}
                value={tempat}
                onChange={(e) => setTempat(e.target.value)}
                placeholder="Tempat rapat..."
                className="bg-transparent text-white placeholder:text-white/40 focus:outline-none w-36 text-xs sm:text-sm"
              />
            </label>
          </div>
        </div>
      </div>

      {/* SECTION 1: DAFTAR HADIR (Hadir / Izin / Tanpa Keterangan) */}
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-head font-bold text-lg text-white flex items-center gap-2">
              <Users size={18} className="text-navy-400" />
              Daftar Hadir
            </h2>
            <p className="text-xs text-white/50">
              Kelompokkan kehadiran peserta ke Hadir, Izin, atau Tanpa Keterangan
            </p>
          </div>
          <div className="flex gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
              Hadir: {hadir.length}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-navy-600/25 text-navy-200 border border-navy-400/35">
              Izin: {izin.length}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-maroon-500/20 text-maroon-300 border border-maroon-300/35">
              Alfa: {tanpaKeterangan.length}
            </span>
          </div>
        </div>

        {/* Quick Add Attendance Bar */}
        {!isReadOnly && (
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              list="mom-member-suggestions"
              className="input flex-1"
              placeholder="Ketik atau pilih nama anggota..."
              value={newPerson}
              onChange={(e) => setNewPerson(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddPerson()
                }
              }}
            />
            <datalist id="mom-member-suggestions">
              {allMemberNames.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>

            <select
              aria-label="Status kehadiran"
              className="input sm:w-48"
              value={targetBucket}
              onChange={(e) =>
                setTargetBucket(e.target.value as AttendanceBucket)
              }
            >
              <option value="hadir">Hadir</option>
              <option value="izin">Izin</option>
              <option value="tanpaKeterangan">Tanpa Keterangan</option>
            </select>

            <button
              type="button"
              onClick={handleAddPerson}
              className="btn shrink-0"
            >
              <Plus size={16} />
              Tambah
            </button>
          </div>
        )}

        {/* 3 Attendance Columns */}
        <div className="grid md:grid-cols-3 gap-3.5">
          {/* Hadir */}
          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.04] p-4 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <UserCheck size={14} />
              Hadir ({hadir.length})
            </p>
            {!hadir.length ? (
              <p className="text-xs text-white/40 italic">Belum ada data</p>
            ) : (
              <ol className="space-y-1.5 text-sm">
                {hadir.map((name, i) => (
                  <li
                    key={name}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.04]"
                  >
                    <span className="truncate">
                      <span className="num text-white/45 mr-1.5">{i + 1}.</span>
                      {name}
                    </span>
                    {!isReadOnly && (
                      <button
                        onClick={() => removeFromBucket(name, 'hadir')}
                        aria-label={`Hapus ${name}`}
                        className="text-white/40 hover:text-maroon-300"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Izin */}
          <div className="rounded-2xl border border-navy-400/25 bg-navy-600/[0.06] p-4 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-navy-200 flex items-center gap-1.5">
              <UserMinus size={14} />
              Izin ({izin.length})
            </p>
            {!izin.length ? (
              <p className="text-xs text-white/40 italic">Belum ada data</p>
            ) : (
              <ol className="space-y-1.5 text-sm">
                {izin.map((name, i) => (
                  <li
                    key={name}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.04]"
                  >
                    <span className="truncate">
                      <span className="num text-white/45 mr-1.5">{i + 1}.</span>
                      {name}
                    </span>
                    {!isReadOnly && (
                      <button
                        onClick={() => removeFromBucket(name, 'izin')}
                        aria-label={`Hapus ${name}`}
                        className="text-white/40 hover:text-maroon-300"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Tanpa Keterangan */}
          <div className="rounded-2xl border border-maroon-300/25 bg-maroon-500/[0.06] p-4 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-maroon-300 flex items-center gap-1.5">
              <UserX size={14} />
              Tanpa Keterangan ({tanpaKeterangan.length})
            </p>
            {!tanpaKeterangan.length ? (
              <p className="text-xs text-white/40 italic">-</p>
            ) : (
              <ol className="space-y-1.5 text-sm">
                {tanpaKeterangan.map((name, i) => (
                  <li
                    key={name}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.04]"
                  >
                    <span className="truncate">
                      <span className="num text-white/45 mr-1.5">{i + 1}.</span>
                      {name}
                    </span>
                    {!isReadOnly && (
                      <button
                        onClick={() =>
                          removeFromBucket(name, 'tanpaKeterangan')
                        }
                        aria-label={`Hapus ${name}`}
                        className="text-white/40 hover:text-maroon-300"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2: AGENDA */}
      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-head font-bold text-lg text-white flex items-center gap-2">
              <ClipboardList size={18} className="text-navy-400" />
              Agenda
            </h2>
            {!isReadOnly && (
              <p className="text-xs text-white/50">
                Ketik poin agenda lalu tekan <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white/80 font-mono text-[11px]">Enter</kbd> untuk otomatis membuat poin berikutnya di bawahnya
              </p>
            )}
          </div>
          {!isReadOnly && (
            <button
              type="button"
              onClick={() => {
                const nextIdx = agendaItems.length
                setAgendaItems((prev) => [...prev, ''])
                focusAgendaInput(nextIdx)
              }}
              className="btn-ghost !min-h-[36px] !px-3 text-xs"
            >
              <Plus size={14} />
              Tambah Poin Agenda
            </button>
          )}
        </div>

        <div className="space-y-2">
          {agendaItems.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-navy-600/30 border border-navy-400/35 text-xs font-mono font-bold text-navy-200 grid place-items-center shrink-0">
                {idx + 1}.
              </span>
              <input
                ref={(el) => {
                  agendaInputRefs.current[idx] = el
                }}
                disabled={isReadOnly}
                className="input flex-1"
                placeholder={`Poin agenda ke-${idx + 1}...`}
                value={item}
                onChange={(e) =>
                  setAgendaItems((prev) =>
                    prev.map((val, i) => (i === idx ? e.target.value : val)),
                  )
                }
                onKeyDown={(e) => {
                  if (isReadOnly) return
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    const cursor = e.currentTarget.selectionStart ?? item.length
                    const before = item.slice(0, cursor)
                    const after = item.slice(cursor)
                    setAgendaItems((prev) => [
                      ...prev.slice(0, idx),
                      before,
                      after,
                      ...prev.slice(idx + 1),
                    ])
                    focusAgendaInput(idx + 1, false)
                  } else if (
                    e.key === 'Backspace' &&
                    item === '' &&
                    agendaItems.length > 1
                  ) {
                    e.preventDefault()
                    setAgendaItems((prev) => prev.filter((_, i) => i !== idx))
                    focusAgendaInput(Math.max(0, idx - 1))
                  } else if (e.key === 'ArrowUp' && idx > 0) {
                    e.preventDefault()
                    focusAgendaInput(idx - 1)
                  } else if (
                    e.key === 'ArrowDown' &&
                    idx < agendaItems.length - 1
                  ) {
                    e.preventDefault()
                    focusAgendaInput(idx + 1)
                  }
                }}
                onPaste={(e) => {
                  if (isReadOnly) return
                  const text = e.clipboardData.getData('text')
                  if (!text.includes('\n')) return
                  e.preventDefault()
                  const lines = text
                    .split(/\r?\n/)
                    .map((line) => line.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim())
                    .filter(Boolean)
                  if (!lines.length) return
                  setAgendaItems((prev) => [
                    ...prev.slice(0, idx),
                    ...lines,
                    ...prev.slice(idx + 1),
                  ])
                  focusAgendaInput(idx + lines.length - 1)
                }}
              />
              {!isReadOnly && agendaItems.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setAgendaItems((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label="Hapus poin agenda"
                  className="p-2.5 rounded-xl text-white/45 hover:text-maroon-300 hover:bg-white/[0.05]"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: PEMBAHASAN */}
      <section className="card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-head font-bold text-lg text-white flex items-center gap-2">
            <FileText size={18} className="text-navy-400" />
            Pembahasan
          </h2>
          <span className="text-xs font-mono text-white/45">
            {bahas.trim() ? `${bahas.trim().split(/\s+/).length} kata` : 'Kosong'}
          </span>
        </div>

        <textarea
          disabled={isReadOnly}
          rows={8}
          className="input leading-relaxed py-3 resize-y min-h-[180px]"
          placeholder="Tulis poin-poin diskusi, keputusan, dan catatan penting rapat di sini..."
          value={bahas}
          onChange={(e) => setBahas(e.target.value)}
        />
      </section>

      {/* SECTION 4: TINDAK LANJUT */}
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-head font-bold text-lg text-white flex items-center gap-2">
              <ListChecks size={18} className="text-maroon-300" />
              Tindak Lanjut
            </h2>
            <p className="text-xs text-white/50">
              Tugas yang ditambahkan di sini otomatis muncul di Beranda (Tugas
              Saya) dan Kalender
            </p>
          </div>
          {!isReadOnly && (
            <button
              type="button"
              onClick={() =>
                setTasks((prev) => [
                  ...prev,
                  { nama: '', pj: '', tenggat: '', selesai: false },
                ])
              }
              className="btn-ghost !min-h-[36px] !px-3 text-xs"
            >
              <Plus size={14} />
              Tambah Tindak Lanjut
            </button>
          )}
        </div>

        {!tasks.length ? (
          <p className="text-sm text-white/50 py-2">
            Belum ada poin tindak lanjut. Klik “Tambah Tindak Lanjut” untuk
            menambahkan tugas dan penanggung jawab.
          </p>
        ) : (
          <div className="space-y-2.5">
            {tasks.map((task, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-3 grid sm:grid-cols-[auto_1fr_180px_150px_auto] gap-2.5 items-center"
              >
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => updateTask(idx, { selesai: !task.selesai })}
                  aria-label="Tandai selesai"
                  className={`w-8 h-8 rounded-lg border-2 grid place-items-center transition-colors ${
                    task.selesai
                      ? 'bg-emerald-500/80 border-emerald-400 text-white'
                      : 'border-white/25 text-transparent hover:border-navy-400'
                  }`}
                >
                  <CheckCircle2 size={16} />
                </button>

                <input
                  disabled={isReadOnly}
                  className={`input ${task.selesai ? 'line-through text-white/45' : ''}`}
                  placeholder="Deskripsi tindak lanjut..."
                  value={task.nama}
                  onChange={(e) => updateTask(idx, { nama: e.target.value })}
                />

                <select
                  disabled={isReadOnly}
                  aria-label="Penanggung jawab"
                  className="input"
                  value={task.pj}
                  onChange={(e) => updateTask(idx, { pj: e.target.value })}
                >
                  <option value="">Pilih PJ…</option>
                  {allMemberNames.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>

                <input
                  disabled={isReadOnly}
                  type="date"
                  aria-label="Tenggat"
                  className="input num"
                  value={task.tenggat}
                  onChange={(e) => updateTask(idx, { tenggat: e.target.value })}
                />

                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() =>
                      setTasks((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Hapus tindak lanjut"
                    className="p-2 rounded-lg text-white/45 hover:text-maroon-300"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
