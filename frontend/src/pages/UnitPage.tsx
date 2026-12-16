import { useParams } from 'react-router-dom'
import { Eye, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { units } from '../data/mock'
import { KeuanganPanel } from '../features/keuangan/KeuanganPanel'
import { MomPanel } from '../features/mom/MomPanel'
import { PosterPanel } from '../features/poster/PosterPanel'
import { ProkerTable } from '../features/proker/ProkerTable'
import { NomorSuratBar } from '../features/surat/NomorSuratBar'
import { SuratPanel } from '../features/surat/SuratPanel'
import { UndanganPanel } from '../features/undangan/UndanganPanel'

export function UnitPage() {
  const { unitId } = useParams()
  const { canEditUnit } = useAuth()
  const unit = units.find((item) => item.id === unitId)

  const isSekretaris = unitId === 'sekretaris'
  const isBendahara = unitId === 'bendahara'
  const isKominfo = unitId === 'kominfo'
  const isEvent = unit?.type === 'EVENT'
  const editable = canEditUnit(unitId)

  return (
    <div className="space-y-5">
      <div
        className={`card !p-6 flex flex-wrap items-center justify-between gap-3 ${
          isEvent ? 'border-maroon-300/35' : ''
        }`}
      >
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-maroon-300">
            {isEvent && <Sparkles size={13} />}
            {unit?.type ?? 'UNIT'} · KABINET IMMAPA
          </span>
          <h1 className="font-head text-2xl sm:text-3xl font-extrabold text-white mt-1">
            {unit?.nama ?? 'Unit'}
          </h1>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-mono font-semibold px-3 py-1 rounded-full border ${
            editable
              ? 'bg-white/[0.06] border-white/15 text-navy-200'
              : 'bg-maroon-500/15 border-maroon-300/35 text-maroon-300'
          }`}
        >
          {!editable && <Eye size={13} />}
          {editable ? 'Workspace Aktif' : 'Mode Lihat Saja'}
        </span>
      </div>

      {/* No. Surat & No. MOM (satu urutan bersama untuk Kabinet, Inti, dan Cendrawaku) */}
      <NomorSuratBar />

      {!isSekretaris && !isBendahara && !isKominfo && (
        <ProkerTable unitId={unitId} />
      )}
      {isSekretaris && <SuratPanel unitId={unitId} />}
      {!isBendahara && <MomPanel unitId={unitId} />}
      {unitId === 'eksternal' && <UndanganPanel />}
      {unitId && unit?.type === 'DIVISI' && <PosterPanel unitId={unitId} />}
      {isKominfo && <UndanganPanel isKominfoView />}
      {unitId && !isSekretaris && !isKominfo && (
        <KeuanganPanel unitId={unitId} />
      )}
      {unitId && !isSekretaris && !isBendahara && !isKominfo && (
        <SuratPanel unitId={unitId} />
      )}
    </div>
  )
}
