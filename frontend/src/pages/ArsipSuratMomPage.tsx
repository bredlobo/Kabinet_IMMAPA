import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownUp,
  Archive,
  Download,
  ExternalLink,
  FileText,
  Mail,
  Search,
} from 'lucide-react'
import { Badge } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { units } from '../data/mock'
import { api } from '../services/api'
import { NomorSuratBar } from '../features/surat/NomorSuratBar'
import { SuratDivisiModal } from '../features/surat/SuratDivisiModal'
import { SuratSekretarisModal } from '../features/surat/SuratSekretarisModal'
import type { Mom, Surat, SuratStatus } from '../types'

type CategoryTab = 'Semua' | 'Surat' | 'MOM'
type SortDir = 'asc' | 'desc'

interface UnifiedDoc {
  kind: 'Surat' | 'MOM'
  id: string
  nomor: string
  seq: number
  unitId: string
  unitName: string
  isCendrawaku: boolean
  judul: string
  subjudul: string
  tgl: string
  by: string
  status?: SuratStatus
  surat?: Surat
  mom?: Mom
}

const SURAT_STATUS_CLASS: Record<SuratStatus, string> = {
  Direview: 'bg-navy-600/30 text-navy-200 border border-navy-400/40',
  Revisi: 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40',
  Selesai: 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35',
  Batal: 'bg-white/[0.06] text-white/50 border border-white/15',
}

function extractSeqNumber(nomor: string): number {
  const match = nomor.trim().match(/^(\d+)/)
  if (!match) return Number.MAX_SAFE_INTEGER
  return parseInt(match[1], 10)
}

