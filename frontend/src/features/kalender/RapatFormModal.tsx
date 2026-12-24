import { useState } from 'react'
import { Field, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { units } from '../../data/mock'
import type { Rapat } from '../../types'

interface RapatFormModalProps {
  initial?: Rapat
  onClose: () => void
}

export function RapatFormModal({ initial, onClose }: RapatFormModalProps) {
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
    judul: initial?.judul || '',
    tgl: initial?.tgl || '',
    tempat: initial?.tempat || '',
    unitId: initial?.unitId || allowedUnits[0]?.id || 'internal',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async () => {
    if (!form.judul.trim() || !form.tgl) {
      setError('Judul dan tanggal wajib')
      return
    }
    setSaving(true)
    try {
      if (initial) {
        await store.updateRapat(initial.id, form, user!.nama)
        notify('Jadwal rapat berhasil diperbarui', 'success')
      } else {
        await store.addRapat(form, user!.nama)
        notify('Jadwal rapat berhasil dibuat', 'success')
      }
      onClose()
    } catch {
      // Error sudah ditampilkan oleh StoreContext
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={initial ? 'Edit Jadwal Rapat' : 'Buat Jadwal Rapat'}
      onClose={onClose}
    >
      <Field label="Judul" err={error}>
        <input
          className="input"
          value={form.judul}
          onChange={(e) => setForm({ ...form, judul: e.target.value })}
        />
      </Field>

      <Field label="Tanggal">
        <input
          type="date"
          className="input"
          value={form.tgl}
          onChange={(e) => setForm({ ...form, tgl: e.target.value })}
        />
      </Field>

      <Field label="Tempat">
        <input
          className="input"
          value={form.tempat}
          onChange={(e) => setForm({ ...form, tempat: e.target.value })}
        />
      </Field>

      <Field label="Divisi">
        <select
          className="input"
          value={form.unitId}
          disabled={allowedUnits.length === 1}
          onChange={(e) => setForm({ ...form, unitId: e.target.value })}
        >
          {allowedUnits.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nama}
            </option>
          ))}
        </select>
      </Field>

      <button disabled={saving} className="btn w-full" onClick={handleSubmit}>
        {saving ? 'Menyimpan...' : 'Simpan'}
      </button>
    </Modal>
  )
}
