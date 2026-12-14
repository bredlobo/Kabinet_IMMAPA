import { useState, type ChangeEvent } from 'react'
import { FileText, FileUp } from 'lucide-react'
import { Field, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { units } from '../../data/mock'

interface SuratFormModalProps {
  unitId?: string
  onClose: () => void
}

interface SuratFormErrors {
  jenis?: string
  perihal?: string
  tujuan?: string
  file?: string
}

export function SuratFormModal({ unitId, onClose }: SuratFormModalProps) {
  const store = useStore()
  const { user } = useAuth()
  const { notify } = useToast()

  const isScopedRole = Boolean(
    user?.memberships.every(
      (m) => m.role === 'DIVISI' || m.role === 'CENDRAWAKU',
    ),
  )
  const allowedUnits = isScopedRole
    ? units.filter((u) => user!.memberships.some((m) => m.unitId === u.id))
    : units

  const [form, setForm] = useState({
    jenis: '',
    perihal: '',
    unitId: allowedUnits.some((u) => u.id === unitId)
      ? unitId!
      : allowedUnits[0]?.id || 'internal',
    tujuan: '',
    ket: '',
  })
  const [uploadedFile, setUploadedFile] = useState<{
    name: string
    url: string
  } | null>(null)
  const [errors, setErrors] = useState<SuratFormErrors>({})

  const updateField =
    (key: keyof typeof form) =>
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadedFile({
      name: file.name,
      url: URL.createObjectURL(file),
    })
  }

  const handleSubmit = () => {
    const nextErrors: SuratFormErrors = {}
    if (!form.jenis.trim()) nextErrors.jenis = 'Jenis surat wajib diisi'
    if (!form.perihal.trim()) nextErrors.perihal = 'Perihal wajib diisi'
    if (!form.tujuan.trim()) nextErrors.tujuan = 'Tujuan wajib diisi'
    if (!uploadedFile) nextErrors.file = 'File surat wajib diunggah'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0 || !uploadedFile) return

    store.addSurat(
      {
        ...form,
        jenis: form.jenis.trim(),
        fileName: uploadedFile.name,
        fileUrl: uploadedFile.url,
        revisiKe: 0,
      },
      user!.nama,
    )

    notify(
      'Surat berhasil diunggah & masuk ke dashboard Sekretaris untuk dicek.',
      'success',
    )
    onClose()
  }

  return (
    <Modal title="Upload & Ajukan Surat" onClose={onClose}>
      <p className="text-xs text-white/60 mb-3">
        Surat yang diunggah akan langsung masuk ke dashboard <b>Sekretaris</b>{' '}
        untuk diperiksa. Nomor surat terbit otomatis saat disetujui.
      </p>

      <Field label="Jenis Surat (bisa pilih atau ketik sendiri)" err={errors.jenis}>
        <input
          list="jenis-surat-suggestions"
          className="input"
          placeholder="Contoh: Proposal, LPJ, TAK, Surat Peminjaman, Dispensasi..."
          value={form.jenis}
          onChange={updateField('jenis')}
        />
        <datalist id="jenis-surat-suggestions">
          {store.jenisSurat
            .filter((item) => item.aktif)
            .map((item) => (
              <option key={item.nama} value={item.nama} />
            ))}
        </datalist>
      </Field>

      <Field label="Perihal" err={errors.perihal}>
        <input
          className="input"
          placeholder="Contoh: Peminjaman Aula Charity I"
          value={form.perihal}
          onChange={updateField('perihal')}
        />
      </Field>

      <Field label="Unit / Divisi Pengaju">
        <select
          className="input"
          value={form.unitId}
          disabled={allowedUnits.length === 1}
          onChange={updateField('unitId')}
        >
          {allowedUnits.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.nama}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Tujuan" err={errors.tujuan}>
        <input
          className="input"
          placeholder="Contoh: Kemahasiswaan Telkom University"
          value={form.tujuan}
          onChange={updateField('tujuan')}
        />
      </Field>

      <Field label="File Surat (.pdf / .doc / .docx)" err={errors.file}>
        <label className="btn-ghost w-full justify-start border-dashed border-navy-400/45">
          <FileUp size={17} className="text-navy-400 shrink-0" />
          <span className="truncate">
            {uploadedFile ? uploadedFile.name : 'Pilih file surat untuk diunggah'}
          </span>
          <input
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            onChange={handleFilePick}
          />
        </label>
        {uploadedFile && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-emerald-300">
            <FileText size={13} />
            Siap diunggah: <span className="num">{uploadedFile.name}</span>
          </p>
        )}
      </Field>

      <Field label="Keterangan (opsional)">
        <textarea
          className="input"
          rows={2}
          value={form.ket}
          onChange={updateField('ket')}
        />
      </Field>

      <button className="btn-crimson w-full mt-2" onClick={handleSubmit}>
        Upload &amp; Ajukan ke Sekretaris
      </button>
    </Modal>
  )
}
