import { useState, type ChangeEvent } from 'react'
import { Film } from 'lucide-react'
import { Field, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { api } from '../../services/api'
import type { UndanganStatus } from '../../types'

interface UndanganFormModalProps {
  onClose: () => void
}

const MIN_VIDEO_SEC = 7
const MAX_VIDEO_SEC = 15
const MAX_VIDEO_BYTES = 25 * 1024 * 1024

function readVideoDuration(file: File): Promise<{ url: string; duration: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      resolve({ url, duration: video.duration })
    }
    video.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('File video tidak dapat dibaca. Gunakan format MP4/WebM.'))
    }
    video.src = url
  })
}

export function UndanganFormModal({ onClose }: UndanganFormModalProps) {
  const store = useStore()
  const { user } = useAuth()
  const { notify } = useToast()

  const [form, setForm] = useState({
    namaAcara: '',
    penyelenggara: '',
    tgl: new Date().toISOString().slice(0, 10),
    waktu: '',
    tempat: '',
    perwakilan: user!.nama,
    status: 'Hadir' as UndanganStatus,
    catatan: '',
  })
  const [video, setVideo] = useState<{
    file: File
    previewUrl: string
    name: string
    duration: number
  } | null>(null)
  const [videoErr, setVideoErr] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [uploading, setUploading] = useState(false)

  const updateField =
    (key: keyof typeof form) =>
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleVideoPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setVideoErr('')

    if (file.size > MAX_VIDEO_BYTES) {
      setVideo(null)
      setVideoErr('Ukuran video maksimal 25 MB.')
      return
    }

    try {
      const { url, duration } = await readVideoDuration(file)
      const rounded = Math.round(duration * 10) / 10
      if (duration < MIN_VIDEO_SEC || duration > MAX_VIDEO_SEC) {
        URL.revokeObjectURL(url)
        setVideo(null)
        setVideoErr(
          `Durasi video ${rounded} detik. Video dokumentasi harus minimal ${MIN_VIDEO_SEC} detik dan maksimal ${MAX_VIDEO_SEC} detik.`,
        )
        return
      }
      setVideo({ file, previewUrl: url, name: file.name, duration: rounded })
    } catch (err) {
      setVideo(null)
      setVideoErr(
        err instanceof Error ? err.message : 'Gagal membaca file video.',
      )
    }
  }

  const handleSubmit = async () => {
    const nextErrors: Record<string, string> = {}
    if (!form.namaAcara.trim()) nextErrors.namaAcara = 'Nama acara wajib diisi'
    if (!form.penyelenggara.trim())
      nextErrors.penyelenggara = 'Pengundang / instansi wajib diisi'
    if (!form.tgl) nextErrors.tgl = 'Tanggal wajib diisi'
    if (!form.tempat.trim()) nextErrors.tempat = 'Lokasi acara wajib diisi'
    if (!form.perwakilan.trim())
      nextErrors.perwakilan = 'Nama perwakilan IMMAPA wajib diisi'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0 || videoErr) return

    setUploading(true)
    try {
      let dokumentasiUrl = ''
      if (video) {
        const uploaded = await api.uploadFile(video.file)
        dokumentasiUrl = uploaded.fileUrl
      }

      await store.addUndangan(
        {
          namaAcara: form.namaAcara.trim(),
          penyelenggara: form.penyelenggara.trim(),
          tgl: form.tgl,
          waktu: form.waktu.trim(),
          tempat: form.tempat.trim(),
          perwakilan: form.perwakilan.trim(),
          status: form.status,
          catatan: form.catatan.trim(),
          dokumentasi: dokumentasiUrl,
          videoDurasi: video ? Math.round(video.duration) : undefined,
          publikasiIg: false,
        },
        user!.nama,
      )

      notify(
        `Undangan "${form.namaAcara}" dicatat & otomatis diteruskan ke Kominfo untuk publikasi IG!`,
        'success',
      )
      onClose()
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal mengunggah video undangan'
      setVideoErr(msg)
      notify(msg, 'error')
    } finally {
      setUploading(false)
    }
  }

  return (
    <Modal title="Catat Undangan Eksternal" onClose={onClose}>
      <p className="text-xs text-white/60 mb-3">
        Data &amp; video dokumentasi undangan akan otomatis masuk ke dashboard{' '}
        <b>Kominfo</b> untuk dipublikasikan ke <b>Instagram IMMAPA</b>.
      </p>

      <Field label="Nama Acara / Undangan" err={errors.namaAcara}>
        <input
          className="input"
          placeholder="Contoh: Dies Natalis UKM / Rapat Koordinasi BEM"
          value={form.namaAcara}
          onChange={updateField('namaAcara')}
        />
      </Field>

      <Field label="Pengundang / Instansi" err={errors.penyelenggara}>
        <input
          className="input"
          placeholder="Contoh: BEM Telkom University / Paguyuban Daerah"
          value={form.penyelenggara}
          onChange={updateField('penyelenggara')}
        />
      </Field>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Tanggal" err={errors.tgl}>
          <input
            type="date"
            className="input num"
            value={form.tgl}
            onChange={updateField('tgl')}
          />
        </Field>

        <Field label="Waktu (opsional)">
          <input
            className="input"
            placeholder="Contoh: 09.00 – 12.00 WIB"
            value={form.waktu}
            onChange={updateField('waktu')}
          />
        </Field>
      </div>

      <Field label="Lokasi / Tempat" err={errors.tempat}>
        <input
          className="input"
          placeholder="Contoh: Auditorium Gedung Damar / Luar Kampus"
          value={form.tempat}
          onChange={updateField('tempat')}
        />
      </Field>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Perwakilan IMMAPA yang Hadir" err={errors.perwakilan}>
          <input
            className="input"
            placeholder="Nama perwakilan yang menghadiri"
            value={form.perwakilan}
            onChange={updateField('perwakilan')}
          />
        </Field>

        <Field label="Status Kehadiran">
          <select
            className="input"
            value={form.status}
            onChange={updateField('status')}
          >
            <option value="Hadir">Hadir</option>
            <option value="Akan Dihadiri">Akan Dihadiri</option>
            <option value="Tidak Hadir">Tidak Hadir</option>
          </select>
        </Field>
      </div>

      <Field label="Catatan / Ringkasan Hasil (opsional)">
        <textarea
          className="input"
          rows={2}
          placeholder="Poin penting, relasi, atau caption singkat untuk IG..."
          value={form.catatan}
          onChange={updateField('catatan')}
        />
      </Field>

      <Field label="Video Dokumentasi (Minimal 7 detik · Maksimal 15 detik)" err={videoErr}>
        <p className="text-[11px] text-navy-200/80 mb-1.5 flex items-center gap-1.5">
          <Film size={13} className="text-maroon-300 shrink-0" />
          Note: Video berdurasi <b>7–15 detik</b> (MP4/WebM) untuk dipublikasikan
          Kominfo ke IG IMMAPA.
        </p>
        <input
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/*"
          className="input pt-2"
          onChange={handleVideoPick}
        />
      </Field>

      {video && (
        <div className="mb-3 space-y-1.5">
          <video
            src={video.previewUrl}
            controls
            className="w-full max-h-52 rounded-xl border border-white/15 bg-black"
          />
          <p className="text-xs text-emerald-300 num">
            ✔ {video.name} · Durasi {video.duration} detik (sesuai ketentuan 7–15
            detik)
          </p>
        </div>
      )}

      <button
        disabled={uploading}
        className="btn-crimson w-full mt-2"
        onClick={handleSubmit}
      >
        {uploading
          ? 'Mengunggah Video & Menyimpan...'
          : 'Simpan & Teruskan ke Kominfo'}
      </button>
    </Modal>
  )
}
