import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, MapPin, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { Modal } from '../../components/ui'
import {
  PROKER_STATUS_CLASS,
  PROKER_STATUS_LIST,
} from '../../constants/permissions'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { api } from '../../services/api'
import type { Proker, ProkerStatus } from '../../types'
import { formatProkerDate } from '../../utils/format'
import { ProkerFormModal } from './ProkerFormModal'

interface ProkerTableProps {
  unitId?: string
}

export function ProkerTable({ unitId }: ProkerTableProps) {
  const { period, can, user, readOnly } = useAuth()
  const store = useStore()
  const { notify } = useToast()
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Proker | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Proker | null>(null)
  const [deleting, setDeleting] = useState(false)

  const canEditDeleteProker = Boolean(
    !readOnly &&
      user?.memberships.some(
        (m) => m.role === 'KETUA_WAKIL' || m.role === 'WAKIL_KETUA',
      ),
  )

  const { data = [], isLoading } = useQuery({
    queryKey: ['proker', period],
    queryFn: () => api.listProker(period),
    enabled: Boolean(period),
  })

  const rows = unitId ? data.filter((p) => p.unitId === unitId) : data

  const handleStatusChange = async (
    id: string,
    nama: string,
    status: ProkerStatus,
  ) => {
    try {
      await api.setStatus(id, status)
      queryClient.invalidateQueries({ queryKey: ['proker'] })
      notify(`Status "${nama}" diperbarui ke ${status}`, 'success')
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal mengubah status proker',
        'error',
      )
    }
  }

  const handleDeleteProker = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.deleteProker(deleteTarget.id)
      await queryClient.invalidateQueries({ queryKey: ['proker'] })
      store.recordLog(
        user!.nama,
        `Menghapus proker "${deleteTarget.nama}"`,
        'Proker',
      )
      notify(`Proker "${deleteTarget.nama}" berhasil dihapus`, 'success')
      setDeleteTarget(null)
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal menghapus program kerja',
        'error',
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="font-head font-bold text-lg text-white">
            Program Kerja
          </h2>
          <p className="text-xs text-white/50">
            Daftar program kerja periode {period}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-white/[0.06] text-navy-200 border border-white/15">
            {rows.length} proker
          </span>
          {can('proker.add') && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="btn-crimson !min-h-[38px] !px-3.5 text-xs"
            >
              <Plus size={15} />
              Tambah Proker
            </button>
          )}
        </div>
      </div>

      {isLoading && (
        <div className="space-y-2">
          <div className="h-12 rounded-xl bg-white/[0.05] animate-pulse" />
          <div className="h-12 rounded-xl bg-white/[0.05] animate-pulse" />
        </div>
      )}

      {!isLoading && !rows.length && (
        <p className="text-sm text-white/55 py-4">
          Belum ada data program kerja untuk periode ini.
        </p>
      )}

      {/* Mobile Cards */}
      {!isLoading && rows.length > 0 && (
        <ul className="space-y-2.5 sm:hidden">
          {rows.map((proker) => (
            <li
              key={proker.id}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2"
            >
              <Link
                to={`/app/proker/${proker.id}`}
                className="font-semibold text-sm text-white hover:text-navy-200 underline-offset-4 hover:underline inline-flex items-center gap-1.5"
              >
                {proker.nama}
              </Link>
              <div className="flex flex-wrap gap-3 text-xs text-white/60">
                <span className="inline-flex items-center gap-1 num">
                  <CalendarDays size={13} className="text-navy-400" />
                  {formatProkerDate(proker)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} className="text-maroon-300" />
                  {proker.tempat}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  {can('proker.status', proker.unitId) ? (
                    <select
                      aria-label={`Status ${proker.nama}`}
                      className="input !min-h-[40px] text-xs"
                      value={proker.status}
                      onChange={(e) =>
                        handleStatusChange(
                          proker.id,
                          proker.nama,
                          e.target.value as ProkerStatus,
                        )
                      }
                    >
                      {PROKER_STATUS_LIST.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  ) : (
                    <span
                      className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${PROKER_STATUS_CLASS[proker.status]}`}
                    >
                      {proker.status}
                    </span>
                  )}
                </div>
                <Link
                  to={`/app/proker/${proker.id}`}
                  aria-label={`Kepanitiaan ${proker.nama}`}
                  className="btn-ghost !min-h-[38px] !px-2.5 text-xs"
                >
                  <Users size={14} />
                  Panitia
                </Link>
                {canEditDeleteProker && (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditTarget(proker)}
                      aria-label={`Edit ${proker.nama}`}
                      className="btn-ghost !min-h-[38px] !px-2.5 text-xs"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(proker)}
                      aria-label={`Hapus ${proker.nama}`}
                      className="btn-ghost !min-h-[38px] !px-2.5 text-xs !text-maroon-300 hover:!bg-maroon-500/20"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Desktop Table */}
      {!isLoading && rows.length > 0 && (
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-white/[0.03] text-left text-xs uppercase tracking-wider text-white/55">
                <th className="py-3 px-3 rounded-l-lg">Nama Program</th>
                <th className="py-3 px-3">Waktu</th>
                <th className="py-3 px-3">Tempat</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 rounded-r-lg text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((proker) => (
                <tr
                  key={proker.id}
                  className="hover:bg-white/[0.04] transition-colors"
                >
                  <td className="py-3 px-3 font-semibold text-white min-w-[200px]">
                    <Link
                      to={`/app/proker/${proker.id}`}
                      className="hover:text-navy-200 underline-offset-4 hover:underline"
                    >
                      {proker.nama}
                    </Link>
                  </td>
                  <td className="py-3 px-3 num whitespace-nowrap text-white/70">
                    {formatProkerDate(proker)}
                  </td>
                  <td className="py-3 px-3 text-white/65">{proker.tempat}</td>
                  <td className="py-3 px-3">
                    {can('proker.status', proker.unitId) ? (
                      <select
                        aria-label={`Status ${proker.nama}`}
                        className="input !min-h-[38px] max-w-[180px]"
                        value={proker.status}
                        onChange={(e) =>
                          handleStatusChange(
                            proker.id,
                            proker.nama,
                            e.target.value as ProkerStatus,
                          )
                        }
                      >
                        {PROKER_STATUS_LIST.map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${PROKER_STATUS_CLASS[proker.status]}`}
                      >
                        {proker.status}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/app/proker/${proker.id}`}
                        className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
                      >
                        <Users size={14} />
                        Panitia
                      </Link>
                      {canEditDeleteProker && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditTarget(proker)}
                            aria-label={`Edit ${proker.nama}`}
                            className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
                          >
                            <Pencil size={14} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(proker)}
                            aria-label={`Hapus ${proker.nama}`}
                            className="btn-ghost !min-h-[34px] !px-2.5 text-xs !text-maroon-300 hover:!bg-maroon-500/20"
                          >
                            <Trash2 size={14} />
                            Hapus
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {addOpen && (
        <ProkerFormModal
          defaultUnitId={unitId}
          onClose={() => setAddOpen(false)}
        />
      )}

      {editTarget && (
        <ProkerFormModal
          initialProker={editTarget}
          onClose={() => setEditTarget(null)}
        />
      )}

      {deleteTarget && (
        <Modal
          title="Hapus Program Kerja"
          onClose={() => !deleting && setDeleteTarget(null)}
        >
          <p className="text-sm text-white/80 leading-relaxed">
            Apakah Anda yakin ingin menghapus program kerja{' '}
            <b className="text-white">{deleteTarget.nama}</b>? Tindakan ini
            tidak dapat dibatalkan.
          </p>
          <div className="flex gap-2 mt-4">
            <button
              type="button"
              disabled={deleting}
              className="btn btn-ghost flex-1"
              onClick={() => setDeleteTarget(null)}
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deleting}
              className="btn btn-danger flex-1"
              onClick={handleDeleteProker}
            >
              {deleting ? 'Menghapus...' : 'Ya, Hapus Proker'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
