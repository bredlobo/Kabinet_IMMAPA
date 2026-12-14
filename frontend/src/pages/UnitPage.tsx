import { useParams } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { units } from '../data/mock'
import { KeuanganPanel } from '../features/keuangan/KeuanganPanel'
import { MomPanel } from '../features/mom/MomPanel'
import { ProkerTable } from '../features/proker/ProkerTable'
import { NomorSuratBar } from '../features/surat/NomorSuratBar'
import { SuratPanel } from '../features/surat/SuratPanel'

export function UnitPage() {
  const { unitId } = useParams()
  const unit = units.find((item) => item.id === unitId)

  const isSekretaris = unitId === 'sekretaris'
  const isBendahara = unitId === 'bendahara'
  const isEvent = unit?.type === 'EVENT'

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
        <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-white/[0.06] border border-white/15 text-navy-200">
          Workspace Aktif
        </span>
      </div>

      {/* No. Surat terlihat di semua dashboard (Sekretaris, Bendahara, Divisi, Cendrawaku) */}
      <NomorSuratBar />

      <ProkerTable unitId={unitId} />
      {isSekretaris && <SuratPanel unitId={unitId} />}
      {!isBendahara && <MomPanel unitId={unitId} />}
      {unitId && !isSekretaris && <KeuanganPanel unitId={unitId} />}
      {unitId && !isSekretaris && !isBendahara && (
        <SuratPanel unitId={unitId} />
      )}
    </div>
  )
}
