import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Copy, Pencil } from 'lucide-react'
import { Field, Modal } from '../../components/ui'
import { ROMAN_MONTHS } from '../../constants/permissions'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'

export interface MomInitialData {
  tgl?: string
  tempat?: string
  unitId?: string
  rapatId?: string
}

interface MomFormModalProps {
  unitId?: string
  initialData: MomInitialData
  onClose: () => void
}

interface MomFormErrors {
  jenis?: string
  tgl?: string
  pembuat?: string
  nomor?: string
}

function buildDateSuffix(dateStr: string): string {
  const parsed = dateStr ? new Date(dateStr) : new Date()
  const safeDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed
  const romanMonth = ROMAN_MONTHS[safeDate.getMonth()]
  const year = safeDate.getFullYear()
  return `/MOM/IMMAPA/${romanMonth}/${year}`
}

export function MomFormModal({
  unitId,
  initialData,
  onClose,
}: MomFormModalProps) {
  const store = useStore()
  const { user } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const activeJenisList = store.jenisRapat.filter((j) => j.aktif)

  const canEditFullNomor = Boolean(
    user?.memberships.some((m) =>
      ['KETUA_WAKIL', 'WAKIL_KETUA', 'SEKJEN', 'SEKRETARIS_INTI'].includes(
        m.role,
      ),
    ),
  )

  const [jenis, setJenis] = useState(activeJenisList[0]?.nama || '__LAINNYA__')
  const [customJenis, setCustomJenis] = useState('')
  const [tgl, setTgl] = useState(
    initialData.tgl || new Date().toISOString().slice(0, 10),
  )
  const [pembuat, setPembuat] = useState(user!.nama)
  const nextMomPlaceholder = String(store.nomorMom).padStart(3, '0')
  const [noUrut, setNoUrut] = useState('')
  const [customMode, setCustomMode] = useState(false)
  const [customNomor, setCustomNomor] = useState('')
  const [errors, setErrors] = useState<MomFormErrors>({})
  const [saving, setSaving] = useState(false)

  const dateSuffix = buildDateSuffix(tgl)
  const finalNomor = customMode
    ? customNomor.trim()
    : `${noUrut.trim() || '___'}${dateSuffix}`

  const handleCopyNomor = () => {
    navigator.clipboard?.writeText(finalNomor)
    notify(`Nomor ${finalNomor} disalin`, 'info')
  }

  const handleSubmit = async () => {
    const finalJenis = jenis === '__LAINNYA__' ? customJenis.trim() : jenis
    const nextErrors: MomFormErrors = {}
    if (!finalJenis) {
      nextErrors.jenis =
        jenis === '__LAINNYA__'
          ? 'Tulis jenis rapat lainnya terlebih dahulu'
          : 'Jenis rapat wajib dipilih'
    }
    if (!tgl) nextErrors.tgl = 'Tanggal wajib diisi'
    if (!pembuat.trim()) nextErrors.pembuat = 'Nama pembuat wajib diisi'
    if (customMode) {
      if (!customNomor.trim()) nextErrors.nomor = 'Nomor surat wajib diisi'
    } else if (!noUrut.trim()) {
      nextErrors.nomor = 'Nomor urut wajib diisi secara manual (mis. 003)'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    try {
      const created = await store.addMom(
        {
          jenis: finalJenis,
          tgl,
          tempat: initialData.tempat || '',
          unitId: initialData.unitId || unitId || 'sekretaris',
          hadir: [],
          izin: [],
          tanpaKeterangan: [],
          agenda: `Rapat ${finalJenis}`,
          agendaItems: [''],
          bahas: '',
          putusan: '',
          tasks: [],
          by: pembuat.trim(),
          rapatId: initialData.rapatId || '',
          nomor: finalNomor,
        },
        pembuat.trim(),
      )

      notify(
        `MOM ${created.nomor} dibuat. Membuka halaman notulensi...`,
        'success',
      )
      onClose()
      navigate(`/app/mom/${created.id}`)
    } catch {
      // Error sudah ditampilkan oleh StoreContext; modal tetap terbuka
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Buat MOM" onClose={onClose}>
      <Field label="Jenis Rapat" err={errors.jenis}>
        <select
          className="input"
          value={jenis}
          onChange={(e) => setJenis(e.target.value)}
        >
          {activeJenisList.map((j) => (
            <option key={j.nama} value={j.nama}>
              {j.nama}
            </option>
          ))}
          <option value="__LAINNYA__">Lainnya (isi sendiri)</option>
        </select>
        {jenis === '__LAINNYA__' && (
          <input
            className="input mt-2"
            value={customJenis}
            onChange={(e) => setCustomJenis(e.target.value)}
            placeholder="Tulis jenis rapat lainnya (mis. Rapat Panitia, Evaluasi)..."
          />
        )}
      </Field>

      <Field label="Tanggal" err={errors.tgl}>
        <input
          type="date"
          className="input"
          value={tgl}
          onChange={(e) => setTgl(e.target.value)}
        />
      </Field>

      <Field label="Pembuat (Notulis)" err={errors.pembuat}>
        <input
          className="input"
          value={pembuat}
          onChange={(e) => setPembuat(e.target.value)}
          placeholder="Nama pembuat MOM"
        />
      </Field>

      <Field label="No. Surat" err={errors.nomor}>
        {!customMode ? (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <input
                className="input num w-24 shrink-0 text-center font-semibold"
                placeholder={nextMomPlaceholder}
                value={noUrut}
                onChange={(e) => setNoUrut(e.target.value)}
              />
              <div className="input num flex-1 flex items-center text-navy-200 bg-white/[0.04] overflow-x-auto whitespace-nowrap">
                {dateSuffix}
              </div>
              <button
                type="button"
                onClick={handleCopyNomor}
                aria-label="Salin nomor surat"
                className="btn-ghost shrink-0 !px-3"
              >
                <Copy size={15} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-white/55">
              <span>
                Kode bulan &amp; tahun otomatis diambil dari tanggal di atas.
              </span>
              {canEditFullNomor && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomNomor(`${noUrut.trim() || '001'}${dateSuffix}`)
                    setCustomMode(true)
                  }}
                  className="inline-flex items-center gap-1 text-maroon-300 hover:text-white font-semibold shrink-0"
                >
                  <Pencil size={12} />
                  Ubah format
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex gap-1.5">
              <input
                className="input num text-white"
                value={customNomor}
                onChange={(e) => setCustomNomor(e.target.value)}
                placeholder={`003${dateSuffix}`}
              />
              <button
                type="button"
                onClick={() => setCustomMode(false)}
                className="btn-ghost shrink-0 text-xs"
              >
                Standar
              </button>
            </div>
            <p className="text-[11px] text-maroon-300">
              Mode ubah bebas (khusus Ketua, Wakil, dan Sekretaris).
            </p>
          </div>
        )}
      </Field>

      <button
        disabled={saving}
        className="btn-crimson w-full mt-3"
        onClick={handleSubmit}
      >
        {saving ? 'Menyimpan...' : 'Buat & Buka Notulensi'}
      </button>
    </Modal>
  )
}
