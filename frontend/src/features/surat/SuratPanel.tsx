import { useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { Badge, Tabs } from '../../components/ui'
import { SURAT_STATUS_LIST } from '../../constants/permissions'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import type { Surat } from '../../types'
import { SuratDivisiModal } from './SuratDivisiModal'
import { SuratFormModal } from './SuratFormModal'
import { SuratSekretarisModal } from './SuratSekretarisModal'

interface SuratPanelProps {
  unitId?: string
}

export function SuratPanel({ unitId }: SuratPanelProps) {
  const { can } = useAuth()
  const store = useStore()

  const isSekretarisView = unitId === 'sekretaris'

  const [formOpen, setFormOpen] = useState(false)
  const [selected, setSelected] = useState<Surat | null>(null)
  const [activeTab, setActiveTab] = useState('Buku Agenda')
  const [statusFilter, setStatusFilter] = useState('')

  const filtered = store.surat.filter(
    (item) =>
      (!unitId || isSekretarisView || item.unitId === unitId) &&
      (!statusFilter || item.status === statusFilter),
  )

  const list =
    activeTab === 'Perlu Dicek'
      ? filtered.filter((item) => item.status === 'Direview')
      : filtered

  const getStatusLabel = (status: Surat['status']) => {
    if (status === 'Direview' && isSekretarisView) return 'Perlu Dicek'
    return status
  }

  const handleDownloadSurat = (item: Surat) => {
    const filename = item.fileName || item.pdf || `${item.perihal}.txt`
    if (item.fileUrl) {
      const a = document.createElement('a')
      a.href = item.fileUrl
      a.download = filename
      a.click()
      return
    }
    const content = `SURAT IMMAPA\nPerihal: ${item.perihal}\nJenis: ${item.jenis}\nTujuan: ${item.tujuan}\nStatus: ${item.status}\nNomor: ${item.nomor || '-'}`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="card">
      <div className="flex flex-wrap gap-2 items-center mb-3">
        <h2 className="font-head font-bold text-lg text-white mr-auto">
          Surat
        </h2>
        {!isSekretarisView && can('surat.submit', unitId) && (
          <button className="btn-crimson" onClick={() => setFormOpen(true)}>
            <Plus size={18} />
            Upload &amp; Ajukan Surat
          </button>
        )}
      </div>

      {isSekretarisView && (
        <Tabs
          tabs={['Buku Agenda', 'Perlu Dicek']}
          value={activeTab}
          onChange={setActiveTab}
        />
      )}

      <select
        aria-label="Filter status"
        className="input mb-3 max-w-xs"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
      >
        <option value="">Semua status</option>
        {SURAT_STATUS_LIST.map((status) => (
          <option key={status} value={status}>
            {status === 'Direview' && isSekretarisView
              ? 'Perlu Dicek (Direview)'
              : status}
          </option>
        ))}
      </select>

      <ul className="divide-y divide-white/10">
        {list.map((item) => (
          <li
            key={item.id}
            className="py-2 flex items-center gap-2 justify-between"
          >
            <button
              onClick={() => setSelected(item)}
              className="flex-1 min-w-0 text-left py-1.5 px-2 -ml-2 rounded-xl hover:bg-white/[0.04] transition-colors flex flex-wrap gap-2 items-center justify-between"
            >
              <span className="min-w-0">
                <span className="font-semibold text-white">{item.perihal}</span>
                <br />
                <span className="num text-xs text-muted break-all">
                  {item.jenis}
                  {item.nomor ? ` · ${item.nomor}` : ''}
                  {item.fileName ? ` · ${item.fileName}` : ''}
                </span>
              </span>
              <Badge
                className={
                  item.status === 'Revisi' || item.status === 'Batal'
                    ? 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40'
                    : item.status === 'Selesai'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'bg-navy-600/30 text-navy-200 border border-navy-400/40'
                }
              >
                {getStatusLabel(item.status)}
              </Badge>
            </button>

            {isSekretarisView && (
              <button
                type="button"
                onClick={() => handleDownloadSurat(item)}
                aria-label={`Download ${item.perihal}`}
                title="Download file surat"
                className="btn-ghost !min-h-[38px] !px-2.5 text-xs shrink-0"
              >
                <Download size={15} />
              </button>
            )}
          </li>
        ))}
        {!list.length && (
          <p className="text-sm text-muted py-3">Tidak ada surat.</p>
        )}
      </ul>

      {formOpen && (
        <SuratFormModal unitId={unitId} onClose={() => setFormOpen(false)} />
      )}
      {selected &&
        (isSekretarisView ? (
          <SuratSekretarisModal
            id={selected.id}
            onClose={() => setSelected(null)}
          />
        ) : (
          <SuratDivisiModal
            id={selected.id}
            onClose={() => setSelected(null)}
          />
        ))}
    </div>
  )
}
