import { useState } from 'react'
import { Palette, Plus } from 'lucide-react'
import { Badge } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { units } from '../../data/mock'
import type { PosterRequest } from '../../types'
import { PosterDetailModal } from './PosterDetailModal'
import { PosterFormModal } from './PosterFormModal'

interface PosterPanelProps {
  unitId: string
}

export function PosterPanel({ unitId }: PosterPanelProps) {
  const { canEditUnit } = useAuth()
  const store = useStore()

  const isKominfoView = unitId === 'kominfo'
  const [formOpen, setFormOpen] = useState(false)
  const [selected, setSelected] = useState<PosterRequest | null>(null)
  const [statusFilter, setStatusFilter] = useState('')

  const rows = store.posters.filter(
    (item) =>
      (isKominfoView || item.unitId === unitId) &&
      (!statusFilter || item.status === statusFilter),
  )

  const getUnitName = (id: string) =>
    units.find((u) => u.id === id)?.nama ?? id

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="mr-auto">
          <h2 className="font-head font-bold text-lg text-white flex items-center gap-2">
            <Palette size={18} className="text-maroon-300" />
            {isKominfoView
              ? 'Request Desain Masuk (Semua Divisi)'
              : 'Request Pembuatan Poster / Desain'}
          </h2>
          <p className="text-xs text-white/50">
            {isKominfoView
              ? 'Seluruh permintaan poster, banner, story, sertifikat, dan live report dari semua divisi'
              : 'Ajukan kebutuhan desain kegiatan divisi langsung ke Kominfo'}
          </p>
        </div>

        {!isKominfoView && canEditUnit(unitId) && (
          <button className="btn-crimson" onClick={() => setFormOpen(true)}>
            <Plus size={17} />
            Request Desain
          </button>
        )}
      </div>

      <select
        aria-label="Filter status request desain"
        className="input mb-3 max-w-xs"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
      >
        <option value="">Semua status</option>
        <option value="Diajukan">Diajukan</option>
        <option value="Diproses">Diproses</option>
        <option value="Selesai">Selesai</option>
      </select>

      <ul className="divide-y divide-white/10">
        {rows.map((item) => (
          <li key={item.id}>
            <button
              onClick={() => setSelected(item)}
              className="w-full text-left py-3 px-2 -mx-2 rounded-xl hover:bg-white/[0.04] transition-colors flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-semibold text-white">
                  {item.namaKegiatan}{' '}
                  <span className="text-xs font-normal text-navy-200">
                    — {item.temaJudul}
                  </span>
                </p>
                <p className="text-xs text-muted mt-0.5">
                  {isKominfoView ? `${getUnitName(item.unitId)} · ` : ''}
                  {item.kebutuhanDesain.join(', ')} · Timeline: {item.timeline}{' '}
                  · Pemohon: {item.namaLengkap}
                </p>
              </div>

              <Badge
                className={
                  item.status === 'Selesai'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shrink-0'
                    : item.status === 'Diproses'
                      ? 'bg-navy-600/30 text-navy-200 border border-navy-400/40 shrink-0'
                      : 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40 shrink-0'
                }
              >
                {item.status}
              </Badge>
            </button>
          </li>
        ))}
        {!rows.length && (
          <p className="text-sm text-muted py-3">
            Belum ada request pembuatan desain.
          </p>
        )}
      </ul>

      {formOpen && (
        <PosterFormModal unitId={unitId} onClose={() => setFormOpen(false)} />
      )}
      {selected && (
        <PosterDetailModal
          id={selected.id}
          isKominfoView={isKominfoView}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
