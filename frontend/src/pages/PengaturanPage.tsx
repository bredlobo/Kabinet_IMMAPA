import { useRef, useState } from 'react'
import { Copy, Download, KeyRound, Pencil, Trash2, Upload } from 'lucide-react'
import { Badge, Field, Modal, Tabs } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { units } from '../data/mock'
import { api } from '../services/api'
import type {
  ImportMembersResult,
  MasterItem,
  MasterItemKey,
  Member,
  Role,
} from '../types'
import { downloadMemberTemplate, readMembersXlsx } from '../utils/excel'

const LOG_MODULES = ['Surat', 'MOM', 'Keuangan', 'Anggota', 'Kalender']
const DIVISI_UNITS = units.filter((u) => u.type === 'DIVISI')
const CENDRAWAKU_UNITS = units.filter((u) => u.type === 'EVENT')
const CENDRAWAKU_SUBDIVISIONS = CENDRAWAKU_UNITS.filter(
  (u) => u.id !== 'cendrawaku',
)

const ROLE_OPTIONS: Array<{ value: Role; label: string; defaultUnit: string }> =
  [
    {
      value: 'KADIV_KABINET',
      label: 'Ketua Divisi',
      defaultUnit: 'senbud',
    },
    { value: 'DIVISI', label: 'Anggota Divisi', defaultUnit: 'senbud' },
    { value: 'SEKRETARIS_INTI', label: 'Sekretaris Inti', defaultUnit: 'sekretaris' },
    { value: 'BENDAHARA_INTI', label: 'Bendahara Inti', defaultUnit: 'bendahara' },
    {
      value: 'KETUA_WAKIL_CENDRAWAKU',
      label: 'Ketua Cendrawaku',
      defaultUnit: 'cendrawaku',
    },
    {
      value: 'WAKIL_CENDRAWAKU',
      label: 'Wakil Ketua Cendrawaku',
      defaultUnit: 'cendrawaku',
    },
    {
      value: 'KADIV_CENDRAWAKU',
      label: 'Kepala / Wakil Divisi Cendrawaku',
      defaultUnit: 'cendrawaku-logistik',
    },
    {
      value: 'CENDRAWAKU',
      label: 'Panitia / Anggota Cendrawaku',
      defaultUnit: 'cendrawaku-logistik',
    },
    { value: 'KETUA_WAKIL', label: 'Ketua Umum', defaultUnit: '*' },
    { value: 'WAKIL_KETUA', label: 'Wakil Ketua Umum', defaultUnit: '*' },
    { value: 'SEKJEN', label: 'Sekretaris Jendral', defaultUnit: '*' },
  ]

