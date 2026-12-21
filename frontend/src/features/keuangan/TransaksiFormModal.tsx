import { useState, type ChangeEvent } from 'react'
import { Field, Modal } from '../../components/ui'
import { useStore } from '../../context/StoreContext'
import type { Proker } from '../../types'
import { compressImage, type CompressedImage } from '../../utils/image'

interface TransaksiFormModalProps {
  unitId: string
  prokers: Proker[]
  by: string
  onClose: () => void
}

export function TransaksiFormModal({
  unitId,
  prokers,
  by,
  onClose,
}: TransaksiFormModalProps) {
  const store = useStore()

  const activeSumberList = store.sumber.filter((x) => x.aktif)

  const isKasUnit =
    unitId === 'bendahara' ||
    unitId === 'cendrawaku-bendahara' ||
    unitId === 'cendrawaku-danus'

  const [form, setForm] = useState({
    tipe: (unitId === 'cendrawaku-danus' ? 'Masuk' : 'Keluar') as
      | 'Masuk'
      | 'Keluar',
    sumber: activeSumberList[0]?.nama || '__LAINNYA__',
    tgl: '',
    nominal: '',
    ket: '',
    prokerId: prokers[0]?.id || '',
  })
  const [image, setImage] = useState<CompressedImage | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [customSumber, setCustomSumber] = useState('')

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
  if (!(Number(form.nominal) > 0)) errors.nominal = 'Nominal harus lebih dari 0'
  if (!form.ket.trim()) errors.ket = 'Keterangan wajib diisi'
  if (!image) errors.nota = 'Foto nota wajib diunggah'

  const updateField =
    (key: keyof typeof form) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleSubmit = () => {
    setSubmitted(true)
    if (Object.keys(errors).length > 0 || !image) return

    const finalSumber =
      form.tipe === 'Masuk'
        ? form.sumber === '__LAINNYA__'
          ? customSumber.trim()
          : form.sumber
        : ''

    store.addTrx(
      {
        unitId,
        prokerId: isKasUnit ? '' : form.prokerId,
        tipe: form.tipe,
        sumber: finalSumber,
        tgl: form.tgl,
        nominal: Number(form.nominal),
        ket: form.ket,
        nota: image.url,
      },
      by,
    )
    onClose()
  }

  return (
    <Modal title="Catat Transaksi" onClose={onClose}>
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
            src={image.url}
            alt="Pratinjau nota"
            className="max-h-40 rounded-xl"
          />
          <p className="text-xs text-muted num">
            Dikompresi {(image.before / 1024).toFixed(0)} KB →{' '}
            {(image.after / 1024).toFixed(0)} KB
          </p>
        </div>
      )}

      {submitted && Object.keys(errors).length > 0 && (
        <p role="alert" className="text-accent font-semibold text-sm mt-2">
          Lengkapi {Object.keys(errors).length} isian yang wajib.
        </p>
      )}

      <button className="btn w-full mt-3" onClick={handleSubmit}>
        Simpan
      </button>
    </Modal>
  )
}
