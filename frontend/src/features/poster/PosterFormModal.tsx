import { useState, type ChangeEvent } from 'react'
import { Field, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { units } from '../../data/mock'

interface PosterFormModalProps {
  unitId?: string
  onClose: () => void
}

const DESAIN_OPTIONS = [
  'Poster Feed',
  'Story',
  'Banner',
  'Sertifikat',
  'Live Report',
  'Lainnya',
] as const

type DesainOption = (typeof DESAIN_OPTIONS)[number]

const DIVISI_UNITS = units.filter((u) => u.type === 'DIVISI' && u.id !== 'kominfo')

export function PosterFormModal({ unitId, onClose }: PosterFormModalProps) {
  const store = useStore()
  const { user } = useAuth()
  const { notify } = useToast()

  const isDivisiRole = Boolean(
    user?.memberships.every((m) => m.role === 'DIVISI'),
  )
  const allowedUnits = isDivisiRole
    ? DIVISI_UNITS.filter((u) => user!.memberships.some((m) => m.unitId === u.id))
    : DIVISI_UNITS

  const [form, setForm] = useState({
    unitId: allowedUnits.some((u) => u.id === unitId)
      ? unitId!
      : allowedUnits[0]?.id || 'internal',
    jabatan: '',
    namaLengkap: user!.nama,
    noTelp: '',
    namaKegiatan: '',
    detailKegiatan: '',
    jenisKegiatan: 'Dalam kampus' as 'Dalam kampus' | 'Luar kampus',
    timeline: '',
    lokasi: '',
    ukuranBanner: '',
    temaJudul: '',
    caption: '',
  })

  const [desain, setDesain] = useState<DesainOption>('Poster Feed')
  const [storyOrientasi, setStoryOrientasi] = useState<'Vertikal' | 'Horizontal'>(
    'Vertikal',
  )
  const [lainnya, setLainnya] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const updateField =
    (key: keyof typeof form) =>
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleSubmit = async () => {
    const nextErrors: Record<string, string> = {}
    if (!form.jabatan.trim()) nextErrors.jabatan = 'Jabatan wajib diisi'
    if (!form.namaLengkap.trim())
      nextErrors.namaLengkap = 'Nama lengkap wajib diisi'
    if (!form.noTelp.trim()) nextErrors.noTelp = 'No. telepon / WA wajib diisi'
    if (!form.namaKegiatan.trim())
      nextErrors.namaKegiatan = 'Nama kegiatan wajib diisi'
    if (!form.detailKegiatan.trim())
      nextErrors.detailKegiatan = 'Detail kegiatan wajib diisi'
    if (!form.timeline.trim()) nextErrors.timeline = 'Timeline wajib diisi'
    if (!form.lokasi.trim()) nextErrors.lokasi = 'Lokasi wajib diisi'
    if (desain === 'Banner' && !form.ukuranBanner.trim())
      nextErrors.ukuranBanner = 'Ukuran banner wajib diisi'
    if (desain === 'Lainnya' && !lainnya.trim())
      nextErrors.lainnya = 'Isi kebutuhan desain lainnya'
    if (!form.temaJudul.trim()) nextErrors.temaJudul = 'Tema / judul wajib diisi'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const finalDesainLabel =
      desain === 'Story'
        ? `Story (${storyOrientasi})`
        : desain === 'Lainnya'
          ? `Lainnya: ${lainnya.trim()}`
          : desain

    try {
      await store.addPoster(
        {
          unitId: form.unitId,
          jabatan: form.jabatan.trim(),
          namaLengkap: form.namaLengkap.trim(),
          noTelp: form.noTelp.trim(),
          namaKegiatan: form.namaKegiatan.trim(),
          detailKegiatan: form.detailKegiatan.trim(),
          jenisKegiatan: form.jenisKegiatan,
          timeline: form.timeline.trim(),
          lokasi: form.lokasi.trim(),
          kebutuhanDesain: [finalDesainLabel],
          ukuranBanner: desain === 'Banner' ? form.ukuranBanner.trim() : '',
          temaJudul: form.temaJudul.trim(),
          caption: form.caption.trim() || 'Nyusul',
        },
        user!.nama,
      )

      notify(
        `Request desain "${form.namaKegiatan}" berhasil dikirim ke Kominfo!`,
        'success',
      )
      onClose()
    } catch {
      // Error sudah ditampilkan oleh StoreContext
    }
  }

  return (
    <Modal title="Request Pembuatan Desain / Poster" onClose={onClose}>
      <p className="text-xs text-white/60 mb-3">
        Semua request desain akan langsung masuk ke dashboard <b>Kominfo</b>{' '}
        untuk dikerjakan.
      </p>

      <div className="space-y-1">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="1. Divisi">
            <select
              className="input"
              value={form.unitId}
              disabled={allowedUnits.length === 1}
              onChange={updateField('unitId')}
            >
              {allowedUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nama}
                </option>
              ))}
            </select>
          </Field>

          <Field label="2. Jabatan Request" err={errors.jabatan}>
            <input
              className="input"
              placeholder="Contoh: Kadiv / Sekdiv / PJ Acara"
              value={form.jabatan}
              onChange={updateField('jabatan')}
            />
          </Field>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="3. Nama Lengkap" err={errors.namaLengkap}>
            <input
              className="input"
              value={form.namaLengkap}
              onChange={updateField('namaLengkap')}
            />
          </Field>

          <Field label="4. No. Telp / WhatsApp" err={errors.noTelp}>
            <input
              inputMode="tel"
              className="input num"
              placeholder="08xxxxxxxxxx"
              value={form.noTelp}
              onChange={updateField('noTelp')}
            />
          </Field>
        </div>

        <Field label="5. Nama Kegiatan" err={errors.namaKegiatan}>
          <input
            className="input"
            placeholder="Contoh: Charity I IMMAPA 2027"
            value={form.namaKegiatan}
            onChange={updateField('namaKegiatan')}
          />
        </Field>

        <Field
          label="6. Detail Kegiatan (Keterangan)"
          err={errors.detailKegiatan}
        >
          <textarea
            className="input"
            rows={2}
            placeholder="Jelaskan rincian kegiatan, info penting yang harus ada di poster..."
            value={form.detailKegiatan}
            onChange={updateField('detailKegiatan')}
          />
        </Field>

        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="7. Jenis Kegiatan">
            <select
              className="input"
              value={form.jenisKegiatan}
              onChange={updateField('jenisKegiatan')}
            >
              <option value="Dalam kampus">Dalam kampus</option>
              <option value="Luar kampus">Luar kampus</option>
            </select>
          </Field>

          <Field label="8. Timeline" err={errors.timeline}>
            <input
              className="input"
              placeholder="Contoh: H-7 / 28 Mei 2027"
              value={form.timeline}
              onChange={updateField('timeline')}
            />
          </Field>
        </div>

        <Field label="9. Lokasi" err={errors.lokasi}>
          <input
            className="input"
            placeholder="Contoh: Gedung Kuliah Umum / Panti Asuhan"
            value={form.lokasi}
            onChange={updateField('lokasi')}
          />
        </Field>

        <Field label="10. Kebutuhan Desain (pilih 1)" err={errors.lainnya}>
          <div className="flex flex-wrap gap-2">
            {DESAIN_OPTIONS.map((opt) => {
              const active = desain === opt
              return (
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setDesain(opt)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-navy-600 text-white border-navy-400'
                      : 'bg-white/[0.04] text-white/70 border-white/15 hover:bg-white/[0.08]'
                  }`}
                >
                  {opt}
                </button>
              )
            })}
          </div>

          {desain === 'Story' && (
            <div className="mt-2.5 flex items-center gap-2">
              <span className="text-xs text-white/60">Orientasi Story:</span>
              {(['Vertikal', 'Horizontal'] as const).map((ori) => (
                <button
                  key={ori}
                  type="button"
                  onClick={() => setStoryOrientasi(ori)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    storyOrientasi === ori
                      ? 'bg-maroon-700 text-white border-maroon-300/50'
                      : 'bg-white/[0.04] text-white/70 border-white/15 hover:bg-white/[0.08]'
                  }`}
                >
                  {ori}
                </button>
              ))}
            </div>
          )}

          {desain === 'Lainnya' && (
            <input
              className="input mt-2"
              placeholder="Isi kebutuhan desain lainnya (mis. Twibbon, ID Card, Cue Card...)"
              value={lainnya}
              onChange={(e) => setLainnya(e.target.value)}
            />
          )}
        </Field>

        {desain === 'Banner' && (
          <Field label="11. Ukuran Banner" err={errors.ukuranBanner}>
            <input
              className="input"
              placeholder="Contoh: 3m x 1m / X-Banner 60x160 cm"
              value={form.ukuranBanner}
              onChange={updateField('ukuranBanner')}
            />
          </Field>
        )}

        <Field label="12. Tema / Judul" err={errors.temaJudul}>
          <input
            className="input"
            placeholder="Judul atau tema utama pada desain"
            value={form.temaJudul}
            onChange={updateField('temaJudul')}
          />
        </Field>

        <Field label="13. Caption (kosongkan atau klik Nyusul jika menyusul)">
          <div className="space-y-1.5">
            <textarea
              className="input"
              rows={2}
              placeholder="Tulis caption di sini, atau klik tombol Nyusul..."
              value={form.caption}
              onChange={updateField('caption')}
            />
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({ ...prev, caption: 'Nyusul' }))
              }
              className="btn-ghost !min-h-[34px] !px-3 text-xs"
            >
              Isi &ldquo;Nyusul&rdquo;
            </button>
          </div>
        </Field>
      </div>

      <button className="btn-crimson w-full mt-3" onClick={handleSubmit}>
        Kirim Request ke Kominfo
      </button>
    </Modal>
  )
}