function MasterItemList({
  itemKey,
  items,
}: {
  itemKey: MasterItemKey
  items: MasterItem[]
}) {
  const store = useStore()
  const [name, setName] = useState('')

  const handleAdd = () => {
    if (!name.trim()) return
    store.addItem(itemKey, name.trim())
    setName('')
  }

  return (
    <div>
      <div className="flex gap-2 mb-3">
        <input
          aria-label="Nama baru"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="btn" onClick={handleAdd}>
          Tambah
        </button>
      </div>

      <ul className="divide-y divide-white/10">
        {items.map((item) => (
          <li key={item.nama} className="py-2 flex justify-between items-center">
            <span className={item.aktif ? '' : 'text-muted line-through'}>
              {item.nama}
              {item.dipakai && (
                <span className="text-xs text-muted"> · sudah dipakai</span>
              )}
            </span>
            <button
              className="btn btn-ghost"
              onClick={() => store.toggleItem(itemKey, item.nama)}
            >
              {item.aktif ? 'Nonaktifkan' : 'Aktifkan'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function PengaturanPage() {
  const { can, user, setUser, periods, activePeriod, refreshPeriods, readOnly } =
    useAuth()
  const store = useStore()
  const { notify } = useToast()

  const roles = user!.memberships.map((m) => m.role)
  const hasFullSettings = can('settings')
  const isKetuaCendrawaku =
    !hasFullSettings &&
    (roles.includes('KETUA_WAKIL_CENDRAWAKU') ||
      roles.includes('WAKIL_CENDRAWAKU'))
  const isKadivCendrawaku =
    !hasFullSettings &&
    !isKetuaCendrawaku &&
    roles.includes('KADIV_CENDRAWAKU')
  const isKadivKabinet =
    !hasFullSettings &&
    !isKetuaCendrawaku &&
    !isKadivCendrawaku &&
    roles.includes('KADIV_KABINET')
  const kadivCendrawakuUnitId =
    user!.memberships.find((m) => m.role === 'KADIV_CENDRAWAKU')?.unitId ||
    'cendrawaku-logistik'
  const kadivKabinetUnitId =
    user!.memberships.find((m) => m.role === 'KADIV_KABINET')?.unitId ||
    'senbud'
  const canManageMembers =
    hasFullSettings ||
    isKetuaCendrawaku ||
    isKadivCendrawaku ||
    isKadivKabinet

  const availableRoleOptions = hasFullSettings
    ? ROLE_OPTIONS
    : isKetuaCendrawaku
      ? ROLE_OPTIONS.filter((r) =>
          [
            'KADIV_CENDRAWAKU',
            'CENDRAWAKU',
            'KETUA_WAKIL_CENDRAWAKU',
            'WAKIL_CENDRAWAKU',
          ].includes(r.value),
        )
      : isKadivKabinet
        ? ROLE_OPTIONS.filter((r) => r.value === 'DIVISI')
        : ROLE_OPTIONS.filter((r) => r.value === 'CENDRAWAKU')

  const defaultNewRole: Role = hasFullSettings
    ? 'DIVISI'
    : isKadivKabinet
      ? 'DIVISI'
      : 'CENDRAWAKU'
  const defaultNewUnitId = hasFullSettings
    ? 'senbud'
    : isKadivKabinet
      ? kadivKabinetUnitId
      : isKadivCendrawaku
        ? kadivCendrawakuUnitId
        : 'cendrawaku-logistik'

  const tabs = [
    ...(canManageMembers ? ['Anggota'] : []),
    ...(hasFullSettings || roles.includes('SEKRETARIS_INTI')
      ? ['Jenis Surat', 'Jenis Rapat']
      : []),
    ...(hasFullSettings ||
    roles.includes('BENDAHARA_INTI') ||
    roles.includes('KADIV_KABINET') ||
    roles.includes('DIVISI') ||
    roles.includes('CENDRAWAKU') ||
    roles.includes('KETUA_WAKIL_CENDRAWAKU') ||
    roles.includes('WAKIL_CENDRAWAKU') ||
    roles.includes('KADIV_CENDRAWAKU')
      ? ['Sumber Dana']
      : []),
    ...(hasFullSettings ? ['Periode', 'Riwayat Aktivitas'] : []),
  ]

  const visibleMembers = store.members.filter((member) => {
    if (hasFullSettings) return true
    const mList = member.memberships || []
    if (isKetuaCendrawaku) {
      return mList.some(
        (m) => m.unitId === 'cendrawaku' || m.unitId.startsWith('cendrawaku-'),
      )
    }
    if (isKadivCendrawaku) {
      return mList.some((m) => m.unitId === kadivCendrawakuUnitId)
    }
    if (isKadivKabinet) {
      return mList.some((m) => m.unitId === kadivKabinetUnitId)
    }
    return false
  })

  const canModifyMemberRow = (member: (typeof store.members)[number]) => {
    if (hasFullSettings) return true
    const mList = member.memberships || []
    if (isKetuaCendrawaku) {
      return mList.every(
        (m) => m.unitId === 'cendrawaku' || m.unitId.startsWith('cendrawaku-'),
      )
    }
    if (isKadivCendrawaku) {
      return (
        mList.length > 0 &&
        mList.every(
          (m) => m.role === 'CENDRAWAKU' && m.unitId === kadivCendrawakuUnitId,
        )
      )
    }
    if (isKadivKabinet) {
      return (
        mList.length > 0 &&
        mList.every(
          (m) => m.role === 'DIVISI' && m.unitId === kadivKabinetUnitId,
        )
      )
    }
    return false
  }

  const [activeTab, setActiveTab] = useState(tabs[0])
  const [tempPwInfo, setTempPwInfo] = useState<{
    nama: string
    nim: string
    password: string
  } | null>(null)
  const [closeStep, setCloseStep] = useState(0)
  const [closeForm, setCloseForm] = useState({
    newPeriodId: '',
    newPeriodLabel: '',
    adminNim: '',
    adminNama: '',
    adminPassword: '',
    confirmationText: '',
  })
  const [closeError, setCloseError] = useState('')
  const [closingPeriod, setClosingPeriod] = useState(false)
  const [logFilter, setLogFilter] = useState('')
  const [addMemberOpen, setAddMemberOpen] = useState(false)
  const [newMember, setNewMember] = useState<{
    nim: string
    nama: string
    role: Role
    unitId: string
  }>({
    nim: '',
    nama: '',
    role: defaultNewRole,
    unitId: defaultNewUnitId,
  })
  const [editMemberTarget, setEditMemberTarget] = useState<{
    nim: string
    nama: string
    role: Role
    unitId: string
  } | null>(null)
  const [editMemberError, setEditMemberError] = useState('')
  const [savingEditMember, setSavingEditMember] = useState(false)
  const [importingExcel, setImportingExcel] = useState(false)
  const [importResult, setImportResult] = useState<ImportMembersResult | null>(
    null,
  )
  const [memberError, setMemberError] = useState('')
  const [savingMember, setSavingMember] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{
    nim: string
    nama: string
  } | null>(null)
  const [deletingMember, setDeletingMember] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const openEditMember = (member: Member) => {
    const first = member.memberships?.[0]
    setEditMemberTarget({
      nim: member.nim,
      nama: member.nama,
      role: first?.role ?? 'DIVISI',
      unitId: first?.unitId ?? 'senbud',
    })
    setEditMemberError('')
  }

  const openClosePeriodModal = () => {
    const currentNum = parseInt(activePeriod?.id || '', 10)
    const suggestedId = Number.isFinite(currentNum)
      ? String(currentNum + 1)
      : String(new Date().getFullYear() + 1)
    setCloseForm({
      newPeriodId: suggestedId,
      newPeriodLabel: `Periode ${suggestedId} (Aktif)`,
      adminNim: '',
      adminNama: '',
      adminPassword: '',
      confirmationText: '',
    })
    setCloseError('')
    setCloseStep(1)
  }

  if (!tabs.length) {
    return (
      <div className="card">
        <h1 className="text-2xl font-extrabold">Pengaturan</h1>
        <p className="text-muted mt-2">
          Peran Anda tidak memiliki akses pengaturan.
        </p>
      </div>
    )
  }

  const currentTab = tabs.includes(activeTab) ? activeTab : tabs[0]

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-3">Pengaturan</h1>
      <Tabs tabs={tabs} value={currentTab} onChange={setActiveTab} />

      <div className="card">
        {currentTab === 'Anggota' && (
          <>
            <div className="flex flex-wrap gap-2 mb-3">
              <button
                className="btn"
                disabled={readOnly}
                onClick={() => {
                  setNewMember({
                    nim: '',
                    nama: '',
                    role: defaultNewRole,
                    unitId: defaultNewUnitId,
                  })
                  setMemberError('')
                  setAddMemberOpen(true)
                }}
              >
                Tambah Anggota
              </button>
              {hasFullSettings && (
                <>
                  <button
                    className="btn btn-ghost"
                    onClick={downloadMemberTemplate}
                  >
                    <Download size={18} />
                    Unduh Template
                  </button>
                  <button
                    className="btn btn-ghost"
                    disabled={readOnly || importingExcel}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={18} />
                    {importingExcel ? 'Mengimpor...' : 'Impor Excel'}
                  </button>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  setImportingExcel(true)
                  try {
                    const rows = await readMembersXlsx(file)
                    if (!rows.length) {
                      notify('File Excel tidak berisi baris data', 'error')
                      return
                    }
                    const res = await store.importMembers(rows, user!.nama)
                    setImportResult(res)
                    notify(
                      `Impor selesai: ${res.created} berhasil, ${res.failedCount} gagal`,
                      res.failedCount > 0 ? 'info' : 'success',
                    )
                  } catch (err) {
                    notify(
                      err instanceof Error
                        ? err.message
                        : 'Gagal mengimpor file Excel',
                      'error',
                    )
                  } finally {
                    setImportingExcel(false)
                  }
                }}
              />
            </div>

            <ul className="divide-y divide-white/10">
              {visibleMembers.map((member) => {
                const canModify = canModifyMemberRow(member)
                return (
                <li
                  key={member.nim}
                  className="py-3 flex flex-wrap gap-2 items-center"
                >
                  <div className="flex-1 min-w-[200px]">
                    <b>{member.nama}</b>{' '}
                    <span className="num text-sm text-muted">{member.nim}</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {member.jabatan.map((jab) => (
                        <Badge key={jab} className="bg-white/[0.06] text-navy-200 border border-white/10">
                          {jab}
                        </Badge>
                      ))}
                      <Badge
                        className={
                          member.aktif
                            ? 'bg-navy-600/30 text-navy-200 border border-navy-400/40'
                            : 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40'
                        }
                      >
                        {member.aktif ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </div>
                  </div>
                  {canModify && (
                    <>
                      {hasFullSettings && (
                        <button
                          className="btn btn-ghost"
                          disabled={readOnly}
                          onClick={() => openEditMember(member)}
                        >
                          <Pencil size={16} />
                          Ubah Peran
                        </button>
                      )}
                      <button
                        className="btn btn-ghost"
                        disabled={readOnly}
                        onClick={async () => {
                          try {
                            const pw = await store.resetPw(member.nim, user!.nama)
                            setTempPwInfo({
                              nama: member.nama,
                              nim: member.nim,
                              password: pw,
                            })
                          } catch (err) {
                            notify(
                              err instanceof Error
                                ? err.message
                                : 'Gagal mereset password',
                              'error',
                            )
                          }
                        }}
                      >
                        <KeyRound size={16} />
                        Reset Password
                      </button>
                      <button
                        className="btn btn-danger"
                        disabled={readOnly}
                        onClick={() => store.toggleMember(member.nim, user!.nama)}
                      >
                        {member.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      {hasFullSettings && member.nim !== user!.nim && (
                        <button
                          className="btn btn-ghost !text-maroon-300 hover:!bg-maroon-500/20"
                          disabled={readOnly}
                          aria-label={`Hapus akun ${member.nama}`}
                          onClick={() =>
                            setDeleteTarget({
                              nim: member.nim,
                              nama: member.nama,
                            })
                          }
                        >
                          <Trash2 size={16} />
                          Hapus
                        </button>
                      )}
                    </>
                  )}
                </li>
                )
              })}
            </ul>
          </>
        )}

        {currentTab === 'Jenis Surat' && (
          <MasterItemList itemKey="js" items={store.jenisSurat} />
        )}

        {currentTab === 'Jenis Rapat' && (
          <MasterItemList itemKey="jr" items={store.jenisRapat} />
        )}

        {currentTab === 'Sumber Dana' && (
          <MasterItemList itemKey="sd" items={store.sumber} />
        )}

        {currentTab === 'Periode' && (
          <>
            <ul className="mb-3 divide-y divide-white/10">
              {periods.map((item) => (
                <li
                  key={item.id}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <span>{item.label}</span>
                  <Badge
                    className={
                      item.active
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40'
                        : 'bg-white/[0.06] text-white/60 border border-white/15'
                    }
                  >
                    {item.active ? 'Aktif' : 'Arsip'}
                  </Badge>
                </li>
              ))}
            </ul>
            {(roles.includes('KETUA_WAKIL') ||
              roles.includes('WAKIL_KETUA')) && (
              <button
                className="btn btn-danger"
                disabled={readOnly}
                onClick={openClosePeriodModal}
              >
                Tutup Periode &amp; Mulai Periode Baru
              </button>
            )}
          </>
        )}

        {currentTab === 'Riwayat Aktivitas' && (
          <>
            <select
              aria-label="Filter modul"
              className="input max-w-xs mb-3"
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value)}
            >
              <option value="">Semua modul</option>
              {LOG_MODULES.map((mod) => (
                <option key={mod}>{mod}</option>
              ))}
            </select>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted">
                    <th>Waktu</th>
                    <th>Pelaku</th>
                    <th>Aksi</th>
                    <th>Modul</th>
                  </tr>
                </thead>
                <tbody>
                  {store.log
                    .filter((entry) => !logFilter || entry.modul === logFilter)
                    .map((entry, idx) => (
                      <tr key={idx} className="border-t border-white/10">
                        <td className="num py-1 pr-2 whitespace-nowrap">
                          {entry.at}
                        </td>
                        <td className="pr-2">{entry.by}</td>
                        <td className="pr-2">{entry.aksi}</td>
                        <td>{entry.modul}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {!store.log.length && (
                <p className="text-muted">Belum ada aktivitas.</p>
              )}
            </div>
          </>
        )}
      </div>

      {tempPwInfo && (
        <Modal
          title="Password Sementara Akun"
          onClose={() => setTempPwInfo(null)}
        >
          <p className="text-sm text-white/75 mb-3">
            Berikan NIM &amp; password sementara ini ke{' '}
            <b className="text-white">{tempPwInfo.nama}</b> (
            <span className="num text-navy-200">{tempPwInfo.nim}</span>). Saat
            login pertama kali, anggota wajib mengganti password sendiri.
          </p>
          <p className="num text-xl font-bold text-center tracking-wider bg-white/[0.06] border border-white/15 rounded-xl p-3.5 break-all text-white">
            {tempPwInfo.password}
          </p>
          <button
            className="btn w-full mt-3"
            onClick={() => {
              const text = `NIM: ${tempPwInfo.nim}\nPassword Sementara: ${tempPwInfo.password}\n(Saat login pertama, silakan langsung ganti password baru)`
              navigator.clipboard?.writeText(text)
              notify('NIM & password sementara disalin', 'success')
            }}
          >
            <Copy size={16} />
            Salin Info Login
          </button>
        </Modal>
      )}

      {addMemberOpen && (
        <Modal
          title="Tambah Anggota"
          onClose={() => {
            setAddMemberOpen(false)
            setMemberError('')
          }}
        >
          <Field label="NIM">
            <input
              className="input num"
              inputMode="numeric"
              maxLength={15}
              placeholder="Contoh: 104022500268"
              value={newMember.nim}
              onChange={(e) =>
                setNewMember({
                  ...newMember,
                  nim: e.target.value.replace(/\D/g, '').slice(0, 15),
                })
              }
            />
          </Field>
          <Field label="Nama Lengkap">
            <input
              className="input"
              placeholder="Nama lengkap anggota"
              value={newMember.nama}
              onChange={(e) =>
                setNewMember({ ...newMember, nama: e.target.value })
              }
            />
          </Field>
          <Field label="Jabatan / Hak Akses">
            <select
              className="input"
              value={newMember.role}
              disabled={isKadivCendrawaku || isKadivKabinet}
              onChange={(e) => {
                const role = e.target.value as Role
                const preset = availableRoleOptions.find(
                  (r) => r.value === role,
                )
                setNewMember({
                  ...newMember,
                  role,
                  unitId: isKadivCendrawaku
                    ? kadivCendrawakuUnitId
                    : isKadivKabinet
                      ? kadivKabinetUnitId
                      : preset?.defaultUnit || 'senbud',
                })
              }}
            >
              {availableRoleOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>

          {(newMember.role === 'DIVISI' ||
            newMember.role === 'KADIV_KABINET') &&
            (hasFullSettings || isKadivKabinet) && (
              <Field label="Pilih Divisi">
                <select
                  className="input"
                  value={isKadivKabinet ? kadivKabinetUnitId : newMember.unitId}
                  disabled={isKadivKabinet}
                  onChange={(e) =>
                    setNewMember({ ...newMember, unitId: e.target.value })
                  }
                >
                  {(isKadivKabinet
                    ? DIVISI_UNITS.filter((u) => u.id === kadivKabinetUnitId)
                    : DIVISI_UNITS
                  ).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nama}
                    </option>
                  ))}
                </select>
              </Field>
            )}

          {newMember.role === 'KADIV_CENDRAWAKU' && (
            <Field label="Pilih Divisi Cendrawaku">
              <select
                className="input"
                value={newMember.unitId}
                onChange={(e) =>
                  setNewMember({ ...newMember, unitId: e.target.value })
                }
              >
                {CENDRAWAKU_SUBDIVISIONS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nama}
                  </option>
                ))}
              </select>
            </Field>
          )}

          {newMember.role === 'CENDRAWAKU' && (
            <Field label="Pilih Divisi Cendrawaku">
              <select
                className="input"
                value={
                  isKadivCendrawaku ? kadivCendrawakuUnitId : newMember.unitId
                }
                disabled={isKadivCendrawaku}
                onChange={(e) =>
                  setNewMember({ ...newMember, unitId: e.target.value })
                }
              >
                {(isKadivCendrawaku
                  ? CENDRAWAKU_SUBDIVISIONS.filter(
                      (u) => u.id === kadivCendrawakuUnitId,
                    )
                  : CENDRAWAKU_SUBDIVISIONS
                ).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nama}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <p className="text-xs text-white/55 bg-white/[0.04] border border-white/10 rounded-xl p-3 mb-3">
            Password awal sementara adalah <b className="num text-white">12345678</b>.
            Anggota wajib mengganti password sendiri saat login pertama kali.
          </p>

          {memberError && (
            <p className="text-xs font-semibold text-maroon-300 mb-3">
              {memberError}
            </p>
          )}

          <button
            disabled={savingMember}
            className="btn-crimson w-full"
            onClick={async () => {
              if (!/^\d{8,15}$/.test(newMember.nim)) {
                setMemberError('NIM harus berupa 8–15 digit angka')
                return
              }
              if (!newMember.nama.trim()) {
                setMemberError('Nama lengkap wajib diisi')
                return
              }

              setMemberError('')
              setSavingMember(true)
              try {
                const finalUnitId = isKadivCendrawaku
                  ? kadivCendrawakuUnitId
                  : isKadivKabinet
                    ? kadivKabinetUnitId
                    : newMember.unitId
                const roleLabel =
                  newMember.role === 'KADIV_KABINET'
                    ? `Ketua Divisi ${DIVISI_UNITS.find((u) => u.id === finalUnitId)?.nama ?? finalUnitId}`
                    : newMember.role === 'DIVISI'
                      ? `Anggota Divisi ${DIVISI_UNITS.find((u) => u.id === finalUnitId)?.nama ?? finalUnitId}`
                    : newMember.role === 'KETUA_WAKIL_CENDRAWAKU'
                      ? 'Ketua Cendrawaku'
                      : newMember.role === 'WAKIL_CENDRAWAKU'
                        ? 'Wakil Ketua Cendrawaku'
                      : newMember.role === 'KADIV_CENDRAWAKU'
                        ? `Kepala/Wakil Divisi Cendrawaku · ${CENDRAWAKU_SUBDIVISIONS.find((u) => u.id === finalUnitId)?.nama ?? finalUnitId}`
                        : newMember.role === 'CENDRAWAKU'
                          ? finalUnitId === 'cendrawaku'
                            ? 'Inti Cendrawaku'
                            : `Cendrawaku · ${CENDRAWAKU_UNITS.find((u) => u.id === finalUnitId)?.nama ?? finalUnitId}`
                          : (ROLE_OPTIONS.find(
                              (r) => r.value === newMember.role,
                            )?.label ?? newMember.role)

                const { tempPassword } = await store.addMember(
                  {
                    nim: newMember.nim.trim(),
                    nama: newMember.nama.trim(),
                    jabatan: [roleLabel],
                    aktif: true,
                    role: newMember.role,
                    unitId: finalUnitId,
                  },
                  user!.nama,
                )

                const createdNim = newMember.nim.trim()
                const createdNama = newMember.nama.trim()
                setAddMemberOpen(false)
                setNewMember({
                  nim: '',
                  nama: '',
                  role: defaultNewRole,
                  unitId: defaultNewUnitId,
                })
                setTempPwInfo({
                  nama: createdNama,
                  nim: createdNim,
                  password: tempPassword,
                })
                notify(`Anggota ${createdNama} berhasil ditambahkan`, 'success')
              } catch (err) {
                setMemberError(
                  err instanceof Error
                    ? err.message
                    : 'Gagal menambahkan anggota (cek apakah NIM sudah terdaftar)',
                )
              } finally {
                setSavingMember(false)
              }
            }}
          >
            {savingMember ? 'Menyimpan...' : 'Simpan & Buat Password Sementara'}
          </button>
        </Modal>
      )}

      {deleteTarget && (
        <Modal
          title="Hapus Akun Anggota"
          onClose={() => !deletingMember && setDeleteTarget(null)}
        >
          <p className="text-sm text-white/80 leading-relaxed">
            Apakah Anda yakin ingin menghapus permanen akun{' '}
            <b className="text-white">{deleteTarget.nama}</b> (
            <span className="num text-navy-200">{deleteTarget.nim}</span>)?
            Tindakan ini tidak dapat dibatalkan.
          </p>
          <div className="flex gap-2 mt-4">
            <button
              type="button"
              disabled={deletingMember}
              className="btn btn-ghost flex-1"
              onClick={() => setDeleteTarget(null)}
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deletingMember}
              className="btn btn-danger flex-1"
              onClick={async () => {
                setDeletingMember(true)
                try {
                  await store.deleteMember(deleteTarget.nim, user!.nama)
                  notify(
                    `Akun ${deleteTarget.nama} berhasil dihapus`,
                    'success',
                  )
                  setDeleteTarget(null)
                } catch (err) {
                  notify(
                    err instanceof Error
                      ? err.message
                      : 'Gagal menghapus akun',
                    'error',
                  )
                } finally {
                  setDeletingMember(false)
                }
              }}
            >
              {deletingMember ? 'Menghapus...' : 'Ya, Hapus Akun'}
            </button>
          </div>
        </Modal>
      )}

      {editMemberTarget && (
        <Modal
          title={`Ubah Peran & Divisi (${editMemberTarget.nim})`}
          onClose={() => !savingEditMember && setEditMemberTarget(null)}
        >
          <Field label="Nama Lengkap">
            <input
              className="input"
              value={editMemberTarget.nama}
              onChange={(e) =>
                setEditMemberTarget({
                  ...editMemberTarget,
                  nama: e.target.value,
                })
              }
            />
          </Field>
          <Field label="Peran / Hak Akses">
            <select
              className="input"
              value={editMemberTarget.role}
              onChange={(e) => {
                const role = e.target.value as Role
                const preset = ROLE_OPTIONS.find((r) => r.value === role)
                setEditMemberTarget({
                  ...editMemberTarget,
                  role,
                  unitId: preset?.defaultUnit || 'senbud',
                })
              }}
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>

          {(editMemberTarget.role === 'DIVISI' ||
            editMemberTarget.role === 'KADIV_KABINET') && (
            <Field label="Pilih Divisi">
              <select
                className="input"
                value={editMemberTarget.unitId}
                onChange={(e) =>
                  setEditMemberTarget({
                    ...editMemberTarget,
                    unitId: e.target.value,
                  })
                }
              >
                {DIVISI_UNITS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nama}
                  </option>
                ))}
              </select>
            </Field>
          )}

          {(editMemberTarget.role === 'KADIV_CENDRAWAKU' ||
            editMemberTarget.role === 'CENDRAWAKU') && (
            <Field label="Pilih Divisi Cendrawaku">
              <select
                className="input"
                value={editMemberTarget.unitId}
                onChange={(e) =>
                  setEditMemberTarget({
                    ...editMemberTarget,
                    unitId: e.target.value,
                  })
                }
              >
                {CENDRAWAKU_SUBDIVISIONS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nama}
                  </option>
                ))}
              </select>
            </Field>
          )}

          {editMemberError && (
            <p className="text-xs font-semibold text-maroon-300 mb-3">
              {editMemberError}
            </p>
          )}

          <button
            disabled={savingEditMember}
            className="btn-crimson w-full"
            onClick={async () => {
              if (!editMemberTarget.nama.trim()) {
                setEditMemberError('Nama lengkap wajib diisi')
                return
              }
              setEditMemberError('')
              setSavingEditMember(true)
              try {
                await store.updateMember(
                  editMemberTarget.nim,
                  {
                    nama: editMemberTarget.nama.trim(),
                    role: editMemberTarget.role,
                    unitId: editMemberTarget.unitId,
                  },
                  user!.nama,
                )
                notify(
                  `Peran & divisi ${editMemberTarget.nama} berhasil diperbarui`,
                  'success',
                )
                setEditMemberTarget(null)
              } catch (err) {
                setEditMemberError(
                  err instanceof Error
                    ? err.message
                    : 'Gagal memperbarui peran anggota',
                )
              } finally {
                setSavingEditMember(false)
              }
            }}
          >
            {savingEditMember ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </Modal>
      )}

      {importResult && (
        <Modal
          title="Laporan Impor Anggota Excel"
          onClose={() => setImportResult(null)}
        >
          <div className="grid grid-cols-3 gap-2 mb-3 text-center">
            <div className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5">
              <p className="text-xs text-muted">Total Baris</p>
              <p className="text-lg font-extrabold num">{importResult.total}</p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-2.5">
              <p className="text-xs text-emerald-300">Berhasil</p>
              <p className="text-lg font-extrabold num text-emerald-300">
                {importResult.created}
              </p>
            </div>
            <div className="rounded-xl bg-maroon-500/15 border border-maroon-300/30 p-2.5">
              <p className="text-xs text-maroon-300">Gagal</p>
              <p className="text-lg font-extrabold num text-maroon-300">
                {importResult.failedCount}
              </p>
            </div>
          </div>

          {importResult.created > 0 && (
            <p className="text-xs text-white/75 bg-white/[0.04] border border-white/10 rounded-xl p-2.5 mb-3">
              Password sementara akun baru:{' '}
              <b className="num text-white">{importResult.tempPassword}</b>{' '}
              (wajib diganti saat login pertama).
            </p>
          )}

          {importResult.failed.length > 0 && (
            <div className="max-h-60 overflow-y-auto border border-white/10 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-white/[0.05] text-left text-muted">
                  <tr>
                    <th className="p-2">Baris</th>
                    <th className="p-2">NIM</th>
                    <th className="p-2">Nama</th>
                    <th className="p-2">Alasan Gagal</th>
                  </tr>
                </thead>
                <tbody>
                  {importResult.failed.map((f, idx) => (
                    <tr key={idx} className="border-t border-white/10">
                      <td className="p-2 num">{f.row}</td>
                      <td className="p-2 num">{f.nim || '-'}</td>
                      <td className="p-2">{f.nama || '-'}</td>
                      <td className="p-2 text-maroon-300">{f.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <button
            className="btn w-full mt-3"
            onClick={() => setImportResult(null)}
          >
            Tutup Laporan
          </button>
        </Modal>
      )}

      {closeStep > 0 && (
        <Modal
          title={`Tutup Periode (langkah ${closeStep}/2)`}
          onClose={() => !closingPeriod && setCloseStep(0)}
        >
          {closeStep === 1 ? (
            <>
              <ul className="list-disc pl-5 text-sm space-y-1.5 text-white/80">
                <li>
                  Periode aktif saat ini (<b>{activePeriod?.id || '-'}</b>) akan
                  diarsipkan menjadi hanya baca (read-only).
                </li>
                <li>
                  Periode baru akan dibuat dengan nomor surat &amp; MOM di-reset
                  ke <span className="num">000</span> (mulai{' '}
                  <span className="num">001</span>).
                </li>
                <li>Seluruh akun pengurus lama akan dinonaktifkan.</li>
                <li>
                  Anda wajib menentukan <b>1 akun Admin / Ketua Umum baru</b>{' '}
                  agar tidak ada yang terkunci di luar sistem.
                </li>
              </ul>
              <button
                className="btn w-full mt-4"
                onClick={() => setCloseStep(2)}
              >
                Saya paham, lanjut isi periode &amp; admin baru
              </button>
            </>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <Field label="ID Periode Baru">
                  <input
                    className="input num"
                    placeholder="Contoh: 2028"
                    value={closeForm.newPeriodId}
                    onChange={(e) =>
                      setCloseForm({
                        ...closeForm,
                        newPeriodId: e.target.value,
                        newPeriodLabel: `Periode ${e.target.value} (Aktif)`,
                      })
                    }
                  />
                </Field>
                <Field label="Label Periode Baru">
                  <input
                    className="input"
                    value={closeForm.newPeriodLabel}
                    onChange={(e) =>
                      setCloseForm({
                        ...closeForm,
                        newPeriodLabel: e.target.value,
                      })
                    }
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Field label="NIM Admin / Ketua Baru">
                  <input
                    className="input num"
                    inputMode="numeric"
                    maxLength={15}
                    placeholder="8–15 digit angka"
                    value={closeForm.adminNim}
                    onChange={(e) =>
                      setCloseForm({
                        ...closeForm,
                        adminNim: e.target.value.replace(/\D/g, '').slice(0, 15),
                      })
                    }
                  />
                </Field>
                <Field label="Nama Lengkap Admin Baru">
                  <input
                    className="input"
                    placeholder="Nama Ketua Umum baru"
                    value={closeForm.adminNama}
                    onChange={(e) =>
                      setCloseForm({ ...closeForm, adminNama: e.target.value })
                    }
                  />
                </Field>
              </div>

              <Field label="Password Admin Baru (opsional, min. 8 karakter — kosong = 12345678)">
                <input
                  type="password"
                  className="input"
                  placeholder="Kosongkan untuk default 12345678"
                  value={closeForm.adminPassword}
                  onChange={(e) =>
                    setCloseForm({
                      ...closeForm,
                      adminPassword: e.target.value,
                    })
                  }
                />
              </Field>

              <Field label='Ketik "TUTUP PERIODE" untuk konfirmasi'>
                <input
                  className="input font-mono uppercase"
                  placeholder="TUTUP PERIODE"
                  value={closeForm.confirmationText}
                  onChange={(e) =>
                    setCloseForm({
                      ...closeForm,
                      confirmationText: e.target.value,
                    })
                  }
                />
              </Field>

              {closeError && (
                <p className="text-xs font-semibold text-maroon-300">
                  {closeError}
                </p>
              )}

              <button
                disabled={closingPeriod}
                className="btn btn-danger w-full mt-2"
                onClick={async () => {
                  if (
                    closeForm.confirmationText.trim().toUpperCase() !==
                    'TUTUP PERIODE'
                  ) {
                    setCloseError('Ketik persis "TUTUP PERIODE" untuk konfirmasi')
                    return
                  }
                  if (!/^\d{8,15}$/.test(closeForm.adminNim)) {
                    setCloseError('NIM admin baru harus 8–15 digit angka')
                    return
                  }
                  if (!closeForm.adminNama.trim()) {
                    setCloseError('Nama admin baru wajib diisi')
                    return
                  }
                  if (
                    closeForm.adminPassword &&
                    closeForm.adminPassword.length < 8
                  ) {
                    setCloseError('Password admin baru minimal 8 karakter')
                    return
                  }

                  setCloseError('')
                  setClosingPeriod(true)
                  try {
                    const res = await api.closePeriod({
                      newPeriodId: closeForm.newPeriodId.trim(),
                      newPeriodLabel: closeForm.newPeriodLabel.trim(),
                      confirmationText: closeForm.confirmationText.trim(),
                      adminNim: closeForm.adminNim.trim(),
                      adminNama: closeForm.adminNama.trim(),
                      adminPassword: closeForm.adminPassword.trim() || undefined,
                    })
                    await refreshPeriods()
                    notify(
                      `Periode ${res.newPeriod.id} dibuka! Silakan login dengan admin baru (${res.admin.nim}).`,
                      'success',
                    )
                    setCloseStep(0)
                    setUser(null)
                  } catch (err) {
                    setCloseError(
                      err instanceof Error
                        ? err.message
                        : 'Gagal menutup periode',
                    )
                  } finally {
                    setClosingPeriod(false)
                  }
                }}
              >
                {closingPeriod
                  ? 'Memproses Tutup Periode...'
                  : 'Konfirmasi Tutup Periode'}
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
