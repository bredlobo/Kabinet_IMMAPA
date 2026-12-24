import { useState, type ChangeEvent } from 'react'
import { Field, Modal } from '../../components/ui'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { api } from '../../services/api'
import type { Proker, Transaksi } from '../../types'
import { compressImage, type CompressedImage } from '../../utils/image'

const MAX_INT_NOMINAL = 2_147_483_647

interface TransaksiFormModalProps {
  unitId: string
  prokers: Proker[]
  by: string
  initial?: Transaksi
  onClose: () => void
}

export function TransaksiFormModal({
  unitId,
  prokers,
  by,
  initial,
  onClose,
}: TransaksiFormModalProps) {
  const store = useStore()
  const { notify } = useToast()
  const [saving, setSaving] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const isEdit = Boolean(initial)

  const activeSumberList = store.sumber.filter((x) => x.aktif)

  const isKasUnit =
    unitId === 'bendahara' ||
    unitId === 'cendrawaku-bendahara' ||
    unitId === 'cendrawaku-danus'

  const initialSumberInList =
    initial?.sumber && activeSumberList.some((x) => x.nama === initial.sumber)

  const [form, setForm] = useState({
    tipe: (initial?.tipe ||
      (unitId === 'cendrawaku-danus' ? 'Masuk' : 'Keluar')) as
      | 'Masuk'
      | 'Keluar',
    sumber: initial
      ? initial.sumber
        ? initialSumberInList
          ? initial.sumber
          : '__LAINNYA__'
        : activeSumberList[0]?.nama || '__LAINNYA__'
      : activeSumberList[0]?.nama || '__LAINNYA__',
    tgl: initial?.tgl || '',
    nominal: initial ? String(initial.nominal) : '',
    ket: initial?.ket || '',
    prokerId: initial?.prokerId || prokers[0]?.id || '',
  })
  const [image, setImage] = useState<CompressedImage | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [customSumber, setCustomSumber] = useState(
    initial?.sumber && !initialSumberInList ? initial.sumber : '',
  )

  const errors: Partial<
    Record<'sumber' | 'tgl' | 'nominal' | 'ket' | 'nota', string>
  > = {}
  if (
    form.tipe === 'Masuk' &&
    form.sumber === '__LAINNYA__' &&
    !customSumber.trim()
  ) {
    errors.sumber = 'Tulis sumber dana lainnya terlebih dahulu'
  }
  if (!form.tgl) errors.tgl = 'Tanggal wajib'
  const parsedNominal = Number(form.nominal)
  if (!Number.isInteger(parsedNominal) || parsedNominal <= 0) {
    errors.nominal = 'Nominal harus bilangan bulat lebih dari 0'
  } else if (parsedNominal > MAX_INT_NOMINAL) {
    errors.nominal = 'Nominal maksimal Rp 2.147.483.647'
  }
  if (!form.ket.trim()) errors.ket = 'Keterangan wajib diisi'
  if (!isEdit && !image) errors.nota = 'Foto nota wajib diunggah'

  const updateField =
    (key: keyof typeof form) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleSubmit = async () => {
    setSubmitted(true)
    if (Object.keys(errors).length > 0 || (!isEdit && !image)) return

    const finalSumber =
      form.tipe === 'Masuk'
        ? form.sumber === '__LAINNYA__'
          ? customSumber.trim()
          : form.sumber
        : ''

    setSaving(true)
    setUploadError('')
    try {
      const notaUrl = image
        ? (await api.uploadFile(image.file)).fileUrl
        : initial!.nota

      if (initial) {
        await store.updateTrx(
          initial.id,
          {
            prokerId: isKasUnit ? '' : form.prokerId,
            tipe: form.tipe,
            sumber: finalSumber,
            tgl: form.tgl,
            nominal: parsedNominal,
            ket: form.ket,
            nota: notaUrl,
          },
          by,
        )
        notify('Transaksi berhasil diperbarui', 'success')
      } else {
        await store.addTrx(
          {
            unitId,
            prokerId: isKasUnit ? '' : form.prokerId,
            tipe: form.tipe,
            sumber: finalSumber,
            tgl: form.tgl,
            nominal: parsedNominal,
            ket: form.ket,
            nota: notaUrl,
          },
          by,
        )
        notify('Transaksi & foto nota berhasil disimpan', 'success')
      }
      onClose()
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal mengunggah foto nota'
      setUploadError(msg)
      notify(msg, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={isEdit ? 'Edit Transaksi' : 'Catat Transaksi'}
      onClose={onClose}
    >
      <Field label="Tipe">
        <select
          className="input"
          value={form.tipe}
          onChange={updateField('tipe')}
        >
          <option>Masuk</option>
          <option>Keluar</option>
        </select>
      </Field>

      {!isKasUnit && (
        <Field label="Proker">
          <select
            className="input"
            value={form.prokerId}
            onChange={updateField('prokerId')}
          >
            {prokers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama}
              </option>
            ))}
          </select>
        </Field>
      )}

      {form.tipe === 'Masuk' && (
        <Field label="Sumber Dana" err={submitted ? errors.sumber : ''}>
          <select
            className="input"
            value={form.sumber}
            onChange={updateField('sumber')}
          >
            {activeSumberList.map((x) => (
              <option key={x.nama} value={x.nama}>
                {x.nama}
              </option>
            ))}
            <option value="__LAINNYA__">Lainnya (isi sendiri)</option>
          </select>
          {form.sumber === '__LAINNYA__' && (
            <input
              className="input mt-2"
              value={customSumber}
              onChange={(e) => setCustomSumber(e.target.value)}
              placeholder="Tulis sumber dana lainnya (mis. Donatur, Sponsor, Kas)..."
            />
          )}
        </Field>
      )}

      <Field label="Tanggal" err={submitted ? errors.tgl : ''}>
        <input
          type="date"
          className="input"
          value={form.tgl}
          onChange={updateField('tgl')}
        />
      </Field>

      <Field label="Nominal (Rp)" err={submitted ? errors.nominal : ''}>
        <input
          inputMode="numeric"
          className="input num"
          value={form.nominal}
          onChange={updateField('nominal')}
        />
      </Field>

      <Field label="Keterangan" err={submitted ? errors.ket : ''}>
        <input
          className="input"
          value={form.ket}
          onChange={updateField('ket')}
        />
      </Field>

      <Field label="Foto Nota" err={submitted ? errors.nota : ''}>
        <input
          type="file"
          accept="image/*"
          className="input pt-2"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (file) setImage(await compressImage(file))
          }}
        />
      </Field>

      {image && (
        <div>
          <img
            src={image.previewUrl}
            alt="Pratinjau nota"
            className="max-h-40 rounded-xl"
          />
          <p className="text-xs text-muted num">
            Dikompresi {(image.before / 1024).toFixed(0)} KB →{' '}
            {(image.after / 1024).toFixed(0)} KB
          </p>
        </div>
      )}

      {uploadError && (
        <p role="alert" className="text-maroon-300 font-semibold text-xs mt-2">
          {uploadError}
        </p>
      )}

      {submitted && Object.keys(errors).length > 0 && (
        <p role="alert" className="text-accent font-semibold text-sm mt-2">
          Lengkapi {Object.keys(errors).length} isian yang wajib.
        </p>
      )}

      <button disabled={saving} className="btn w-full mt-3" onClick={handleSubmit}>
        {saving ? 'Mengunggah Nota & Menyimpan...' : 'Simpan'}
      </button>
    </Modal>
  )
}
