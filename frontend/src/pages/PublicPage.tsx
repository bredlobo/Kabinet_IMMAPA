import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion, useTransform } from 'framer-motion'
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  FolderKanban,
  LayoutGrid,
  List,
  LogIn,
  MapPin,
  PlayCircle,
  Search,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import { ImmapaLogo } from '../components/common/ImmapaLogo'
import { PROKER_STATUS_CLASS } from '../constants/permissions'
import { units } from '../data/mock'
import { useTiltParallax } from '../hooks/useTiltParallax'
import { api } from '../services/api'
import { formatProkerDate } from '../utils/format'

const STATUS_FILTERS = [
  { value: '', label: 'Semua' },
  { value: 'Belum berjalan', label: 'Belum berjalan' },
  { value: 'Sedang berjalan', label: 'Sedang berjalan' },
  { value: 'Selesai', label: 'Selesai' },
]

export function PublicPage() {
  const { data: activePeriod } = useQuery({
    queryKey: ['active-period'],
    queryFn: () => api.getActivePeriod(),
  })

  const activePeriodId = activePeriod?.id ?? ''
  const activePeriodLabel =
    activePeriod?.label ?? (activePeriodId ? `Periode ${activePeriodId} (Aktif)` : 'Periode Aktif')

  const { data = [], isLoading } = useQuery({
    queryKey: ['proker', activePeriodId],
    queryFn: () => api.listProker(activePeriodId),
  })

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [unitFilter, setUnitFilter] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')

  const tilt = useTiltParallax()
  const glowX = useTransform(tilt.x, [-1, 1], [-24, 24])
  const glowY = useTransform(tilt.y, [-1, 1], [-18, 18])

  const filtered = data.filter(
    (proker) =>
      proker.nama.toLowerCase().includes(query.toLowerCase()) &&
      (!statusFilter || proker.status === statusFilter) &&
      (!unitFilter || proker.unitId === unitFilter),
  )

  const totalCount = data.length
  const notStartedCount = data.filter(
    (p) => p.status === 'Belum berjalan',
  ).length
  const inProgressCount = data.filter(
    (p) => p.status === 'Sedang berjalan',
  ).length
  const completedCount = data.filter((p) => p.status === 'Selesai').length

  const getUnitName = (unitId: string) =>
    units.find((u) => u.id === unitId)?.nama ?? 'Kabinet'

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden">
      {/* Subtle Tilt-Reactive Ambient Light Orbs */}
      <motion.div
        aria-hidden
        style={tilt.reduce ? undefined : { x: glowX, y: glowY }}
        className="pointer-events-none fixed -top-32 left-1/4 w-[460px] h-[460px] rounded-full bg-navy-600/15 blur-3xl -z-10"
      />
      <motion.div
        aria-hidden
        style={tilt.reduce ? undefined : { x: glowY, y: glowX }}
        className="pointer-events-none fixed top-1/3 -right-24 w-[420px] h-[420px] rounded-full bg-maroon-500/12 blur-3xl -z-10"
      />

      {/* Sticky Obsidian Glass Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#040814]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="min-w-0">
            <ImmapaLogo
              size="md"
              showText
              subtitle="Ikatan Mahasiswa Maluku & Papua"
            />
          </Link>

          <div className="flex items-center gap-2">
            {tilt.needsPermission ? (
              <button
                onClick={tilt.enable}
                className="btn-ghost !min-h-[40px] !px-3 text-xs"
              >
                <Smartphone size={14} />
                <span className="hidden sm:inline">Aktifkan Efek Gerak</span>
              </button>
            ) : (
              <button
                onClick={tilt.toggleMotion}
                aria-pressed={tilt.motionEnabled}
                title="Toggle efek gerak"
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-white/75 transition-colors"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    tilt.motionEnabled
                      ? 'bg-maroon-300 shadow-[0_0_8px_#FF6B7A]'
                      : 'bg-white/25'
                  }`}
                />
                {tilt.motionEnabled ? 'Motion' : 'Statis'}
              </button>
            )}

            <Link to="/login" className="btn-crimson !min-h-[40px] !px-4">
              <LogIn size={16} />
              <span>Login</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Public Proker Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Compact Executive Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-maroon-300/30 bg-maroon-800/35 text-[11px] font-mono uppercase tracking-widest text-maroon-300 mb-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-maroon-300 animate-pulse" />
              Portal Transparansi · Kabinet {activePeriodId || 'Aktif'}
            </div>
            <h1 className="font-head text-2xl sm:text-4xl font-extrabold tracking-tight">
              Dashboard <span className="text-shimmer">Program Kerja</span>{' '}
              IMMAPA
            </h1>
            <p className="text-sm text-white/60 mt-1.5 max-w-2xl">
              Pantau seluruh agenda, jadwal, lokasi, dan status pelaksanaan
              program kerja UKM IMMAPA Telkom University secara terbuka.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <span className="text-xs font-mono text-white/55 px-3 py-1.5 rounded-xl border border-white/10 bg-white/[0.03]">
              {activePeriodLabel}
            </span>
          </div>
        </div>

        {/* 4 Luxury KPI Stat Cards */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
          <div className="card-interactive">
            <div className="flex items-center justify-between text-white/60 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Total Proker
              </span>
              <FolderKanban size={18} className="text-navy-400" />
            </div>
            <p className="font-head text-3xl font-extrabold text-white num">
              {totalCount}
            </p>
            <p className="text-xs text-white/45 mt-1">
              Seluruh divisi &amp; Cendrawaku
            </p>
          </div>

          <div className="card-interactive">
            <div className="flex items-center justify-between text-white/60 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Belum Berjalan
              </span>
              <Clock size={18} className="text-navy-200" />
            </div>
            <p className="font-head text-3xl font-extrabold text-white num">
              {notStartedCount}
            </p>
            <p className="text-xs text-white/45 mt-1">
              Terjadwal periode {activePeriodId || 'aktif'}
            </p>
          </div>

          <div className="card-interactive">
            <div className="flex items-center justify-between text-white/60 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Sedang Berjalan
              </span>
              <PlayCircle size={18} className="text-navy-400" />
            </div>
            <p className="font-head text-3xl font-extrabold text-navy-400 num">
              {inProgressCount}
            </p>
            <p className="text-xs text-white/45 mt-1">Aktif dilaksanakan</p>
          </div>

          <div className="card-interactive border-maroon-300/25">
            <div className="flex items-center justify-between text-maroon-300 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Selesai
              </span>
              <CheckCircle2 size={18} className="text-maroon-300" />
            </div>
            <p className="font-head text-3xl font-extrabold text-maroon-300 num">
              {completedCount}
            </p>
            <p className="text-xs text-white/45 mt-1">
              {totalCount > 0
                ? `${Math.round((completedCount / totalCount) * 100)}% realisasi`
                : '0% realisasi'}
            </p>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="card !p-3.5 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
          <label className="relative flex-1 min-w-[200px]">
            <span className="sr-only">Cari program kerja</span>
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/45"
              aria-hidden
            />
            <input
              className="input pl-10"
              placeholder="Cari nama program kerja..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          <select
            aria-label="Filter unit atau divisi"
            className="input lg:w-52"
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
          >
            <option value="">Semua Divisi &amp; Event</option>
            {units
              .filter(
                (u) => u.type !== 'INTI' && !u.id.startsWith('cendrawaku-'),
              )
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.id === 'cendrawaku' ? 'Cendrawaku' : u.nama}
                </option>
              ))}
          </select>

          <div
            role="tablist"
            aria-label="Filter status proker"
            className="flex gap-1 overflow-x-auto"
          >
            {STATUS_FILTERS.map((item) => {
              const active = statusFilter === item.value
              return (
                <button
                  key={item.label}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(item.value)}
                  className={`relative min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'text-white'
                      : 'text-white/60 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="public-status-pill"
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 30,
                      }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-navy-600 to-navy-800 border border-navy-400/40"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              )
            })}
          </div>

          <div className="hidden sm:inline-flex items-center p-1 rounded-xl border border-white/10 bg-white/[0.03] shrink-0">
            <button
              onClick={() => setViewMode('grid')}
              aria-label="Tampilan kartu"
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-navy-600 text-white'
                  : 'text-white/50 hover:text-white'
              }`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setViewMode('table')}
              aria-label="Tampilan tabel"
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'table'
                  ? 'bg-navy-600 text-white'
                  : 'text-white/50 hover:text-white'
              }`}
            >
              <List size={16} />
            </button>
          </div>
        </div>

        {/* Proker List (Grid or Table) */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card h-40 animate-pulse" />
            ))}
          </div>
        ) : viewMode === 'table' ? (
          <div className="card !p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-white/[0.03] text-left text-xs font-bold uppercase tracking-wider text-white/55">
                    <th className="px-5 py-3.5">Program Kerja</th>
                    <th className="px-5 py-3.5">Divisi / Event</th>
                    <th className="px-5 py-3.5">Tanggal</th>
                    <th className="px-5 py-3.5">Lokasi</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((proker) => (
                    <tr
                      key={proker.id}
                      className="border-t border-white/10 hover:bg-white/[0.04] transition-colors"
                    >
                      <td className="px-5 py-3.5 font-semibold text-white">
                        {proker.nama}
                      </td>
                      <td className="px-5 py-3.5 text-navy-200 text-xs font-semibold">
                        {getUnitName(proker.unitId)}
                      </td>
                      <td className="px-5 py-3.5 num text-white/75 whitespace-nowrap">
                        {formatProkerDate(proker)}
                      </td>
                      <td className="px-5 py-3.5 text-white/70">
                        {proker.tempat}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${PROKER_STATUS_CLASS[proker.status]}`}
                        >
                          {proker.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((proker) => {
              const isCendrawaku = proker.unitId === 'cendrawaku'
              return (
                <li
                  key={proker.id}
                  className={`card-interactive flex flex-col justify-between ${
                    isCendrawaku ? 'border-maroon-300/30' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold uppercase tracking-wider ${
                          isCendrawaku ? 'text-maroon-300' : 'text-navy-400'
                        }`}
                      >
                        {isCendrawaku && <Sparkles size={12} />}
                        {getUnitName(proker.unitId)}
                      </span>
                      <span
                        className={`shrink-0 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${PROKER_STATUS_CLASS[proker.status]}`}
                      >
                        {proker.status}
                      </span>
                    </div>

                    <h2 className="font-head font-bold text-base sm:text-lg text-white leading-snug">
                      {proker.nama}
                    </h2>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-white/10 space-y-1.5 text-xs sm:text-sm text-white/65">
                    <p className="flex items-center gap-2">
                      <CalendarDays
                        size={14}
                        className="text-navy-400 shrink-0"
                        aria-hidden
                      />
                      <span className="num">{formatProkerDate(proker)}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin
                        size={14}
                        className="text-maroon-300 shrink-0"
                        aria-hidden
                      />
                      <span>{proker.tempat}</span>
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {!isLoading && !filtered.length && (
          <div className="card text-center py-12">
            <p className="font-semibold text-white">
              Tidak ada program kerja yang cocok.
            </p>
            <p className="text-sm text-white/55 mt-1">
              Ubah kata kunci pencarian atau pilih filter lainnya.
            </p>
          </div>
        )}
      </main>

      {/* Compact Luxury Footer */}
      <footer className="border-t border-white/10 bg-[#040814]/80 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
          <div className="flex items-center gap-2.5">
            <ImmapaLogo size="sm" />
            <span>
              IMMAPA — Ikatan Mahasiswa Maluku dan Papua · Telkom University
            </span>
          </div>
          <Link
            to="/login"
            className="text-maroon-300 hover:text-white font-semibold transition-colors"
          >
            Login Portal Pengurus →
          </Link>
        </div>
      </footer>
    </div>
  )
}
