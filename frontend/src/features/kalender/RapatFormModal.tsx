import { useState } from 'react'
import { Field, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { units } from '../../data/mock'

interface RapatFormModalProps {
  onClose: () => void
}

export function RapatFormModal({ onClose }: RapatFormModalProps) {
  const store = useStore()
  const { user } = useAuth()

  const isScopedRole = Boolean(
    user?.memberships.every(
      (m) => m.role === 'DIVISI' || m.role === 'CENDRAWAKU',
    ),
  )
  const allowedUnits = isScopedRole
    ? units.filter((u) => user!.memberships.some((m) => m.unitId === u.id))
    : units

  const [form, setForm] = useState({
    judul: '',
    tgl: '',
    tempat: '',
    unitId: allowedUnits[0]?.id || 'internal',
  })
  const [error, setError] = useState('')

  const handleSubmit = () => {
    if (!form.judul.trim() || !form.tgl) {
      setError('Judul dan tanggal wajib')
      return
    }
    store.addRapat(form, user!.nama)
    onClose()
  }

  return (
    <Modal title="Buat Jadwal Rapat" onClose={onClose}>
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

      <button className="btn w-full" onClick={handleSubmit}>
        Simpan
      </button>
    </Modal>
  )
}
