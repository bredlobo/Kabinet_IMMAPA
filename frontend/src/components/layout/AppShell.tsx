import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Archive,
  Bell,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Coins,
  Globe,
  HeartHandshake,
  Home,
  Landmark,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  Package,
  Palette,
  Settings,
  Sparkles,
  Ticket,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { ROLE_LABELS } from '../../constants/permissions'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { periods, units } from '../../data/mock'
import type { UnitType } from '../../types'
import { ImmapaLogo } from '../common/ImmapaLogo'
import { SearchModal } from '../common/SearchModal'

const UNIT_ICONS: Record<string, LucideIcon> = {
  sekretaris: Mail,
  bendahara: Landmark,
  senbud: Palette,
  pengmas: HeartHandshake,
  eksternal: Globe,
  internal: Users,
  bisnis: Briefcase,
  kominfo: Megaphone,
  cendrawaku: Sparkles,
  'cendrawaku-sekretaris': Mail,
  'cendrawaku-bendahara': Landmark,
  'cendrawaku-logistik': Package,
  'cendrawaku-acara': Ticket,
  'cendrawaku-danus': Coins,
  'cendrawaku-pr': Globe,
}

const MOBILE_NAV_ITEMS: Array<{ to: string; icon: LucideIcon; label: string }> = [
  { to: '/app', icon: Home, label: 'Beranda' },
  { to: '/app/kalender', icon: Calendar, label: 'Kalender' },
  { to: '/app/unit/sekretaris', icon: Mail, label: 'Sekretaris' },
  { to: '/app/unit/bendahara', icon: Landmark, label: 'Bendahara' },
  { to: '/app/pengaturan', icon: Settings, label: 'Atur' },
]

