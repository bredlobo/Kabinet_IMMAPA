import { useEffect, useState } from 'react'
import { Search as SearchIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../../context/StoreContext'
import { prokerSeed } from '../../data/mock'
import { Modal } from '../ui'

interface SearchGroup {
  title: string
  to: string
  results: string[]
}

export function SearchModal() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const store = useStore()
  const navigate = useNavigate()

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const matches = (text: string) =>
    Boolean(query) && text.toLowerCase().includes(query.toLowerCase())

  const groups: SearchGroup[] = [
    {
      title: 'Proker',
      to: '/app',
      results: prokerSeed.filter((p) => matches(p.nama)).map((p) => p.nama),
    },
    {
      title: 'MOM',
      to: '/app/unit/sekretaris',
      results: store.mom
        .filter((x) => matches(x.agenda) || matches(x.nomor))
        .map((x) => `${x.nomor} · ${x.agenda}`),
    },
    {
      title: 'Surat',
      to: '/app/unit/sekretaris',
      results: store.surat
        .filter((x) => matches(x.perihal) || matches(x.nomor || ''))
        .map((x) => `${x.nomor || '(belum bernomor)'} · ${x.perihal}`),
    },
    {
      title: 'Transaksi',
      to: '/app/unit/bendahara',
      results: store.trx.filter((x) => matches(x.ket)).map((x) => x.ket),
    },
    {
      title: 'Anggota',
      to: '/app/pengaturan',
      results: store.members
        .filter((x) => matches(x.nama) || matches(x.nim))
        .map((x) => x.nama),
    },
  ]

  const hasResults = groups.some((group) => group.results.length > 0)

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Cari (Ctrl+K)"
        className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/15 text-sm text-white/65 hover:text-white transition-colors"
      >
        <SearchIcon size={15} />
        <span className="hidden md:inline">Cari cepat...</span>
        <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-white/10 border border-white/15 rounded-md text-navy-200">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <Modal title="Pencarian Global" onClose={() => setOpen(false)}>
          <input
            autoFocus
            className="input"
            placeholder="Cari MOM, surat, proker, transaksi, anggota…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="mt-3">
            {groups
              .filter((group) => group.results.length > 0)
              .map((group) => (
                <div key={group.title} className="mb-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-maroon-300 px-2 mb-1">
                    {group.title}
                  </p>
                  {group.results.map((item) => (
                    <button
                      key={item}
                      className="block w-full text-left min-h-[42px] px-3 rounded-xl text-sm text-white/90 hover:bg-white/10 transition-colors"
                      onClick={() => {
                        navigate(group.to)
                        setOpen(false)
                      }}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              ))}
            {query && !hasResults && (
              <p className="text-sm text-white/55 py-4 text-center">
                Tidak ditemukan hasil untuk “{query}”.
              </p>
            )}
            {!query && (
              <p className="text-xs text-white/50 py-2">
                Ketik nama proker, nomor surat, agenda MOM, transaksi, atau NIM
                anggota.
              </p>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
