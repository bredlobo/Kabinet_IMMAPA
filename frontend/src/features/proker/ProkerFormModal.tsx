import { useState, type ChangeEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Field, Modal } from '../../components/ui'
import { PROKER_STATUS_LIST } from '../../constants/permissions'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { units } from '../../data/mock'
import { api } from '../../services/api'
import type { Proker, ProkerStatus } from '../../types'

interface ProkerFormModalProps {
  defaultUnitId?: string
  initialProker?: Proker
  onClose: () => void
}

const PROKER_UNITS = units.filter(
  (u) => u.type !== 'INTI' && !u.id.startsWith('cendrawaku-'),
)

export function ProkerFormModal({
  defaultUnitId,
  initialProker,
  onClose,
}: ProkerFormModalProps) {
  const { user } = useAuth()
  const store = useStore()
  const { notify } = useToast()
  const queryClient = useQueryClient()

  const isEdit = Boolean(initialProker)

  const initialUnit =
    initialProker?.unitId ||
    (defaultUnitId && PROKER_UNITS.some((u) => u.id === defaultUnitId)
      ? defaultUnitId
      : PROKER_UNITS[0].id)

  const [form, setForm] = useState({
    nama: initialProker?.nama || '',
    unitId: initialUnit,
    mulai: initialProker?.mulai || '',
    selesai: initialProker?.selesai || '',
    tempat: (initialProker?.tempat || 'Dalam kampus') as
      | 'Dalam kampus'
      | 'Luar kampus',
    status: (initialProker?.status || 'Belum berjalan') as ProkerStatus,
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const updateField =
    (key: keyof typeof form) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleSubmit = async () => {
    if (!form.nama.trim()) {
      setError('Nama program kerja wajib diisi')
      return
    }
    if (form.mulai && form.selesai && form.selesai < form.mulai) {
      setError('Tanggal selesai tidak boleh lebih awal dari tanggal mulai')
      return
    }

    setSaving(true)
    setError('')
    try {
      const payload = {
        nama: form.nama.trim(),
        unitId: form.unitId,
        mulai: form.mulai || null,
        selesai: form.selesai || null,
        tempat: form.tempat,
        status: form.status,
      }

      const saved = isEdit
        ? await api.updateProker(initialProker!.id, payload)
        : await api.addProker(payload)

      await queryClient.invalidateQueries({ queryKey: ['proker'] })
      const unitName =
        PROKER_UNITS.find((u) => u.id === saved.unitId)?.nama ?? saved.unitId
      store.recordLog(
        user!.nama,
        isEdit
          ? `Mengedit proker "${saved.nama}" (${unitName})`
          : `Menambah proker "${saved.nama}" (${unitName})`,
        'Proker',
      )
      notify(
        isEdit
          ? `Proker "${saved.nama}" berhasil diperbarui`
          : `Proker "${saved.nama}" berhasil ditambahkan ke ${unitName}`,
        'success',
      )
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan program kerja',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={isEdit ? 'Edit Program Kerja' : 'Tambah Program Kerja'}
      onClose={onClose}
    >
      <p className="text-xs text-white/60 mb-3">
        {isEdit
          ? 'Perubahan akan langsung diperbarui di Beranda, dashboard divisi, Kalender, dan halaman publik.'
          : 'Program kerja baru akan langsung tampil di Beranda, dashboard divisi terkait, Kalender, dan halaman publik.'}
      </p>

      <Field label="Nama Program Kerja" err={error}>
        <input
          className="input"
          placeholder="Contoh: Malam Keakraban IMMAPA 2027"
          value={form.nama}
          onChange={updateField('nama')}
        />
      </Field>

      <Field label="Divisi / Event Penanggung Jawab">
        <select
          className="input"
          value={form.unitId}
          onChange={updateField('unitId')}
        >
          {PROKER_UNITS.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.nama} ({unit.type})
            </option>
          ))}
        </select>
      </Field>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Tanggal Mulai (opsional)">
          <input
            type="date"
            className="input num"
            value={form.mulai}
            onChange={updateField('mulai')}
          />
        </Field>

        <Field label="Tanggal Selesai (opsional)">
          <input
            type="date"
            className="input num"
            value={form.selesai}
            onChange={updateField('selesai')}
          />
        </Field>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Tempat">
          <select
            className="input"
            value={form.tempat}
            onChange={updateField('tempat')}
          >
            <option value="Dalam kampus">Dalam kampus</option>
            <option value="Luar kampus">Luar kampus</option>
          </select>
        </Field>

        <Field label="Status Awal">
          <select
            className="input"
            value={form.status}
            onChange={updateField('status')}
          >
            {PROKER_STATUS_LIST.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <button
        disabled={saving}
        className="btn-crimson w-full mt-3"
        onClick={handleSubmit}
      >
        {saving
          ? 'Menyimpan...'
          : isEdit
            ? 'Simpan Perubahan'
            : 'Simpan & Tampilkan ke Dashboard'}
      </button>
    </Modal>
  )
}
