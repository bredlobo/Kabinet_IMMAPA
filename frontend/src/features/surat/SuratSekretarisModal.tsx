import { useState } from 'react'
import {
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Pencil,
} from 'lucide-react'
import { Badge, Field, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { units } from '../../data/mock'
import { api } from '../../services/api'
import type { Surat, SuratStatus } from '../../types'

interface SuratSekretarisModalProps {
  id: string
  onClose: () => void
}

export function SuratSekretarisModal({
  id,
  onClose,
}: SuratSekretarisModalProps) {
  const store = useStore()
  const { can, user, readOnly } = useAuth()
  const { notify } = useToast()

  const surat = store.surat.find((item) => item.id === id)

  const [catatan, setCatatan] = useState('')
  const [error, setError] = useState('')
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [copied, setCopied] = useState(false)
  const [editingNomor, setEditingNomor] = useState(false)
  const [draftNomor, setDraftNomor] = useState(surat?.nomor || '')

  if (!surat) return null

  const actor = user!.nama
  const isSekum = can('sekum')
  const unitName =
    units.find((u) => u.id === surat.unitId)?.nama ?? surat.unitId

  const displayStatus =
    surat.status === 'Direview' ? 'Perlu Dicek' : surat.status

  const transitionTo = async (
    status: SuratStatus,
    extra: Partial<Surat> = {},
  ) => {
    try {
      await store.setSuratStatus(id, status, actor, extra)
      notify(`Status surat diubah menjadi ${status}`, 'success')
    } catch {
      // Error sudah ditampilkan oleh StoreContext
    }
  }

  const handleDownload = async () => {
    const filename = surat.fileName || surat.pdf || `${surat.perihal}.txt`
    if (surat.fileUrl) {
      try {
        await api.downloadAuthenticatedFile(surat.fileUrl, filename)
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Gagal mengunduh file surat',
          'error',
        )
      }
      return
    }
    const content = `SURAT IMMAPA\nPerihal: ${surat.perihal}\nJenis: ${surat.jenis}\nDivisi: ${unitName}\nTujuan: ${surat.tujuan}\nStatus: ${surat.status}\nNomor: ${surat.nomor || '-'}`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleSaveNomor = () => {
    if (!draftNomor.trim()) return
    store.updateSuratNomor(surat.id, draftNomor, actor)
    setEditingNomor(false)
    notify(`No. Surat diperbarui ke ${draftNomor.trim()}`, 'success')
  }

  return (
    <Modal title="Pemeriksaan Surat (Sekretaris)" onClose={onClose}>
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-head font-bold text-base text-white">
              {surat.perihal}
            </p>
            <p className="text-xs text-white/60 mt-0.5">
              {surat.jenis} · Divisi <b className="text-navy-200">{unitName}</b>{' '}
              · Tujuan: {surat.tujuan}
            </p>
            <p className="text-[11px] text-white/45 mt-0.5">
              Pengaju: {surat.by} · {surat.tgl}
              {surat.revisiKe ? ` · Revisi ke-${surat.revisiKe}` : ''}
            </p>
          </div>

          <Badge
            className={
              surat.status === 'Revisi' || surat.status === 'Batal'
                ? 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40 shrink-0'
                : surat.status === 'Selesai'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shrink-0'
                  : 'bg-navy-600/30 text-navy-200 border border-navy-400/40 shrink-0'
            }
          >
            {displayStatus}
          </Badge>
        </div>

        {/* File Surat Masuk + Download */}
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText size={18} className="text-navy-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-white/50">File Surat Masuk</p>
              <p className="text-xs sm:text-sm font-semibold text-white truncate num">
                {surat.fileName || surat.pdf || 'Belum ada file terlampir'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-ghost !min-h-[34px] !px-2.5 text-xs shrink-0"
          >
            <Download size={13} />
            Download
          </button>
        </div>

        {/* Nomor Surat (bisa diubah oleh Sekum/Ketua/Wakil) */}
        {surat.nomor && (
          <div className="bg-white/[0.05] border border-white/10 rounded-xl p-2.5">
            {editingNomor && isSekum && !readOnly ? (
              <div className="flex items-center gap-2">
                <input
                  className="input num !min-h-[36px] flex-1 font-bold"
                  value={draftNomor}
                  onChange={(e) => setDraftNomor(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleSaveNomor}
                  className="btn !min-h-[36px] !px-3 text-xs"
                >
                  <Check size={14} />
                  Simpan
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="num font-bold break-all flex-1 text-white">
                  {surat.nomor}
                </span>
                <button
                  className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
                  onClick={() => {
                    navigator.clipboard?.writeText(surat.nomor!)
                    setCopied(true)
                  }}
                >
                  <Copy size={13} />
                  {copied ? 'Tersalin' : 'Salin'}
                </button>
                {isSekum && !readOnly && (
                  <button
                    className="btn-ghost !min-h-[34px] !px-2.5 text-xs border-maroon-300/35 text-maroon-300"
                    onClick={() => {
                      setDraftNomor(surat.nomor!)
                      setEditingNomor(true)
                    }}
                  >
                    <Pencil size={13} />
                    Ubah No
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Status Revisi: Hanya info menunggu divisi */}
        {surat.status === 'Revisi' && (
          <div className="rounded-xl border border-maroon-300/40 bg-maroon-500/15 p-3.5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-maroon-300">
              Catatan Revisi Terkirim
            </p>
            <p className="text-sm text-white">
              {surat.catatan || 'Harap perbaiki file surat.'}
            </p>
            <p className="text-xs text-white/60 pt-1.5 border-t border-maroon-300/25">
              Menunggu divisi <b>{unitName}</b> mengunggah file revisi pengganti
              di dashboard divisinya.
            </p>
          </div>
        )}

        {/* Status Selesai */}
        {surat.status === 'Selesai' && (
          <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>
              Surat telah dinyatakan <b>Selesai</b> dan tersimpan di dashboard{' '}
              <b>Sekretaris</b> &amp; <b>{unitName}</b>.
            </span>
          </div>
        )}

        {surat.catatan && surat.status !== 'Revisi' && (
          <p className="text-xs text-white/60 bg-white/[0.04] rounded-xl p-2.5 border border-white/10">
            Catatan revisi sebelumnya: {surat.catatan}
          </p>
        )}

        {/* Aksi Sekretaris saat status Perlu Dicek (Direview) */}
        {isSekum && !readOnly && surat.status === 'Direview' && (
          <div className="pt-2 border-t border-white/10 space-y-3">
            <button
              className="btn w-full"
              onClick={() => transitionTo('Selesai')}
            >
              <CheckCircle2 size={17} />
              Sudah Benar — Tandai Selesai
            </button>

            <div className="pt-2 border-t border-white/10 space-y-2">
              <Field
                label="Catatan Revisi (wajib jika dikembalikan ke divisi)"
                err={error}
              >
                <textarea
                  className="input"
                  rows={2}
                  placeholder="Tulis bagian yang harus diperbaiki oleh divisi..."
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                />
              </Field>

              <button
                className="btn-danger w-full"
                onClick={() => {
                  if (catatan.trim()) {
                    setError('')
                    transitionTo('Revisi', { catatan: catatan.trim() })
                  } else {
                    setError('Catatan revisi wajib diisi')
                  }
                }}
              >
                Ubah Status ke Revisi
              </button>
            </div>
          </div>
        )}

        {isSekum &&
          !readOnly &&
          surat.nomor &&
          surat.status !== 'Batal' &&
          surat.status !== 'Selesai' && (
            <>
              <button
                className="btn-danger w-full"
                onClick={() => setConfirmCancel(true)}
              >
                <Ban size={17} />
                Tandai Batal
              </button>

              {confirmCancel && (
                <div
                  role="alertdialog"
                  className="p-3 border border-maroon-300/50 bg-maroon-500/15 rounded-xl"
                >
                  <p className="text-maroon-300 font-semibold text-sm">
                    Surat bernomor tidak bisa dihapus. Yakin menandai batal?
                  </p>
                  <button
                    className="btn-danger mt-2"
                    onClick={() => {
                      transitionTo('Batal')
                      setConfirmCancel(false)
                    }}
                  >
                    Ya, batalkan
                  </button>
                </div>
              )}
            </>
          )}
      </div>
    </Modal>
  )
}
