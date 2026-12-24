import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Plus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { MomFormModal, type MomInitialData } from './MomFormModal'

interface MomPanelProps {
  unitId?: string
  allowCreate?: boolean
}

export function MomPanel({ unitId, allowCreate }: MomPanelProps) {
  const { can } = useAuth()
  const store = useStore()
  const navigate = useNavigate()
  const [formInit, setFormInit] = useState<MomInitialData | null>(null)

  const rows = store.mom.filter(
    (item) => !unitId || unitId === 'sekretaris' || item.unitId === unitId,
  )

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="mr-auto">
          <h2 className="font-head font-bold text-lg text-white">
            MOM / Notulensi
          </h2>
          <p className="text-xs text-white/50">
            Klik item MOM untuk membuka &amp; mengisi halaman notulensi lengkap
          </p>
        </div>
        {(allowCreate || can('mom.add', unitId)) && (
          <button className="btn-crimson" onClick={() => setFormInit({})}>
            <Plus size={17} />
            Buat MOM
          </button>
        )}
      </div>

      <ul className="divide-y divide-white/10">
        {rows.map((item) => (
          <li key={item.id}>
            <button
              className="w-full text-left py-3.5 px-2 -mx-2 rounded-xl hover:bg-white/[0.04] transition-colors flex items-center justify-between gap-3 min-h-[52px]"
              onClick={() => navigate(`/app/mom/${item.id}`)}
            >
              <div className="min-w-0">
                <span className="num text-xs font-semibold text-navy-200 break-all">
                  {item.nomor}
                </span>
                <p className="font-semibold text-white truncate mt-0.5">
                  {item.agenda || `Rapat ${item.jenis}`}
                </p>
                <p className="text-xs text-white/55 mt-0.5">
                  Rapat {item.jenis} · {item.tgl} · Pembuat: {item.by}
                </p>
              </div>
              <ChevronRight size={18} className="text-white/40 shrink-0" />
            </button>
          </li>
        ))}
        {!rows.length && (
          <p className="text-sm text-white/55 py-4">Belum ada MOM.</p>
        )}
      </ul>

      {formInit && (
        <MomFormModal
          unitId={unitId}
          initialData={formInit}
          onClose={() => setFormInit(null)}
        />
      )}
    </div>
  )
}
