import { useRef, useState } from 'react'
import { Copy, Download, KeyRound, Trash2, Upload } from 'lucide-react'
import { Badge, Field, Modal, Tabs } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { periods, units } from '../data/mock'
import type { MasterItem, MasterItemKey, Role } from '../types'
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
  const { can, user, readOnly } = useAuth()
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
  const [memberError, setMemberError] = useState('')
  const [savingMember, setSavingMember] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{
    nim: string
    nama: string
  } | null>(null)
  const [deletingMember, setDeletingMember] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
                    disabled={readOnly}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={18} />
                    Impor Excel
                  </button>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (file) store.importMembers(await readMembersXlsx(file))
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
            <ul className="mb-3">
              {periods.map((item) => (
                <li key={item.id} className="py-2">
                  {item.label}
                </li>
              ))}
            </ul>
            <button
              className="btn btn-danger"
              disabled={readOnly}
              onClick={() => setCloseStep(1)}
            >
              Tutup Periode & Mulai Periode Baru
            </button>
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

      {closeStep > 0 && (
        <Modal
          title={`Tutup Periode (langkah ${closeStep}/2)`}
          onClose={() => setCloseStep(0)}
        >
          {closeStep === 1 ? (
            <>
              <ul className="list-disc pl-5 text-sm space-y-1">
                <li>Periode lama menjadi arsip (hanya baca).</li>
                <li>
                  Nomor surat reset ke <span className="num">001</span>.
                </li>
                <li>Akun pengurus lama dinonaktifkan.</li>
              </ul>
              <button
                className="btn w-full mt-3"
                onClick={() => setCloseStep(2)}
              >
                Saya paham, lanjut
              </button>
            </>
          ) : (
            <>
              <p className="text-accent font-semibold">
                Tindakan ini tidak bisa dibatalkan. (Simulasi: tidak ada data
                yang diubah.)
              </p>
              <button
                className="btn btn-danger w-full mt-3"
                onClick={() => setCloseStep(0)}
              >
                Konfirmasi Tutup Periode
              </button>
            </>
          )}
        </Modal>
      )}
    </div>
  )
}
