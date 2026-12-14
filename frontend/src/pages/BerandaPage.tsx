import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  MailWarning,
  Wallet,
} from 'lucide-react'
import { Badge } from '../components/ui'
import { PROKER_STATUS_LIST } from '../constants/permissions'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { ProkerTable } from '../features/proker/ProkerTable'
import { NomorSuratBar } from '../features/surat/NomorSuratBar'
import { api } from '../services/api'
import { formatRupiah } from '../utils/format'

const CHART_COLORS = ['#1579E6', '#5BAFF9', '#D4193C', '#8F001A']

export function BerandaPage() {
  const { period, user, can } = useAuth()
  const store = useStore()
  const { notify } = useToast()

  const { data: prokers = [] } = useQuery({
    queryKey: ['proker', period],
    queryFn: () => api.listProker(period),
  })

  const statusCounts = PROKER_STATUS_LIST.slice(0, 3).map((status) => ({
    status,
    Jumlah: prokers.filter((p) => p.status === status).length,
  }))

  const pendingSurat = store.surat.filter((s) => s.status === 'Direview').length
  const openTasks = store.mom.flatMap((m) =>
    m.tasks.filter((t) => !t.selesai),
  ).length
  const netBalance = store.trx.reduce(
    (acc, t) => acc + (t.tipe === 'Masuk' ? t.nominal : -t.nominal),
    0,
  )

  const myTasks = store.mom
    .flatMap((m) => m.tasks.map((task, index) => ({ mom: m, task, index })))
    .filter((entry) => entry.task.pj === user!.nama && !entry.task.selesai)

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="card !p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-maroon-300">
            Dashboard Internal · Periode {period}
          </p>
          <h1 className="font-head text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Halo, <span className="text-shimmer">{user!.nama}</span>
          </h1>
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {user!.memberships.map((m, i) => (
              <span
                key={i}
                className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/15 text-navy-200"
              >
                {m.role} · {m.unitId === '*' ? 'Kabinet' : m.unitId}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/app/kalender" className="btn-ghost">
            <CalendarClock size={16} />
            Kalender
          </Link>
          <Link to="/app/unit/sekretaris" className="btn-crimson">
            <MailWarning size={16} />
            Surat ({pendingSurat})
          </Link>
        </div>
      </div>

      {/* Global Nomor Surat Bar (Terlihat oleh semua, bisa diubah Ketua/Wakil/Sekretaris) */}
      <NomorSuratBar />

      {/* KPI Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="card-interactive">
          <div className="flex items-center justify-between text-white/60 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Total Proker
            </span>
            <FolderKanban size={18} className="text-navy-400" />
          </div>
          <p className="font-head text-3xl font-extrabold text-white num">
            {prokers.length}
          </p>
          <p className="text-xs text-white/45 mt-1">
            {statusCounts[0].Jumlah} belum · {statusCounts[1].Jumlah} berjalan ·{' '}
            {statusCounts[2].Jumlah} selesai
          </p>
        </div>

        <div className="card-interactive border-maroon-300/30">
          <div className="flex items-center justify-between text-maroon-300 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Surat Menunggu
            </span>
            <MailWarning size={18} className="text-maroon-300" />
          </div>
          <p className="font-head text-3xl font-extrabold text-maroon-300 num">
            {pendingSurat}
          </p>
          <p className="text-xs text-white/45 mt-1">
            Antrian persetujuan Sekum
          </p>
        </div>

        <div className="card-interactive">
          <div className="flex items-center justify-between text-white/60 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Rapat &amp; Tugas
            </span>
            <ClipboardList size={18} className="text-navy-400" />
          </div>
          <p className="font-head text-3xl font-extrabold text-white num">
            {store.rapat.length}{' '}
            <span className="text-sm font-semibold text-white/50">
              / {openTasks} tugas
            </span>
          </p>
          <p className="text-xs text-white/45 mt-1">
            Jadwal rapat &amp; action items aktif
          </p>
        </div>

        <div className="card-interactive">
          <div className="flex items-center justify-between text-white/60 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Ringkasan Dana
            </span>
            <Wallet size={18} className="text-navy-200" />
          </div>
          <p className="font-head text-2xl sm:text-3xl font-extrabold text-white num truncate">
            {formatRupiah(netBalance)}
          </p>
          <p className="text-xs text-white/45 mt-1">
            {store.trx.length} transaksi tercatat
          </p>
        </div>
      </div>

      {/* Chart + Tasks & Meetings */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="card lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-head font-bold text-lg text-white">
                Distribusi Program Kerja
              </h2>
              <p className="text-xs text-white/50">
                Perbandingan jumlah program kerja berdasarkan status
              </p>
            </div>
            <Badge>Periode {period}</Badge>
          </div>
          <div
            className="h-60"
            role="img"
            aria-label="Grafik batang jumlah proker per status"
          >
            <ResponsiveContainer>
              <BarChart data={statusCounts}>
                <CartesianGrid stroke="#ffffff14" vertical={false} />
                <XAxis
                  dataKey="status"
                  tick={{ fill: '#8FA5C4', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#8FA5C4', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#081024',
                    borderRadius: 12,
                    border: '1px solid rgba(255,255,255,0.15)',
                    color: '#EAF2FF',
                  }}
                />
                <Bar dataKey="Jumlah" radius={[10, 10, 0, 0]} maxBarSize={56}>
                  {statusCounts.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-head font-bold text-base text-white flex items-center gap-2">
                <CheckCircle2 size={17} className="text-navy-400" />
                Tugas Saya
              </h2>
              <span className="text-xs font-mono text-white/50">
                {myTasks.length} aktif
              </span>
            </div>

            {!myTasks.length ? (
              <p className="text-sm text-white/55 py-2">
                Semua tugas selesai. Tidak ada tanggungan aktif.
              </p>
            ) : (
              <div className="space-y-2">
                {myTasks.map(({ mom, task, index }) => (
                  <label
                    key={`${mom.id}-${index}`}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors text-sm"
                  >
                    <input
                      type="checkbox"
                      disabled={!can('mom.add')}
                      className="w-4 h-4 accent-maroon-500 rounded"
                      onChange={() => {
                        store.toggleTask(mom.id, index)
                        notify(`Tugas "${task.nama}" ditandai selesai`, 'success')
                      }}
                    />
                    <span className="flex-1 font-medium text-white">
                      {task.nama}
                    </span>
                    <span className="num text-xs text-maroon-300 font-semibold">
                      {task.tenggat}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-head font-bold text-base text-white flex items-center gap-2">
                <CalendarClock size={17} className="text-maroon-300" />
                Rapat Mendatang
              </h2>
              <Link
                to="/app/kalender"
                className="text-xs font-semibold text-navy-400 hover:text-white"
              >
                Lihat kalender
              </Link>
            </div>

            {!store.rapat.length ? (
              <p className="text-sm text-white/55">Belum ada jadwal rapat.</p>
            ) : (
              <ul className="divide-y divide-white/10 text-sm">
                {store.rapat.slice(0, 3).map((rapat) => (
                  <li
                    key={rapat.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-white">{rapat.judul}</p>
                      <p className="text-xs text-white/55">{rapat.tempat}</p>
                    </div>
                    <span className="num text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-navy-200">
                      {rapat.tgl}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <ProkerTable />
    </div>
  )
}
