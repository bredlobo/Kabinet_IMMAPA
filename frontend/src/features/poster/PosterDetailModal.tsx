import { useState } from 'react'
import { CheckCircle2, Clock, Loader, Pencil, Phone, Trash2 } from 'lucide-react'
import { Badge, Field, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { units } from '../../data/mock'
import type { PosterStatus } from '../../types'

interface PosterDetailModalProps {
  id: string
  isKominfoView: boolean
  onClose: () => void
}

export function PosterDetailModal({
  id,
  isKominfoView,
  onClose,
}: PosterDetailModalProps) {
  const store = useStore()
  const { user, readOnly, canEditUnit } = useAuth()
  const { notify } = useToast()

  const item = store.posters.find((p) => p.id === id)
  const [catatan, setCatatan] = useState(item?.catatanKominfo || '')
  const [editing, setEditing] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editForm, setEditForm] = useState({
    namaKegiatan: item?.namaKegiatan || '',
    temaJudul: item?.temaJudul || '',
    timeline: item?.timeline || '',
    lokasi: item?.lokasi || '',
    detailKegiatan: item?.detailKegiatan || '',
    caption: item?.caption || 'Nyusul',
  })

  if (!item) return null

  const unitName = units.find((u) => u.id === item.unitId)?.nama ?? item.unitId
  const canManageStatus = Boolean(
    isKominfoView &&
      !readOnly &&
      user?.memberships.some(
        (m) => m.unitId === '*' || m.unitId === 'kominfo',
      ),
  )
  const canEditOrDelete = Boolean(
    !readOnly && (canEditUnit(item.unitId) || canManageStatus),
  )

  const handleStatus = (status: PosterStatus) => {
    store.setPosterStatus(item.id, status, user!.nama, catatan.trim())
    notify(`Status request desain diubah ke ${status}`, 'success')
  }

  return (
    <Modal title="Detail Request Desain / Poster" onClose={onClose}>
      <div className="space-y-3.5 text-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-head font-bold text-base text-white">
              {item.namaKegiatan}
            </p>
            <p className="text-xs text-white/60 mt-0.5">
              Divisi <b className="text-navy-200">{unitName}</b> ·{' '}
              {item.jenisKegiatan} · {item.tgl}
            </p>
          </div>
          <Badge
            className={
              item.status === 'Selesai'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shrink-0'
                : item.status === 'Diproses'
                  ? 'bg-navy-600/30 text-navy-200 border border-navy-400/40 shrink-0'
                  : 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40 shrink-0'
            }
          >
            {item.status}
          </Badge>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 space-y-2 text-xs sm:text-sm">
          <div className="grid sm:grid-cols-2 gap-2">
            <p>
              <span className="text-white/50">Pemohon:</span>{' '}
              <b className="text-white">{item.namaLengkap}</b> ({item.jabatan})
            </p>
            <p className="flex items-center gap-1.5">
              <Phone size={13} className="text-navy-400 shrink-0" />
              <span className="num text-navy-200">{item.noTelp}</span>
            </p>
            <p>
              <span className="text-white/50">Timeline:</span>{' '}
              <b className="text-white">{item.timeline}</b>
            </p>
            <p>
              <span className="text-white/50">Lokasi:</span>{' '}
              <b className="text-white">{item.lokasi}</b>
            </p>
          </div>

          <div className="pt-2 border-t border-white/10 space-y-1.5">
            <p>
              <span className="text-white/50">Tema / Judul:</span>{' '}
              <b className="text-white">{item.temaJudul}</b>
            </p>
            <div>
              <span className="text-white/50">Kebutuhan Desain:</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {item.kebutuhanDesain.map((k) => (
                  <Badge key={k}>{k}</Badge>
                ))}
              </div>
            </div>
            {item.ukuranBanner && (
              <p>
                <span className="text-white/50">Ukuran Banner:</span>{' '}
                <b className="text-maroon-300">{item.ukuranBanner}</b>
              </p>
            )}
            <p>
              <span className="text-white/50">Detail Kegiatan:</span>
              <br />
              <span className="text-white/85 whitespace-pre-line">
                {item.detailKegiatan}
              </span>
            </p>
            <p>
              <span className="text-white/50">Caption:</span>{' '}
              <span className="text-white/85 whitespace-pre-line">
                {item.caption || 'Nyusul'}
              </span>
            </p>
          </div>
        </div>

        {item.catatanKominfo && !canManageStatus && (
          <div className="rounded-xl border border-navy-400/30 bg-navy-600/15 p-3 text-xs text-navy-200">
            <b>Catatan / Link dari Kominfo:</b> {item.catatanKominfo}
          </div>
        )}

        {/* Kontrol Status Khusus Dashboard Kominfo */}
        {canManageStatus && (
          <div className="pt-2 border-t border-white/10 space-y-2.5">
            <Field label="Catatan / Link Hasil Desain (opsional)">
              <input
                className="input"
                placeholder="Tulis catatan progres atau link Drive hasil desain..."
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleStatus('Diajukan')}
                className="btn-ghost text-xs !px-2"
              >
                <Clock size={14} />
                Diajukan
              </button>
              <button
                type="button"
                onClick={() => handleStatus('Diproses')}
                className="btn text-xs !px-2"
              >
                <Loader size={14} />
                Diproses
              </button>
              <button
                type="button"
                onClick={() => handleStatus('Selesai')}
                className="btn-crimson text-xs !px-2"
              >
                <CheckCircle2 size={14} />
                Selesai
              </button>
            </div>
          </div>
        )}

        {editing && (
          <div className="pt-3 border-t border-white/10 space-y-2">
            <Field label="Nama Kegiatan">
              <input
                className="input"
                value={editForm.namaKegiatan}
                onChange={(e) =>
                  setEditForm({ ...editForm, namaKegiatan: e.target.value })
                }
              />
            </Field>
            <Field label="Tema / Judul">
              <input
                className="input"
                value={editForm.temaJudul}
                onChange={(e) =>
                  setEditForm({ ...editForm, temaJudul: e.target.value })
                }
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Timeline">
                <input
                  className="input"
                  value={editForm.timeline}
                  onChange={(e) =>
                    setEditForm({ ...editForm, timeline: e.target.value })
                  }
                />
              </Field>
              <Field label="Lokasi">
                <input
                  className="input"
                  value={editForm.lokasi}
                  onChange={(e) =>
                    setEditForm({ ...editForm, lokasi: e.target.value })
                  }
                />
              </Field>
            </div>
            <Field label="Detail Kegiatan">
              <textarea
                className="input"
                rows={2}
                value={editForm.detailKegiatan}
                onChange={(e) =>
                  setEditForm({ ...editForm, detailKegiatan: e.target.value })
                }
              />
            </Field>
            <Field label="Caption">
              <textarea
                className="input"
                rows={2}
                value={editForm.caption}
                onChange={(e) =>
                  setEditForm({ ...editForm, caption: e.target.value })
                }
              />
            </Field>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-ghost flex-1 text-xs"
                onClick={() => setEditing(false)}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingEdit}
                className="btn flex-1 text-xs"
                onClick={async () => {
                  setSavingEdit(true)
                  try {
                    await store.updatePoster(item.id, editForm, user!.nama)
                    notify('Request desain berhasil diperbarui', 'success')
                    setEditing(false)
                  } catch {
                    // handled by store
                  } finally {
                    setSavingEdit(false)
                  }
                }}
              >
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        )}

        {canEditOrDelete && !editing && (
          <div className="pt-2 border-t border-white/10 flex gap-2">
            <button
              type="button"
              className="btn-ghost flex-1 text-xs"
              onClick={() => {
                setEditForm({
                  namaKegiatan: item.namaKegiatan,
                  temaJudul: item.temaJudul,
                  timeline: item.timeline,
                  lokasi: item.lokasi,
                  detailKegiatan: item.detailKegiatan,
                  caption: item.caption || 'Nyusul',
                })
                setEditing(true)
              }}
            >
              <Pencil size={14} />
              Edit Request
            </button>
            <button
              type="button"
              className="btn-ghost !text-maroon-300 text-xs"
              onClick={async () => {
                if (!window.confirm(`Hapus request desain "${item.namaKegiatan}"?`))
                  return
                try {
                  await store.deletePoster(item.id, user!.nama)
                  notify('Request desain berhasil dihapus', 'success')
                  onClose()
                } catch {
                  // handled by store
                }
              }}
            >
              <Trash2 size={14} />
              Hapus
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}
