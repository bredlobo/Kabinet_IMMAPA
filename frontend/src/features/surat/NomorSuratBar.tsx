import { useEffect, useState } from 'react'
import { Check, Copy, FileText, Hash, Pencil, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'

function CounterTile({
  label,
  value,
  icon: Icon,
  canEdit,
  onSave,
}: {
  label: string
  value: string
  icon: typeof Hash
  canEdit: boolean
  onSave: (parsed: number) => void
}) {
  const { notify } = useToast()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  useEffect(() => {
    setDraft(value)
    setEditing(false)
  }, [value])

  const handleCopy = () => {
    navigator.clipboard?.writeText(value)
    notify(`${label} ${value} disalin`, 'info')
  }

  const handleSave = () => {
    const parsed = parseInt(draft.replace(/\D/g, ''), 10)
    if (Number.isNaN(parsed)) return
    onSave(parsed)
    setEditing(false)
  }

  return (
    <div className="card !p-4 flex flex-wrap items-center justify-between gap-3 border-navy-400/25">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-navy-600/35 to-maroon-700/35 border border-white/15 grid place-items-center shrink-0">
          <Icon size={18} className="text-navy-200" />
        </div>

        <div className="min-w-0">
          <p className="text-[11px] font-mono uppercase tracking-widest text-white/50">
            {label}
          </p>

          {editing && canEdit ? (
            <div className="flex items-center gap-2 mt-1">
              <input
                inputMode="numeric"
                className="input num !min-h-[36px] w-24 text-center font-bold text-base"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button
                type="button"
                onClick={handleSave}
                className="btn !min-h-[36px] !px-3 text-xs"
              >
                <Check size={14} />
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="btn-ghost !min-h-[36px] !px-2.5 text-xs"
                aria-label="Batal ubah nomor"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 mt-0.5">
              <span className="num font-extrabold text-2xl text-white tracking-wider">
                {value}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label={`Salin ${label}`}
                className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 text-white/70 hover:text-white transition-colors"
              >
                <Copy size={13} />
              </button>
            </div>
          )}
        </div>
      </div>

      {canEdit && !editing && (
        <button
          type="button"
          onClick={() => {
            setDraft(value)
            setEditing(true)
          }}
          className="btn-ghost !min-h-[36px] !px-3 text-xs shrink-0 border-maroon-300/35 text-maroon-300 hover:bg-maroon-500/20"
        >
          <Pencil size={13} />
          Ubah
        </button>
      )}
    </div>
  )
}

export function NomorSuratBar() {
  const { user, readOnly } = useAuth()
  const store = useStore()
  const { notify } = useToast()

  const canEditNomor = Boolean(
    !readOnly &&
      user?.memberships.some((m) =>
        ['KETUA_WAKIL', 'WAKIL_KETUA', 'SEKJEN', 'SEKRETARIS_INTI'].includes(
          m.role,
        ),
      ),
  )

  const formattedSurat = String(store.nomorSurat).padStart(3, '0')
  const formattedMom = String(store.nomorMom).padStart(3, '0')

  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <CounterTile
        label="No. Surat (Kabinet · Inti · Cendrawaku)"
        value={formattedSurat}
        icon={Hash}
        canEdit={canEditNomor}
        onSave={(parsed) => {
          store.setNomorSuratManual(parsed, user!.nama)
          notify(
            `No. Surat diperbarui ke ${String(parsed).padStart(3, '0')}`,
            'success',
          )
        }}
      />

      <CounterTile
        label="No. MOM (Kabinet · Inti · Cendrawaku)"
        value={formattedMom}
        icon={FileText}
        canEdit={canEditNomor}
        onSave={(parsed) => {
          store.setNomorMomManual(parsed, user!.nama)
          notify(
            `No. MOM diperbarui ke ${String(parsed).padStart(3, '0')}`,
            'success',
          )
        }}
      />
    </div>
  )
}