function SidebarLink({
  to,
  icon: Icon,
  collapsed,
  mobile,
  onNavigate,
  children,
}: {
  to: string
  icon: LucideIcon
  collapsed?: boolean
  mobile?: boolean
  onNavigate?: () => void
  children: ReactNode
}) {
  return (
    <NavLink
      to={to}
      end
      onClick={onNavigate}
      title={collapsed ? String(children) : undefined}
      className={({ isActive }) =>
        `relative flex items-center gap-3 min-h-[44px] px-3 rounded-xl text-sm font-medium transition-colors ${
          collapsed ? 'justify-center px-2' : ''
        } ${
          isActive
            ? 'text-white font-semibold'
            : 'text-white/65 hover:text-white hover:bg-white/[0.06]'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive &&
            (mobile ? (
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-600/85 to-navy-800/85 border border-navy-400/40 rounded-xl shadow-[0_0_20px_-6px_rgba(21,121,230,0.6)]" />
            ) : (
              <motion.span
                layoutId={collapsed ? 'tab-collapsed' : 'tab-active'}
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-600/85 to-navy-800/85 border border-navy-400/40 rounded-xl shadow-[0_0_20px_-6px_rgba(21,121,230,0.6)]"
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              />
            ))}
          {isActive && !collapsed && (
            <span className="pointer-events-none absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-maroon-300" />
          )}
          <Icon size={18} aria-hidden className="relative shrink-0" />
          {!collapsed && <span className="relative truncate">{children}</span>}
        </>
      )}
    </NavLink>
  )
}

function SidebarGroup({
  type,
  label,
  collapsed,
  mobile,
  onNavigate,
}: {
  type: UnitType
  label: string
  collapsed?: boolean
  mobile?: boolean
  onNavigate?: () => void
}) {
  const groupUnits = units.filter(
    (u) => u.type === type && u.id !== 'cendrawaku',
  )
  return (
    <div className="mt-4">
      {!collapsed ? (
        <p className="px-3 mb-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-white/40">
          {label}
        </p>
      ) : (
        <div className="my-2 mx-2 border-t border-white/10" />
      )}
      <div className="space-y-0.5">
        {groupUnits.map((unit) => (
          <SidebarLink
            key={unit.id}
            to={`/app/unit/${unit.id}`}
            icon={UNIT_ICONS[unit.id] ?? Users}
            collapsed={collapsed}
            mobile={mobile}
            onNavigate={onNavigate}
          >
            {unit.nama}
          </SidebarLink>
        ))}
      </div>
    </div>
  )
}

export function AppShell() {
  const { user, setUser, period, setPeriod, readOnly } = useAuth()
  const store = useStore()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [collapsed, setCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [notifRead, setNotifRead] = useState(false)

  if (!user || user.mustChangePassword) {
    return <Navigate to="/login" replace />
  }

  const pendingSuratCount = store.surat.filter(
    (s) => s.status === 'Direview',
  ).length
  const userUnitIds = user.memberships.map((m) => m.unitId)
  const isKetuaOrSekretaris = user.memberships.some((m) =>
    ['KETUA_WAKIL', 'WAKIL_KETUA', 'SEKJEN', 'SEKRETARIS_INTI'].includes(
      m.role,
    ),
  )
  const isKominfoOrKetua = user.memberships.some(
    (m) => m.unitId === '*' || m.unitId === 'kominfo',
  )

  const liveNotifs: Array<{
    id: string
    title: string
    subtitle: string
    to: string
    tone: 'neutral' | 'alert'
  }> = []

  // 1. Tugas MOM yang ditunjuk ke akun yang sedang login (belum selesai)
  store.mom.forEach((m) => {
    m.tasks.forEach((t, idx) => {
      if (
        !t.selesai &&
        t.pj.trim().toLowerCase() === user.nama.trim().toLowerCase()
      ) {
        liveNotifs.push({
          id: `task-${m.id}-${idx}`,
          title: `Tugas MOM: ${t.nama}`,
          subtitle: t.tenggat
            ? `Tenggat ${t.tenggat} · ${m.nomor || m.jenis}`
            : `MOM ${m.nomor || m.jenis}`,
          to: `/app/mom/${m.id}`,
          tone: 'neutral',
        })
      }
    })
  })

  // 2. Surat menunggu pengecekan (khusus Ketua, Wakil, Sekretaris Inti)
  if (isKetuaOrSekretaris && pendingSuratCount > 0) {
    liveNotifs.push({
      id: 'surat-direview',
      title: `${pendingSuratCount} surat menunggu pengecekan`,
      subtitle: 'Periksa antrian di modul Sekretaris',
      to: '/app/unit/sekretaris',
      tone: 'alert',
    })
  }

  // 3. Surat berstatus Revisi di unit milik user
  const revisiSurats = store.surat.filter(
    (s) =>
      s.status === 'Revisi' &&
      (userUnitIds.includes('*') || userUnitIds.includes(s.unitId)),
  )
  if (revisiSurats.length > 0) {
    liveNotifs.push({
      id: 'surat-revisi',
      title: `${revisiSurats.length} surat perlu direvisi`,
      subtitle: revisiSurats[0].perihal,
      to: `/app/unit/${revisiSurats[0].unitId}`,
      tone: 'alert',
    })
  }

  // 4. Request poster baru untuk Kominfo / Ketua / Wakil
  const pendingPosterCount = store.posters.filter(
    (p) => p.status === 'Diajukan',
  ).length
  if (isKominfoOrKetua && pendingPosterCount > 0) {
    liveNotifs.push({
      id: 'poster-baru',
      title: `${pendingPosterCount} request desain poster baru`,
      subtitle: 'Buka modul Kominfo untuk memproses',
      to: '/app/unit/kominfo',
      tone: 'neutral',
    })
  }

  const unreadCount = notifRead ? 0 : liveNotifs.length

  const renderSidebarNav = (
    isCollapsed: boolean,
    isMobile = false,
    onNav?: () => void,
  ) => (
    <>
      <div className="space-y-0.5">
        <SidebarLink
          to="/app"
          icon={Home}
          collapsed={isCollapsed}
          mobile={isMobile}
          onNavigate={onNav}
        >
          Beranda
        </SidebarLink>
        <SidebarLink
          to="/app/kalender"
          icon={Calendar}
          collapsed={isCollapsed}
          mobile={isMobile}
          onNavigate={onNav}
        >
          Kalender
        </SidebarLink>
        <SidebarLink
          to="/app/arsip"
          icon={Archive}
          collapsed={isCollapsed}
          mobile={isMobile}
          onNavigate={onNav}
        >
          Arsip Surat &amp; MOM
        </SidebarLink>
      </div>
      <SidebarGroup
        type="INTI"
        label="INTI"
        collapsed={isCollapsed}
        mobile={isMobile}
        onNavigate={onNav}
      />
      <SidebarGroup
        type="DIVISI"
        label="DIVISI"
        collapsed={isCollapsed}
        mobile={isMobile}
        onNavigate={onNav}
      />
      <SidebarGroup
        type="EVENT"
        label="EVENT"
        collapsed={isCollapsed}
        mobile={isMobile}
        onNavigate={onNav}
      />
      <div className="mt-4 pt-3 border-t border-white/10">
        <SidebarLink
          to="/app/pengaturan"
          icon={Settings}
          collapsed={isCollapsed}
          mobile={isMobile}
          onNavigate={onNav}
        >
          Pengaturan
        </SidebarLink>
      </div>
    </>
  )

  return (
    <div className="min-h-screen lg:flex">
      {/* Collapsible Obsidian Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#040814]/95 border-r border-white/10 p-3.5 sticky top-0 h-screen transition-[width] duration-300 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div
          className={`flex items-center gap-2 mb-5 px-1 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link to="/" className="min-w-0">
            <ImmapaLogo
              size="sm"
              showText={!collapsed}
              subtitle={`Kabinet ${period}`}
            />
          </Link>

          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              aria-label="Perkecil sidebar"
              className="w-8 h-8 rounded-lg hover:bg-white/10 grid place-items-center text-white/60 hover:text-white transition-colors shrink-0"
            >
              <ChevronLeft size={16} />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            aria-label="Perbesar sidebar"
            className="mb-3 mx-auto w-9 h-9 rounded-xl hover:bg-white/10 grid place-items-center text-white/60 hover:text-white transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        )}

        <div className="flex-1 overflow-y-auto pr-0.5">
          {renderSidebarNav(collapsed)}
        </div>

        {!collapsed && (
          <div className="mt-3 pt-3 border-t border-white/10">
            <div className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5">
              <p className="text-xs font-semibold text-white truncate">
                {user.nama}
              </p>
              <p className="text-[11px] font-mono text-maroon-300 truncate mt-0.5">
                {user.memberships
                  .map((m) => {
                    if (m.role === 'KADIV_KABINET' || m.role === 'DIVISI') {
                      const uName =
                        units.find((u) => u.id === m.unitId)?.nama ?? m.unitId
                      return m.role === 'KADIV_KABINET'
                        ? `Ketua Divisi ${uName}`
                        : `Anggota Divisi ${uName}`
                    }
                    if (
                      m.role === 'KADIV_CENDRAWAKU' ||
                      m.role === 'CENDRAWAKU'
                    ) {
                      const uName =
                        units.find((u) => u.id === m.unitId)?.nama ?? m.unitId
                      return m.role === 'KADIV_CENDRAWAKU'
                        ? `Kadiv ${uName}`
                        : uName
                    }
                    return ROLE_LABELS[m.role] ?? m.role
                  })
                  .join(' · ')}
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Slide-Over Drawer (via Portal di layer teratas agar selalu bisa diklik) */}
      {createPortal(
        <AnimatePresence>
          {drawerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex"
              onClick={() => setDrawerOpen(false)}
            >
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                onClick={(e) => e.stopPropagation()}
                className="w-72 max-w-[82vw] h-full bg-[#040814] border-r border-white/10 text-white p-4 flex flex-col overflow-y-auto shadow-2xl"
              >
                <div className="flex items-center justify-between mb-5">
                  <ImmapaLogo size="sm" showText subtitle={`Kabinet ${period}`} />
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Tutup menu"
                    className="min-w-[44px] min-h-[44px] grid place-items-center rounded-xl hover:bg-white/10"
                  >
                    <X size={20} />
                  </button>
                </div>
                {renderSidebarNav(false, true, () => setDrawerOpen(false))}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col pb-24 lg:pb-0">
        {/* Sticky Obsidian Glass Topbar */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#040814]/90 backdrop-blur-xl px-3 sm:px-6 py-2.5 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu navigasi"
            className="lg:hidden min-w-[40px] min-h-[40px] grid place-items-center rounded-xl border border-white/15 bg-white/[0.04] text-white"
          >
            <Menu size={19} />
          </button>

          <select
            aria-label="Pilih periode"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value)
              notify(`Beralih ke Periode ${e.target.value}`, 'info')
            }}
            className="input !w-auto !min-h-[40px] font-semibold text-xs sm:text-sm"
          >
            {periods.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 relative">
            <SearchModal />

            {/* Identitas Akun Aktif */}
            <div
              title={`${user.nama} (${user.nim})`}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-white/15 bg-white/[0.04] max-w-[180px] sm:max-w-[260px]"
            >
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-navy-500 to-maroon-500 text-white text-xs font-extrabold grid place-items-center shrink-0">
                {user.nama.trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-xs font-bold text-white truncate">
                  {user.nama}
                </p>
                <p className="text-[10px] text-white/55 truncate">
                  {(() => {
                    const m = user.memberships[0]
                    if (!m) return user.nim
                    if (m.role === 'KADIV_KABINET' || m.role === 'DIVISI') {
                      const uName =
                        units.find((u) => u.id === m.unitId)?.nama ?? m.unitId
                      return m.role === 'KADIV_KABINET'
                        ? `Ketua Divisi ${uName}`
                        : `Anggota Divisi ${uName}`
                    }
                    if (m.role === 'KADIV_CENDRAWAKU' || m.role === 'CENDRAWAKU') {
                      const uName =
                        units.find((u) => u.id === m.unitId)?.nama ?? m.unitId
                      return m.role === 'KADIV_CENDRAWAKU'
                        ? `Kadiv ${uName}`
                        : uName
                    }
                    return ROLE_LABELS[m.role] ?? m.role
                  })()}
                </p>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setBellOpen((prev) => !prev)}
              aria-label={`Notifikasi, ${unreadCount} belum dibaca`}
              aria-expanded={bellOpen}
              className="relative min-w-[40px] min-h-[40px] grid place-items-center rounded-xl border border-white/15 bg-white/[0.04] text-white/80 hover:text-white hover:bg-white/[0.09] transition-colors"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-maroon-500 text-white text-[10px] font-bold grid place-items-center shadow-crimson">
                  {unreadCount}
                </span>
              )}
            </motion.button>

            <button
              onClick={() => {
                setUser(null)
                notify('Berhasil keluar dari akun.', 'info')
                navigate('/')
              }}
              aria-label="Keluar"
              className="min-w-[40px] min-h-[40px] grid place-items-center rounded-xl border border-maroon-300/30 bg-maroon-500/15 text-maroon-300 hover:bg-maroon-500 hover:text-white transition-colors"
            >
              <LogOut size={17} />
            </button>

            <AnimatePresence>
              {bellOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  role="dialog"
                  aria-label="Notifikasi"
                  className="absolute right-0 top-12 w-[min(92vw,340px)] rounded-2xl border border-white/15 bg-[#081024]/95 backdrop-blur-xl shadow-elevated p-4 z-30"
                >
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-white/10">
                    <span className="font-head font-bold text-sm text-white">
                      Notifikasi
                    </span>
                    {!notifRead && liveNotifs.length > 0 && (
                      <button
                        onClick={() => setNotifRead(true)}
                        className="text-xs font-semibold text-navy-400 hover:text-white"
                      >
                        Tandai dibaca
                      </button>
                    )}
                  </div>
                  {liveNotifs.length === 0 ? (
                    <p className="text-xs text-white/55 text-center py-4">
                      Belum ada notifikasi baru.
                    </p>
                  ) : (
                    <div className="space-y-2 text-sm max-h-72 overflow-y-auto">
                      {liveNotifs.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setBellOpen(false)
                            navigate(n.to)
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                            n.tone === 'alert'
                              ? 'bg-maroon-500/15 border-maroon-300/30 hover:bg-maroon-500/25'
                              : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
                          }`}
                        >
                          <p
                            className={`font-semibold ${
                              n.tone === 'alert'
                                ? 'text-maroon-300'
                                : 'text-white'
                            }`}
                          >
                            {n.title}
                          </p>
                          <p className="text-xs text-white/55 mt-0.5 truncate">
                            {n.subtitle}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        {readOnly && (
          <div
            role="status"
            className="flex items-center gap-2.5 px-4 sm:px-6 py-3 bg-maroon-500/15 text-maroon-300 text-sm font-semibold border-b border-maroon-300/30"
          >
            <Archive size={17} className="shrink-0" />
            Mode Arsip (Hanya Baca): semua tombol tambah, edit, setujui, dan
            hapus dinonaktifkan.
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#040814]/95 backdrop-blur-xl text-white border-t border-white/10 grid grid-cols-5"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {MOBILE_NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center min-h-[58px] text-[11px] font-semibold transition-colors ${
                isActive ? 'text-white' : 'text-white/50'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-maroon-300" />
                )}
                <Icon size={19} aria-hidden />
                <span className="mt-0.5">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
