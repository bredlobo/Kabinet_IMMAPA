import { useRef, useState } from 'react'
import { Copy, Download, KeyRound, Upload } from 'lucide-react'
import { Badge, Field, Modal, Tabs } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { periods } from '../data/mock'
import type { MasterItem, MasterItemKey } from '../types'
import { downloadMemberTemplate, readMembersXlsx } from '../utils/excel'

const LOG_MODULES = ['Surat', 'MOM', 'Keuangan', 'Anggota', 'Kalender']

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

  const roles = user!.memberships.map((m) => m.role)
  const hasFullSettings = can('settings')

  const tabs = [
    ...(hasFullSettings ? ['Anggota'] : []),
    ...(hasFullSettings || roles.includes('SEKRETARIS_INTI')
      ? ['Jenis Surat', 'Jenis Rapat']
      : []),
    ...(hasFullSettings ||
    roles.includes('BENDAHARA_INTI') ||
    roles.includes('DIVISI') ||
    roles.includes('CENDRAWAKU')
      ? ['Sumber Dana']
      : []),
    ...(hasFullSettings ? ['Periode', 'Riwayat Aktivitas'] : []),
  ]

  const [activeTab, setActiveTab] = useState(tabs[0])
  const [tempPassword, setTempPassword] = useState('')
  const [closeStep, setCloseStep] = useState(0)
  const [logFilter, setLogFilter] = useState('')
  const [addMemberOpen, setAddMemberOpen] = useState(false)
  const [newMember, setNewMember] = useState({
    nim: '',
    nama: '',
    jabatan: 'Anggota',
  })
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
                onClick={() => setAddMemberOpen(true)}
              >
                Tambah Anggota
              </button>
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
              {store.members.map((member) => (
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
                  <button
                    className="btn btn-ghost"
                    disabled={readOnly}
                    onClick={() =>
                      setTempPassword(store.resetPw(member.nim, user!.nama))
                    }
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
                </li>
              ))}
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

      {tempPassword && (
        <Modal title="Password Sementara" onClose={() => setTempPassword('')}>
          <p className="num text-xl bg-white/[0.05] border border-white/10 rounded-xl p-3 break-all">
            {tempPassword}
          </p>
          <button
            className="btn w-full mt-3"
            onClick={() => navigator.clipboard?.writeText(tempPassword)}
          >
            <Copy size={16} />
            Salin
          </button>
        </Modal>
      )}

      {addMemberOpen && (
        <Modal title="Tambah Anggota" onClose={() => setAddMemberOpen(false)}>
          <Field label="NIM">
            <input
              className="input num"
              value={newMember.nim}
              onChange={(e) =>
                setNewMember({ ...newMember, nim: e.target.value })
              }
            />
          </Field>
          <Field label="Nama">
            <input
              className="input"
              value={newMember.nama}
              onChange={(e) =>
                setNewMember({ ...newMember, nama: e.target.value })
              }
            />
          </Field>
          <Field label="Jabatan">
            <input
              className="input"
              value={newMember.jabatan}
              onChange={(e) =>
                setNewMember({ ...newMember, jabatan: e.target.value })
              }
            />
          </Field>
          <button
            className="btn w-full"
            onClick={() => {
              if (!newMember.nim || !newMember.nama) return
              store.addMember(
                {
                  nim: newMember.nim,
                  nama: newMember.nama,
                  jabatan: [newMember.jabatan],
                  aktif: true,
                },
                user!.nama,
              )
              setAddMemberOpen(false)
            }}
          >
            Simpan
          </button>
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