export function ArsipSuratMomPage() {
  const store = useStore()
  const { can } = useAuth()
  const { notify } = useToast()
  const isSekum = can('sekum')

  const [tab, setTab] = useState<CategoryTab>('Semua')
  const [query, setQuery] = useState('')
  const [unitFilter, setUnitFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | SuratStatus>('ALL')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [selectedSurat, setSelectedSurat] = useState<Surat | null>(null)

  const unitLabelMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const u of units) map.set(u.id, u.nama)
    return map
  }, [])

  const allDocs = useMemo<UnifiedDoc[]>(() => {
    const suratDocs: UnifiedDoc[] = store.surat.map((s) => ({
      kind: 'Surat',
      id: s.id,
      nomor: s.nomor || '-',
      seq: extractSeqNumber(s.nomor || ''),
      unitId: s.unitId,
      unitName: unitLabelMap.get(s.unitId) ?? s.unitId,
      isCendrawaku:
        s.unitId === 'cendrawaku' || s.unitId.startsWith('cendrawaku-'),
      judul: s.perihal,
      subjudul: `${s.jenis}${s.tujuan ? ` · Tujuan: ${s.tujuan}` : ''}`,
      tgl: s.tgl,
      by: s.by,
      status: s.status,
      surat: s,
    }))

    const momDocs: UnifiedDoc[] = store.mom.map((m) => ({
      kind: 'MOM',
      id: m.id,
      nomor: m.nomor || '-',
      seq: extractSeqNumber(m.nomor || ''),
      unitId: m.unitId,
      unitName: unitLabelMap.get(m.unitId) ?? m.unitId,
      isCendrawaku:
        m.unitId === 'cendrawaku' || m.unitId.startsWith('cendrawaku-'),
      judul: m.agenda || `Rapat ${m.jenis}`,
      subjudul: `Rapat ${m.jenis}${m.tempat ? ` · ${m.tempat}` : ''}`,
      tgl: m.tgl,
      by: m.by,
      mom: m,
    }))

    return [...suratDocs, ...momDocs]
  }, [store.surat, store.mom, unitLabelMap])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allDocs
      .filter((doc) => {
        if (tab !== 'Semua' && doc.kind !== tab) return false
        if (unitFilter === 'KABINET' && doc.isCendrawaku) return false
        if (unitFilter === 'CENDRAWAKU' && !doc.isCendrawaku) return false
        if (
          unitFilter !== 'ALL' &&
          unitFilter !== 'KABINET' &&
          unitFilter !== 'CENDRAWAKU' &&
          doc.unitId !== unitFilter
        ) {
          return false
        }
        if (statusFilter !== 'ALL') {
          if (doc.kind !== 'Surat' || doc.status !== statusFilter) return false
        }
        if (q) {
          const hay =
            `${doc.nomor} ${doc.judul} ${doc.subjudul} ${doc.unitName} ${doc.by} ${doc.tgl}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        if (a.seq !== b.seq) {
          return sortDir === 'asc' ? a.seq - b.seq : b.seq - a.seq
        }
        return sortDir === 'asc'
          ? a.tgl.localeCompare(b.tgl)
          : b.tgl.localeCompare(a.tgl)
      })
  }, [allDocs, tab, unitFilter, statusFilter, query, sortDir])

  const totalSurat = store.surat.length
  const totalMom = store.mom.length
  const suratPerluCek = store.surat.filter(
    (s) => s.status === 'Direview' || s.status === 'Revisi',
  ).length

  const selectableUnits = units.filter((u) => u.id !== 'cendrawaku')

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <div className="card !p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-maroon-300">
            <Archive size={13} />
            PENOMORAN TERPADU · KABINET &amp; CENDRAWAKU
          </span>
          <h1 className="font-head text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Arsip Surat &amp; MOM
          </h1>
          <p className="text-xs sm:text-sm text-white/60 mt-1">
            Pantau seluruh surat dan notulensi rapat (MOM) dari Kabinet, Inti,
            dan Cendrawaku secara berurutan sesuai nomor.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-mono">
          <span className="px-3 py-1.5 rounded-xl bg-navy-600/25 border border-navy-400/35 text-navy-200">
            Surat: <b>{totalSurat}</b>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-maroon-500/20 border border-maroon-300/35 text-maroon-300">
            MOM: <b>{totalMom}</b>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300">
            Proses/Revisi: <b>{suratPerluCek}</b>
          </span>
        </div>
      </div>

      {/* Counter Nomor Surat & MOM Terpadu */}
      <NomorSuratBar />

      {/* Filter & Controls */}
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Category Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'Semua', label: `Semua (${totalSurat + totalMom})` },
                { key: 'Surat', label: `Surat (${totalSurat})` },
                { key: 'MOM', label: `MOM (${totalMom})` },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key)
                  if (item.key === 'MOM') setStatusFilter('ALL')
                }}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors border ${
                  tab === item.key
                    ? 'bg-navy-600/45 border-navy-400/55 text-white'
                    : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Sort Toggle */}
          <button
            type="button"
            onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
            className="btn-ghost !min-h-[38px] text-xs"
          >
            <ArrowDownUp size={15} />
            Urutan No: {sortDir === 'asc' ? '001 → 999' : '999 → 001'}
          </button>
        </div>

        {/* Search & Dropdown Filters */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/45 pointer-events-none"
            />
            <input
              className="input !pl-9"
              placeholder="Cari nomor, perihal, agenda, pembuat..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter unit atau divisi"
            className="input"
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
          >
            <option value="ALL">Semua Unit / Divisi</option>
            <option value="KABINET">Hanya Kabinet &amp; Inti</option>
            <option value="CENDRAWAKU">Hanya Cendrawaku</option>
            <optgroup label="Per Unit / Divisi">
              {selectableUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.type === 'EVENT' ? `Cendrawaku · ${u.nama}` : u.nama}
                </option>
              ))}
            </optgroup>
          </select>

          {tab !== 'MOM' && (
            <select
              aria-label="Filter status surat"
              className="input"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | SuratStatus)
              }
            >
              <option value="ALL">Semua Status Surat</option>
              <option value="Direview">Direview</option>
              <option value="Revisi">Revisi</option>
              <option value="Selesai">Selesai</option>
              <option value="Batal">Batal</option>
            </select>
          )}
        </div>

        {/* Table / List */}
        {!filtered.length ? (
          <div className="rounded-xl border border-dashed border-white/15 py-10 text-center text-sm text-white/50">
            Tidak ada data surat atau MOM yang cocok dengan filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-mono uppercase tracking-wider text-white/45 border-b border-white/10">
                  <th className="py-2.5 pr-3">No. Surat / MOM</th>
                  <th className="py-2.5 pr-3">Kategori</th>
                  <th className="py-2.5 pr-3">Unit / Divisi</th>
                  <th className="py-2.5 pr-3">Perihal / Agenda</th>
                  <th className="py-2.5 pr-3">Tanggal</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filtered.map((doc) => (
                  <tr
                    key={`${doc.kind}-${doc.id}`}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3 pr-3 font-mono font-bold text-white whitespace-nowrap">
                      {doc.nomor}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      {doc.kind === 'Surat' ? (
                        <Badge className="bg-navy-600/30 text-navy-200 border border-navy-400/40 inline-flex items-center gap-1">
                          <Mail size={12} />
                          Surat
                        </Badge>
                      ) : (
                        <Badge className="bg-maroon-500/20 text-maroon-300 border border-maroon-300/40 inline-flex items-center gap-1">
                          <FileText size={12} />
                          MOM
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap text-white/80">
                      {doc.isCendrawaku &&
                      !doc.unitName.toLowerCase().includes('cendrawaku')
                        ? `Cendrawaku · ${doc.unitName}`
                        : doc.unitName}
                    </td>
                    <td className="py-3 pr-3 min-w-[220px]">
                      <p className="font-semibold text-white">{doc.judul}</p>
                      <p className="text-xs text-white/55 mt-0.5">
                        {doc.subjudul} · Oleh {doc.by}
                      </p>
                    </td>
                    <td className="py-3 pr-3 num whitespace-nowrap text-white/70">
                      {doc.tgl}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      {doc.kind === 'Surat' && doc.status ? (
                        <Badge className={SURAT_STATUS_CLASS[doc.status]}>
                          {doc.status}
                        </Badge>
                      ) : (
                        <span className="text-xs text-white/45">Notulensi</span>
                      )}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      {doc.kind === 'MOM' ? (
                        <Link
                          to={`/app/mom/${doc.id}`}
                          className="btn-ghost !min-h-[34px] !px-3 text-xs inline-flex items-center gap-1"
                        >
                          <ExternalLink size={13} />
                          Buka MOM
                        </Link>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          {doc.surat?.fileUrl && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await api.downloadAuthenticatedFile(
                                    doc.surat!.fileUrl!,
                                    doc.surat!.fileName || 'surat',
                                  )
                                } catch (err) {
                                  notify(
                                    err instanceof Error
                                      ? err.message
                                      : 'Gagal mengunduh file surat',
                                    'error',
                                  )
                                }
                              }}
                              aria-label="Unduh file surat"
                              className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
                            >
                              <Download size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              doc.surat && setSelectedSurat(doc.surat)
                            }
                            className="btn-ghost !min-h-[34px] !px-3 text-xs"
                          >
                            Detail
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detail Surat */}
      {selectedSurat &&
        (isSekum ? (
          <SuratSekretarisModal
            id={selectedSurat.id}
            onClose={() => setSelectedSurat(null)}
          />
        ) : (
          <SuratDivisiModal
            id={selectedSurat.id}
            onClose={() => setSelectedSurat(null)}
          />
        ))}
    </div>
  )
}
