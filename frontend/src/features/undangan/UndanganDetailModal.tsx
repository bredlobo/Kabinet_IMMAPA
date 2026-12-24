import { useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Instagram,
  MapPin,
  Pencil,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react'
import { AuthVideo } from '../../components/common/AuthFile'
import { Badge, Field, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { api } from '../../services/api'
import type { UndanganStatus } from '../../types'

interface UndanganDetailModalProps {
  id: string
  isKominfoView?: boolean
  onClose: () => void
}

export function UndanganDetailModal({
  id,
  isKominfoView = false,
  onClose,
}: UndanganDetailModalProps) {
  const store = useStore()
  const { user, readOnly } = useAuth()
  const { notify } = useToast()

  const item = store.undangans.find((u) => u.id === id)
  const [catatan, setCatatan] = useState(item?.catatan || '')
  const [editing, setEditing] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editForm, setEditForm] = useState({
    namaAcara: item?.namaAcara || '',
    penyelenggara: item?.penyelenggara || '',
    tgl: item?.tgl || '',
    waktu: item?.waktu || '',
    tempat: item?.tempat || '',
    perwakilan: item?.perwakilan || '',
    catatan: item?.catatan || '',
  })

  if (!item) return null

  const canManageEksternal = Boolean(
    !isKominfoView &&
      !readOnly &&
      user?.memberships.some(
        (m) => m.unitId === '*' || m.unitId === 'eksternal',
      ),
  )

  const canManageKominfo = Boolean(
    isKominfoView &&
      !readOnly &&
      user?.memberships.some(
        (m) => m.unitId === '*' || m.unitId === 'kominfo',
      ),
  )

  const handleStatus = (status: UndanganStatus) => {
    store.setUndanganStatus(item.id, status, user!.nama, catatan.trim())
    notify(`Status undangan diperbarui ke ${status}`, 'success')
  }

  return (
    <Modal
      title={
        isKominfoView
          ? 'Publikasi IG — Undangan Eksternal'
          : 'Detail Undangan Eksternal'
      }
      onClose={onClose}
    >
      <div className="space-y-3.5 text-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-head font-bold text-base text-white">
              {item.namaAcara}
            </p>
            <p className="text-xs text-navy-200 mt-0.5">
              Pengundang: <b>{item.penyelenggara}</b>
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge
              className={
                item.status === 'Hadir'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shrink-0'
                  : item.status === 'Tidak Hadir'
                    ? 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40 shrink-0'
                    : 'bg-navy-600/30 text-navy-200 border border-navy-400/40 shrink-0'
              }
            >
              {item.status}
            </Badge>
            <Badge
              className={
                item.publikasiIg
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 text-[11px]'
                  : 'bg-maroon-500/15 text-maroon-300 border border-maroon-300/30 text-[11px]'
              }
            >
              <Instagram size={11} />
              {item.publikasiIg ? 'Sudah di IG' : 'Belum di IG'}
            </Badge>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 space-y-2 text-xs sm:text-sm">
          <p className="flex items-center gap-2 text-white/85">
            <CalendarDays size={14} className="text-navy-400 shrink-0" />
            <span className="num">{item.tgl}</span>
            {item.waktu && <span className="text-white/60">· {item.waktu}</span>}
          </p>
          <p className="flex items-center gap-2 text-white/85">
            <MapPin size={14} className="text-maroon-300 shrink-0" />
            <span>{item.tempat}</span>
          </p>
          <p className="flex items-center gap-2 text-white/85">
            <Users size={14} className="text-navy-400 shrink-0" />
            <span>
              Perwakilan: <b className="text-white">{item.perwakilan}</b>
            </span>
          </p>
          {item.catatan && !canManageEksternal && (
            <p className="pt-2 border-t border-white/10 text-white/80 whitespace-pre-line">
              <span className="text-white/50">Catatan:</span> {item.catatan}
            </p>
          )}
        </div>

        {/* Video Dokumentasi (7-15 detik) + Download Terautentikasi untuk Kominfo */}
        {item.dokumentasi ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-white/60">
                Video Dokumentasi
                {item.videoDurasi ? ` (${item.videoDurasi} detik)` : ' (7–15 detik)'}
              </p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api.downloadAuthenticatedFile(
                      item.dokumentasi,
                      `dokumentasi-${item.namaAcara.replace(/\s+/g, '-').toLowerCase()}.mp4`,
                    )
                  } catch (err) {
                    notify(
                      err instanceof Error
                        ? err.message
                        : 'Gagal mengunduh video',
                      'error',
                    )
                  }
                }}
                className="btn-ghost !min-h-[32px] !px-2.5 text-xs"
              >
                <Download size={13} />
                Download Video
              </button>
            </div>
            <AuthVideo
              src={item.dokumentasi}
              className="w-full max-h-64 rounded-xl border border-white/15 bg-black"
            />
          </div>
        ) : (
          <p className="text-xs text-white/45 italic">
            Belum ada video dokumentasi (7–15 detik) yang diunggah.
          </p>
        )}

        {/* Aksi Kominfo: Tandai Publikasi IG IMMAPA */}
        {canManageKominfo && (
          <div className="pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                store.toggleUndanganPublikasiIg(item.id, user!.nama)
                notify(
                  item.publikasiIg
                    ? 'Status publikasi IG dikembalikan ke Belum Dipublikasi'
                    : 'Ditandai sudah dipublikasikan ke IG IMMAPA!',
                  'success',
                )
              }}
              className={item.publikasiIg ? 'btn-ghost w-full' : 'btn-crimson w-full'}
            >
              <Instagram size={16} />
              {item.publikasiIg
                ? 'Batalkan Tanda Publikasi IG'
                : 'Tandai Sudah Dipublikasikan ke IG IMMAPA'}
            </button>
          </div>
        )}

        {/* Aksi Eksternal: Ubah Status Kehadiran */}
        {canManageEksternal && (
          <div className="pt-2 border-t border-white/10 space-y-2.5">
            <Field label="Catatan / Ringkasan Kehadiran">
              <textarea
                className="input"
                rows={2}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Tambahkan catatan hasil kehadiran..."
              />
            </Field>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleStatus('Akan Dihadiri')}
                className="btn-ghost text-xs !px-2"
              >
                <Clock size={14} />
                Akan Hadir
              </button>
              <button
                type="button"
                onClick={() => handleStatus('Hadir')}
                className="btn text-xs !px-2"
              >
                <CheckCircle2 size={14} />
                Hadir
              </button>
              <button
                type="button"
                onClick={() => handleStatus('Tidak Hadir')}
                className="btn-danger text-xs !px-2"
              >
                <XCircle size={14} />
                Tidak Hadir
              </button>
            </div>

            {editing ? (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <Field label="Nama Acara">
                  <input
                    className="input"
                    value={editForm.namaAcara}
                    onChange={(e) =>
                      setEditForm({ ...editForm, namaAcara: e.target.value })
                    }
                  />
                </Field>
                <Field label="Penyelenggara">
                  <input
                    className="input"
                    value={editForm.penyelenggara}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        penyelenggara: e.target.value,
                      })
                    }
                  />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Tanggal">
                    <input
                      type="date"
                      className="input"
                      value={editForm.tgl}
                      onChange={(e) =>
                        setEditForm({ ...editForm, tgl: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Waktu">
                    <input
                      className="input"
                      value={editForm.waktu}
                      onChange={(e) =>
                        setEditForm({ ...editForm, waktu: e.target.value })
                      }
                    />
                  </Field>
                </div>
                <Field label="Tempat">
                  <input
                    className="input"
                    value={editForm.tempat}
                    onChange={(e) =>
                      setEditForm({ ...editForm, tempat: e.target.value })
                    }
                  />
                </Field>
                <Field label="Perwakilan">
                  <input
                    className="input"
                    value={editForm.perwakilan}
                    onChange={(e) =>
                      setEditForm({ ...editForm, perwakilan: e.target.value })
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
                        await store.updateUndangan(
                          item.id,
                          editForm,
                          user!.nama,
                        )
                        notify('Catatan undangan berhasil diperbarui', 'success')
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
            ) : (
              <div className="pt-2 border-t border-white/10 flex gap-2">
                <button
                  type="button"
                  className="btn-ghost flex-1 text-xs"
                  onClick={() => {
                    setEditForm({
                      namaAcara: item.namaAcara,
                      penyelenggara: item.penyelenggara,
                      tgl: item.tgl,
                      waktu: item.waktu,
                      tempat: item.tempat,
                      perwakilan: item.perwakilan,
                      catatan: item.catatan,
                    })
                    setEditing(true)
                  }}
                >
                  <Pencil size={14} />
                  Edit Undangan
                </button>
                <button
                  type="button"
                  className="btn-ghost !text-maroon-300 text-xs"
                  onClick={async () => {
                    if (!window.confirm(`Hapus catatan undangan "${item.namaAcara}"?`))
                      return
                    try {
                      await store.deleteUndangan(item.id, user!.nama)
                      notify('Catatan undangan berhasil dihapus', 'success')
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
        )}
      </div>
    </Modal>
  )
}
