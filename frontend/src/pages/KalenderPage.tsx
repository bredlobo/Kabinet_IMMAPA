import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { HOLIDAYS_2027 } from '../data/holidays2027'
import { units } from '../data/mock'
import { RapatFormModal } from '../features/kalender/RapatFormModal'
import { MomFormModal, type MomInitialData } from '../features/mom/MomFormModal'
import { api } from '../services/api'
import type { Rapat } from '../types'
import { formatDateKey } from '../utils/format'

type CalendarEventType =
  | 'Proker'
  | 'Rapat'
  | 'Tenggat'
  | 'Libur Nasional'
  | 'Cuti Bersama'

interface CalendarEvent {
  date: string
  type: CalendarEventType
  label: string
  unitId: string
  rapat?: Rapat
}

const EVENT_BADGE_CLASS: Record<CalendarEventType, string> = {
  Proker: 'bg-navy-600/80 text-white border border-navy-400/40',
  Rapat: 'bg-white/10 text-navy-200 border border-white/20',
  Tenggat: 'bg-maroon-500/25 text-maroon-300 border border-maroon-300/40',
  'Libur Nasional': 'bg-rose-500/25 text-rose-200 border border-rose-400/45',
  'Cuti Bersama': 'bg-amber-500/20 text-amber-200 border border-amber-400/40',
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

export function KalenderPage() {
  const { can, period, user } = useAuth()
  const store = useStore()
  const { notify } = useToast()

  const initialYear = parseInt(period, 10)
  const [month, setMonth] = useState(
    () =>
      new Date(
        Number.isFinite(initialYear) ? initialYear : new Date().getFullYear(),
        new Date().getMonth(),
        1,
      ),
  )

  useEffect(() => {
    const parsed = parseInt(period, 10)
    if (Number.isFinite(parsed) && parsed !== month.getFullYear()) {
      setMonth(new Date(parsed, month.getMonth(), 1))
    }
  }, [period])

  const [view, setView] = useState<'Bulanan' | 'Mingguan'>('Bulanan')
  const [weekIndex, setWeekIndex] = useState(0)
  const [typeFilter, setTypeFilter] = useState('')
  const [unitFilter, setUnitFilter] = useState('')
  const [addRapatOpen, setAddRapatOpen] = useState(false)
  const [editingRapat, setEditingRapat] = useState<Rapat | null>(null)
  const [momInit, setMomInit] = useState<MomInitialData | null>(null)

  const { data: prokers = [] } = useQuery({
    queryKey: ['proker', period],
    queryFn: () => api.listProker(period),
    enabled: Boolean(period),
  })

  const events: CalendarEvent[] = []

  // Hari Libur Nasional & Cuti Bersama 2027 (SKB 3 Menteri)
  HOLIDAYS_2027.forEach((h) => {
    events.push({
      date: h.date,
      type: h.kind,
      label: h.label,
      unitId: '',
    })
  })

  prokers.forEach((proker) => {
    if (!proker.mulai) return
    const start = new Date(proker.mulai)
    const end = new Date(proker.selesai || proker.mulai)
    for (
      const cursor = new Date(start);
      cursor <= end;
      cursor.setDate(cursor.getDate() + 1)
    ) {
      events.push({
        date: cursor.toISOString().slice(0, 10),
        type: 'Proker',
        label: proker.nama,
        unitId: proker.unitId,
      })
    }
  })

  store.rapat.forEach((rapat) => {
    events.push({
      date: rapat.tgl,
      type: 'Rapat',
      label: rapat.judul,
      unitId: rapat.unitId,
      rapat,
    })
  })

  store.mom.forEach((mom) => {
    mom.tasks.forEach((task) => {
      if (task.tenggat) {
        events.push({
          date: task.tenggat,
          type: 'Tenggat',
          label: task.nama,
          unitId: mom.unitId,
        })
      }
    })
  })

  const filtered = events.filter(
    (ev) =>
      (!typeFilter || ev.type === typeFilter) &&
      (!unitFilter || ev.unitId === '' || ev.unitId === unitFilter),
  )

  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1)
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate()

  const days =
    view === 'Bulanan'
      ? Array.from(
          { length: daysInMonth },
          (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1),
        )
      : Array.from(
          { length: 7 },
          (_, i) =>
            new Date(
              month.getFullYear(),
              month.getMonth(),
              1 + weekIndex * 7 + i,
            ),
        )

  const today = new Date().toISOString().slice(0, 10)
  const monthPrefix = formatDateKey(firstDay).slice(0, 7)

  const monthlyAgenda = [
    ...new Map(
      filtered
        .filter((ev) => ev.date.startsWith(monthPrefix))
        .map((ev) => [`${ev.date}${ev.label}`, ev]),
    ).values(),
  ].sort((a, b) => a.date.localeCompare(b.date))

  const openMomFromRapat = (rapat?: Rapat) => {
    if (!rapat || !can('rapat.add')) return
    setMomInit({
      tgl: rapat.tgl,
      tempat: rapat.tempat,
      unitId: rapat.unitId,
      rapatId: rapat.id,
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-extrabold mr-auto">Kalender</h1>
        {can('rapat.add') && (
          <button className="btn" onClick={() => setAddRapatOpen(true)}>
            <Plus size={18} />
            Buat Jadwal Rapat
          </button>
        )}
      </div>

      <div className="card flex flex-wrap gap-2 items-center">
        <button
          aria-label="Bulan sebelumnya"
          className="btn btn-ghost"
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
          }
        >
          <ChevronLeft />
        </button>

        <b className="min-w-[140px] text-center">
          {month.toLocaleDateString('id-ID', {
            month: 'long',
            year: 'numeric',
          })}
        </b>

        <button
          aria-label="Bulan berikutnya"
          className="btn btn-ghost"
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
          }
        >
          <ChevronRight />
        </button>

        <select
          aria-label="Tampilan"
          className="input w-auto"
          value={view}
          onChange={(e) => setView(e.target.value as 'Bulanan' | 'Mingguan')}
        >
          <option>Bulanan</option>
          <option>Mingguan</option>
        </select>

        {view === 'Mingguan' && (
          <select
            aria-label="Pekan"
            className="input w-auto"
            value={weekIndex}
            onChange={(e) => setWeekIndex(Number(e.target.value))}
          >
            {[0, 1, 2, 3].map((idx) => (
              <option key={idx} value={idx}>
                Pekan {idx + 1}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Jenis agenda"
          className="input w-auto"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">Semua agenda</option>
          <option>Proker</option>
          <option>Rapat</option>
          <option>Tenggat</option>
          <option>Libur Nasional</option>
          <option>Cuti Bersama</option>
        </select>

        <select
          aria-label="Divisi"
          className="input w-auto"
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
        >
          <option value="">Semua unit</option>
          {units
            .filter((u) => u.id !== 'cendrawaku')
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.nama}
              </option>
            ))}
        </select>
      </div>

      <div className="card">
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-muted mb-1">
          {WEEKDAYS.map((day) => (
            <span
              key={day}
              className={day === 'Min' ? 'text-rose-400' : undefined}
            >
              {day}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {view === 'Bulanan' &&
            Array.from({ length: (firstDay.getDay() + 6) % 7 }).map((_, i) => (
              <span key={`empty-${i}`} />
            ))}

          {days.map((day) => {
            const dateKey = formatDateKey(day)
            const dayEvents = filtered.filter((ev) => ev.date === dateKey)
            const isSunday = day.getDay() === 0
            const isNationalHoliday = dayEvents.some(
              (ev) => ev.type === 'Libur Nasional',
            )
            const isCutiBersama = dayEvents.some(
              (ev) => ev.type === 'Cuti Bersama',
            )

            return (
              <div
                key={dateKey}
                className={`min-h-[56px] sm:min-h-[84px] rounded-xl p-1.5 border ${
                  isNationalHoliday
                    ? 'bg-rose-500/[0.08] border-rose-400/35'
                    : isCutiBersama
                      ? 'bg-amber-500/[0.06] border-amber-400/30'
                      : 'bg-white/[0.03] border-white/10'
                } ${
                  dateKey === today ? 'ring-2 ring-maroon-300 bg-white/[0.06]' : ''
                }`}
              >
                <span
                  className={`text-xs num font-semibold ${
                    isNationalHoliday || isSunday
                      ? 'text-rose-400'
                      : isCutiBersama
                        ? 'text-amber-300'
                        : ''
                  }`}
                >
                  {day.getDate()}
                </span>
                <div className="flex flex-wrap gap-0.5 sm:block">
                  {dayEvents.slice(0, 3).map((ev, i) => (
                    <button
                      key={i}
                      onClick={() => openMomFromRapat(ev.rapat)}
                      title={ev.label}
                      className={`hidden sm:block w-full text-left truncate text-[11px] rounded px-1 mb-0.5 ${EVENT_BADGE_CLASS[ev.type]}`}
                    >
                      {ev.label}
                    </button>
                  ))}
                  {dayEvents.map((ev, i) => (
                    <span
                      key={i}
                      className={`sm:hidden w-2 h-2 rounded-full ${
                        ev.type === 'Proker'
                          ? 'bg-navy-400'
                          : ev.type === 'Rapat'
                            ? 'bg-white/80'
                            : ev.type === 'Libur Nasional'
                              ? 'bg-rose-400'
                              : ev.type === 'Cuti Bersama'
                                ? 'bg-amber-300'
                                : 'bg-maroon-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="card">
        <h2 className="font-bold mb-2">Agenda &amp; Hari Libur Bulan Ini</h2>
        <ul className="space-y-1 text-sm">
          {monthlyAgenda.map((ev, i) => (
            <li key={i} className="flex gap-2 items-center min-h-[36px]">
              <span className="num w-24">{ev.date}</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${EVENT_BADGE_CLASS[ev.type]}`}
              >
                {ev.type}
              </span>
              <span className="flex-1">{ev.label}</span>
              {can('rapat.add') && ev.rapat && (
                <div className="flex items-center gap-2">
                  {ev.date <= today && (
                    <button
                      className="underline text-navy-400 hover:text-white text-xs"
                      onClick={() => openMomFromRapat(ev.rapat)}
                    >
                      Buat MOM
                    </button>
                  )}
                  <button
                    className="btn btn-ghost !min-h-[30px] !px-2 text-xs"
                    onClick={() => setEditingRapat(ev.rapat!)}
                  >
                    <Pencil size={12} />
                    Edit
                  </button>
                  <button
                    className="btn btn-ghost !min-h-[30px] !px-2 text-xs !text-maroon-300"
                    onClick={async () => {
                      if (!window.confirm(`Hapus jadwal rapat "${ev.rapat!.judul}"?`)) return
                      try {
                        await store.deleteRapat(ev.rapat!.id, user!.nama)
                        notify('Jadwal rapat berhasil dihapus', 'success')
                      } catch {
                        // handled by store
                      }
                    }}
                  >
                    <Trash2 size={12} />
                    Hapus
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      {addRapatOpen && (
        <RapatFormModal onClose={() => setAddRapatOpen(false)} />
      )}
      {editingRapat && (
        <RapatFormModal
          initial={editingRapat}
          onClose={() => setEditingRapat(null)}
        />
      )}
      {momInit && (
        <MomFormModal initialData={momInit} onClose={() => setMomInit(null)} />
      )}
    </div>
  )
}
