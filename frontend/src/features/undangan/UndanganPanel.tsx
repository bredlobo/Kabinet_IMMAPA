import { useState } from 'react'
import { CalendarCheck, Film, Instagram, Plus } from 'lucide-react'
import { Badge } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import type { UndanganEksternal } from '../../types'
import { UndanganDetailModal } from './UndanganDetailModal'
import { UndanganFormModal } from './UndanganFormModal'

interface UndanganPanelProps {
  isKominfoView?: boolean
}

export function UndanganPanel({ isKominfoView = false }: UndanganPanelProps) {
  const { canEditUnit } = useAuth()
  const store = useStore()

  const [formOpen, setFormOpen] = useState(false)
  const [selected, setSelected] = useState<UndanganEksternal | null>(null)
  const [statusFilter, setStatusFilter] = useState('')

  const rows = store.undangans.filter((item) => {
    if (isKominfoView) {
      if (statusFilter === 'published') return Boolean(item.publikasiIg)
      if (statusFilter === 'pending') return !item.publikasiIg
      return true
    }
    return !statusFilter || item.status === statusFilter
  })

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="mr-auto">
          <h2 className="font-head font-bold text-lg text-white flex items-center gap-2">
            {isKominfoView ? (
              <Instagram size={18} className="text-maroon-300" />
            ) : (
              <CalendarCheck size={18} className="text-navy-400" />
            )}
            {isKominfoView
              ? 'Dokumentasi Undangan Eksternal (Publikasi IG IMMAPA)'
              : 'Catatan Undangan yang Dihadiri'}
          </h2>
          <p className="text-xs text-white/50">
            {isKominfoView
              ? 'Video dokumentasi (7–15 detik) & data undangan dari Divisi Eksternal siap dipublikasikan ke IG IMMAPA'
              : 'Catat undangan & unggah video dokumentasi (7–15 detik) yang otomatis masuk ke Kominfo'}
          </p>
        </div>

        {!isKominfoView && canEditUnit('eksternal') && (
          <button className="btn-crimson" onClick={() => setFormOpen(true)}>
            <Plus size={17} />
            Catat Undangan
          </button>
        )}
      </div>

      <select
        aria-label="Filter status undangan"
        className="input mb-3 max-w-xs"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
      >
        {isKominfoView ? (
          <>
            <option value="">Semua undangan masuk</option>
            <option value="pending">Belum dipublikasikan ke IG</option>
            <option value="published">Sudah dipublikasikan ke IG</option>
          </>
        ) : (
          <>
            <option value="">Semua status</option>
            <option value="Hadir">Hadir</option>
            <option value="Akan Dihadiri">Akan Dihadiri</option>
            <option value="Tidak Hadir">Tidak Hadir</option>
          </>
        )}
      </select>

      <ul className="divide-y divide-white/10">
        {rows.map((item) => (
          <li key={item.id}>
            <button
              onClick={() => setSelected(item)}
              className="w-full text-left py-3 px-2 -mx-2 rounded-xl hover:bg-white/[0.04] transition-colors flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-semibold text-white flex items-center gap-1.5">
                  <span>{item.namaAcara}</span>
                  <span className="text-xs font-normal text-navy-200">
                    — {item.penyelenggara}
                  </span>
                  {item.dokumentasi && (
                    <Film size={13} className="text-maroon-300 shrink-0" />
                  )}
                </p>
                <p className="text-xs text-muted mt-0.5">
                  <span className="num">{item.tgl}</span> · {item.tempat} ·
                  Perwakilan: {item.perwakilan}
                  {item.videoDurasi ? ` · Video ${item.videoDurasi} dtk` : ''}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isKominfoView ? (
                  <Badge
                    className={
                      item.publikasiIg
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40'
                    }
                  >
                    {item.publikasiIg ? 'Sudah di IG' : 'Siap Publikasi IG'}
                  </Badge>
                ) : (
                  <Badge
                    className={
                      item.status === 'Hadir'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : item.status === 'Tidak Hadir'
                          ? 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40'
                          : 'bg-navy-600/30 text-navy-200 border border-navy-400/40'
                    }
                  >
                    {item.status}
                  </Badge>
                )}
              </div>
            </button>
          </li>
        ))}
        {!rows.length && (
          <p className="text-sm text-muted py-3">
            {isKominfoView
              ? 'Belum ada dokumentasi undangan masuk dari Eksternal.'
              : 'Belum ada catatan undangan eksternal.'}
          </p>
        )}
      </ul>

      {formOpen && <UndanganFormModal onClose={() => setFormOpen(false)} />}
      {selected && (
        <UndanganDetailModal
          id={selected.id}
          isKominfoView={isKominfoView}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
