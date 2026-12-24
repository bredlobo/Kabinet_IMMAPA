import { useState, type ChangeEvent } from 'react'
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  FileUp,
  RefreshCw,
} from 'lucide-react'
import { Badge, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { units } from '../../data/mock'
import { api } from '../../services/api'

interface SuratDivisiModalProps {
  id: string
  onClose: () => void
}

export function SuratDivisiModal({ id, onClose }: SuratDivisiModalProps) {
  const store = useStore()
  const { can, user, readOnly } = useAuth()
  const { notify } = useToast()

  const surat = store.surat.find((item) => item.id === id)

  const [copied, setCopied] = useState(false)
  const [replacementFile, setReplacementFile] = useState<File | null>(null)
  const [replaceErr, setReplaceErr] = useState('')
  const [uploading, setUploading] = useState(false)
  const [downloading, setDownloading] = useState(false)

  if (!surat) return null

  const canSubmit = can('surat.submit', surat.unitId)
  const unitName =
    units.find((u) => u.id === surat.unitId)?.nama ?? surat.unitId

  const handleDownload = async () => {
    const filename = surat.fileName || surat.pdf || `${surat.perihal}.txt`
    if (surat.fileUrl) {
      setDownloading(true)
      try {
        await api.downloadAuthenticatedFile(surat.fileUrl, filename)
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Gagal mengunduh file surat',
          'error',
        )
      } finally {
        setDownloading(false)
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

  const handleReplacementPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setReplaceErr('')
    setReplacementFile(file)
  }

  const handleReplaceAndResubmit = async () => {
    if (!replacementFile) {
      setReplaceErr(
        'Pilih file revisi baru terlebih dahulu untuk mengganti file lama.',
      )
      return
    }
    setUploading(true)
    setReplaceErr('')
    try {
      const uploaded = await api.uploadFile(replacementFile)
      await store.replaceSuratFileAndResubmit(
        surat.id,
        uploaded.fileName,
        uploaded.fileUrl,
        user!.nama,
      )
      setReplacementFile(null)
      notify(
        'File surat berhasil diganti & diajukan kembali ke Sekretaris (status: Direview).',
        'success',
      )
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal mengunggah file revisi'
      setReplaceErr(msg)
      notify(msg, 'error')
    } finally {
      setUploading(false)
    }
  }

  return (
    <Modal title="Detail Surat Divisi" onClose={onClose}>
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-head font-bold text-base text-white">
              {surat.perihal}
            </p>
            <p className="text-xs text-white/60 mt-0.5">
              {surat.jenis} · Tujuan: {surat.tujuan}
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
            {surat.status}
          </Badge>
        </div>

        {/* File Surat yang Diunggah Divisi */}
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText size={18} className="text-navy-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-white/50">File Surat Terunggah</p>
              <p className="text-xs sm:text-sm font-semibold text-white truncate num">
                {surat.fileName || surat.pdf || 'Belum ada file terlampir'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownload}
            className="btn-ghost !min-h-[34px] !px-2.5 text-xs shrink-0"
          >
            <Download size={13} />
            {downloading ? 'Mengunduh...' : 'Download'}
          </button>
        </div>

        {/* Nomor Surat (jika sudah selesai / diterbitkan) */}
        {surat.nomor && (
          <div className="bg-white/[0.05] border border-white/10 rounded-xl p-2.5 flex items-center gap-2">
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
          </div>
        )}

        {/* Status Direview: Info sedang dicek Sekretaris */}
        {surat.status === 'Direview' && (
          <div className="rounded-xl border border-navy-400/30 bg-navy-600/15 p-3 text-xs text-navy-200 flex items-center gap-2">
            <Clock size={16} className="shrink-0 text-navy-400" />
            <span>
              Surat sedang <b>Direview</b> oleh Sekretaris Umum. Tunggu hasil
              pemeriksaan atau catatan revisi.
            </span>
          </div>
        )}

        {/* Status Selesai */}
        {surat.status === 'Selesai' && (
          <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>
              Surat telah dinyatakan <b>Selesai</b> oleh Sekretaris Umum dan
              tersimpan sebagai arsip di dashboard <b>{unitName}</b> &amp;{' '}
              <b>Sekretaris</b>.
            </span>
          </div>
        )}

        {/* Status Revisi: Catatan Sekretaris + Ganti File */}
        {surat.status === 'Revisi' && (
          <div className="rounded-xl border border-maroon-300/40 bg-maroon-500/15 p-3.5 space-y-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-maroon-300">
                Catatan Revisi dari Sekretaris
              </p>
              <p className="text-sm text-white mt-1">
                {surat.catatan || 'Harap perbaiki file surat.'}
              </p>
            </div>

            {canSubmit && !readOnly && (
              <div className="pt-2 border-t border-maroon-300/25 space-y-2">
                <p className="text-xs text-white/75">
                  Upload file revisi baru untuk <b>mengganti file lama</b>{' '}
                  (tidak membuat surat baru/menumpuk), lalu ajukan kembali:
                </p>

                <label className="btn-ghost w-full justify-start border-dashed border-maroon-300/50">
                  <FileUp size={16} className="text-maroon-300 shrink-0" />
                  <span className="truncate">
                    {replacementFile
                      ? replacementFile.name
                      : 'Pilih file revisi pengganti (.pdf / .docx)'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="sr-only"
                    onChange={handleReplacementPick}
                  />
                </label>

                {replaceErr && (
                  <p role="alert" className="text-xs text-maroon-300 font-medium">
                    {replaceErr}
                  </p>
                )}

                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleReplaceAndResubmit}
                  className="btn-crimson w-full"
                >
                  <RefreshCw size={16} className={uploading ? 'animate-spin' : ''} />
                  {uploading ? 'Mengunggah File Revisi...' : 'Ganti File & Ajukan Kembali'}
                </button>
              </div>
            )}
          </div>
        )}

        {surat.catatan && surat.status !== 'Revisi' && (
          <p className="text-xs text-white/60 bg-white/[0.04] rounded-xl p-2.5 border border-white/10">
            Catatan revisi sebelumnya: {surat.catatan}
          </p>
        )}
      </div>
    </Modal>
  )
}
