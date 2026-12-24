import { useState } from 'react'
import { Download, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, Field, Modal, Tabs } from '../../components/ui'
import { SURAT_STATUS_LIST } from '../../constants/permissions'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { api } from '../../services/api'
import type { Surat } from '../../types'
import { SuratDivisiModal } from './SuratDivisiModal'
import { SuratFormModal } from './SuratFormModal'
import { SuratSekretarisModal } from './SuratSekretarisModal'

interface SuratPanelProps {
  unitId?: string
}

export function SuratPanel({ unitId }: SuratPanelProps) {
  const { can, user, readOnly } = useAuth()
  const store = useStore()
  const { notify } = useToast()

  const isSekretarisView = unitId === 'sekretaris'

  const [formOpen, setFormOpen] = useState(false)
  const [selected, setSelected] = useState<Surat | null>(null)
  const [editingSurat, setEditingSurat] = useState<Surat | null>(null)
  const [editForm, setEditForm] = useState({
    jenis: '',
    perihal: '',
    tujuan: '',
    ket: '',
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [activeTab, setActiveTab] = useState('Buku Agenda')
  const [statusFilter, setStatusFilter] = useState('')

  const isPrivileged = Boolean(
    user?.memberships.some(
      (m) => m.unitId === '*' || m.role === 'SEKRETARIS_INTI',
    ),
  )

  const canModifySurat = (item: Surat) => {
    if (readOnly || !user) return false
    if (item.status === 'Selesai' && !isPrivileged) return false
    return can('surat.submit', item.unitId) || isPrivileged
  }

  const openEditSurat = (item: Surat) => {
    setEditingSurat(item)
    setEditForm({
      jenis: item.jenis,
      perihal: item.perihal,
      tujuan: item.tujuan,
      ket: item.ket || '',
    })
  }

  const filtered = store.surat.filter(
    (item) =>
      (!unitId || isSekretarisView || item.unitId === unitId) &&
      (!statusFilter || item.status === statusFilter),
  )

  const list =
    activeTab === 'Perlu Dicek'
      ? filtered.filter((item) => item.status === 'Direview')
      : filtered

  const getStatusLabel = (status: Surat['status']) => {
    if (status === 'Direview' && isSekretarisView) return 'Perlu Dicek'
    return status
  }

  const handleDownloadSurat = async (item: Surat) => {
    const filename = item.fileName || item.pdf || `${item.perihal}.txt`
    if (item.fileUrl) {
      try {
        await api.downloadAuthenticatedFile(item.fileUrl, filename)
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Gagal mengunduh file surat',
          'error',
        )
      }
      return
    }
    const content = `SURAT IMMAPA\nPerihal: ${item.perihal}\nJenis: ${item.jenis}\nTujuan: ${item.tujuan}\nStatus: ${item.status}\nNomor: ${item.nomor || '-'}`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="card">
      <div className="flex flex-wrap gap-2 items-center mb-3">
        <h2 className="font-head font-bold text-lg text-white mr-auto">
          Surat
        </h2>
        {!isSekretarisView && can('surat.submit', unitId) && (
          <button className="btn-crimson" onClick={() => setFormOpen(true)}>
            <Plus size={18} />
            Upload &amp; Ajukan Surat
          </button>
        )}
      </div>

      {isSekretarisView && (
        <Tabs
          tabs={['Buku Agenda', 'Perlu Dicek']}
          value={activeTab}
          onChange={setActiveTab}
        />
      )}

      <select
        aria-label="Filter status"
        className="input mb-3 max-w-xs"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
      >
        <option value="">Semua status</option>
        {SURAT_STATUS_LIST.map((status) => (
          <option key={status} value={status}>
            {status === 'Direview' && isSekretarisView
              ? 'Perlu Dicek (Direview)'
              : status}
          </option>
        ))}
      </select>

      <ul className="divide-y divide-white/10">
        {list.map((item) => (
          <li
            key={item.id}
            className="py-2 flex items-center gap-2 justify-between"
          >
            <button
              onClick={() => setSelected(item)}
              className="flex-1 min-w-0 text-left py-1.5 px-2 -ml-2 rounded-xl hover:bg-white/[0.04] transition-colors flex flex-wrap gap-2 items-center justify-between"
            >
              <span className="min-w-0">
                <span className="font-semibold text-white">{item.perihal}</span>
                <br />
                <span className="num text-xs text-muted break-all">
                  {item.jenis}
                  {item.nomor ? ` · ${item.nomor}` : ''}
                  {item.fileName ? ` · ${item.fileName}` : ''}
                </span>
              </span>
              <Badge
                className={
                  item.status === 'Revisi' || item.status === 'Batal'
                    ? 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40'
                    : item.status === 'Selesai'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'bg-navy-600/30 text-navy-200 border border-navy-400/40'
                }
              >
                {getStatusLabel(item.status)}
              </Badge>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {canModifySurat(item) && (
                <>
                  <button
                    type="button"
                    onClick={() => openEditSurat(item)}
                    aria-label={`Edit ${item.perihal}`}
                    title="Edit surat"
                    className="btn-ghost !min-h-[34px] !px-2 text-xs"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Hapus surat "${item.perihal}"?`))
                        return
                      try {
                        await store.deleteSurat(item.id, user!.nama)
                        notify('Surat berhasil dihapus', 'success')
                      } catch {
                        // Error sudah ditampilkan oleh StoreContext
                      }
                    }}
                    aria-label={`Hapus ${item.perihal}`}
                    title="Hapus surat"
                    className="btn-ghost !min-h-[34px] !px-2 text-xs !text-maroon-300"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              )}
              {isSekretarisView && (
                <button
                  type="button"
                  onClick={() => handleDownloadSurat(item)}
                  aria-label={`Download ${item.perihal}`}
                  title="Download file surat"
                  className="btn-ghost !min-h-[34px] !px-2.5 text-xs shrink-0"
                >
                  <Download size={15} />
                </button>
              )}
            </div>
          </li>
        ))}
        {!list.length && (
          <p className="text-sm text-muted py-3">Tidak ada surat.</p>
        )}
      </ul>

      {editingSurat && (
        <Modal
          title="Edit Detail Surat"
          onClose={() => !savingEdit && setEditingSurat(null)}
        >
          <Field label="Jenis Surat">
            <input
              className="input"
              value={editForm.jenis}
              onChange={(e) =>
                setEditForm({ ...editForm, jenis: e.target.value })
              }
            />
          </Field>
          <Field label="Perihal">
            <input
              className="input"
              value={editForm.perihal}
              onChange={(e) =>
                setEditForm({ ...editForm, perihal: e.target.value })
              }
            />
          </Field>
          <Field label="Tujuan">
            <input
              className="input"
              value={editForm.tujuan}
              onChange={(e) =>
                setEditForm({ ...editForm, tujuan: e.target.value })
              }
            />
          </Field>
          <Field label="Keterangan">
            <textarea
              className="input"
              rows={2}
              value={editForm.ket}
              onChange={(e) =>
                setEditForm({ ...editForm, ket: e.target.value })
              }
            />
          </Field>
          <button
            disabled={savingEdit}
            className="btn w-full mt-2"
            onClick={async () => {
              if (!editForm.perihal.trim() || !editForm.tujuan.trim()) {
                notify('Perihal dan tujuan wajib diisi', 'error')
                return
              }
              setSavingEdit(true)
              try {
                await store.updateSurat(editingSurat.id, editForm, user!.nama)
                notify('Detail surat berhasil diperbarui', 'success')
                setEditingSurat(null)
              } catch {
                // handled by store
              } finally {
                setSavingEdit(false)
              }
            }}
          >
            {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </Modal>
      )}

      {formOpen && (
        <SuratFormModal unitId={unitId} onClose={() => setFormOpen(false)} />
      )}
      {selected &&
        (isSekretarisView ? (
          <SuratSekretarisModal
            id={selected.id}
            onClose={() => setSelected(null)}
          />
        ) : (
          <SuratDivisiModal
            id={selected.id}
            onClose={() => setSelected(null)}
          />
        ))}
    </div>
  )
}
