import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, MapPin, Plus } from 'lucide-react'
import {
  PROKER_STATUS_CLASS,
  PROKER_STATUS_LIST,
} from '../../constants/permissions'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { api } from '../../services/api'
import type { ProkerStatus } from '../../types'
import { formatProkerDate } from '../../utils/format'
import { ProkerFormModal } from './ProkerFormModal'

interface ProkerTableProps {
  unitId?: string
}

export function ProkerTable({ unitId }: ProkerTableProps) {
  const { period, can } = useAuth()
  const { notify } = useToast()
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)

  const { data = [], isLoading } = useQuery({
    queryKey: ['proker', period],
    queryFn: () => api.listProker(period),
  })

  const rows = unitId ? data.filter((p) => p.unitId === unitId) : data

  const handleStatusChange = async (
    id: string,
    nama: string,
    status: ProkerStatus,
  ) => {
    await api.setStatus(id, status)
    queryClient.invalidateQueries({ queryKey: ['proker'] })
    notify(`Status "${nama}" diperbarui ke ${status}`, 'success')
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
              <p className="font-semibold text-sm text-white">{proker.nama}</p>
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
              <div>
                {can('proker.status') ? (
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
                <th className="py-3 px-3 rounded-r-lg">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((proker) => (
                <tr
                  key={proker.id}
                  className="hover:bg-white/[0.04] transition-colors"
                >
                  <td className="py-3 px-3 font-semibold text-white min-w-[200px]">
                    {proker.nama}
                  </td>
                  <td className="py-3 px-3 num whitespace-nowrap text-white/70">
                    {formatProkerDate(proker)}
                  </td>
                  <td className="py-3 px-3 text-white/65">{proker.tempat}</td>
                  <td className="py-3 px-3">
                    {can('proker.status') ? (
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
    </div>
  )
}
