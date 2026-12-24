import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, Download, Pencil, Plus } from 'lucide-react'
import { AuthImage } from '../../components/common/AuthFile'
import { Badge, Field, Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { api } from '../../services/api'
import type { Transaksi } from '../../types'
import { exportXlsx } from '../../utils/excel'
import { formatRupiah } from '../../utils/format'
import { TransaksiFormModal } from './TransaksiFormModal'

interface KeuanganPanelProps {
  unitId: string
}

export function KeuanganPanel({ unitId }: KeuanganPanelProps) {
  const { can, user, period } = useAuth()
  const store = useStore()
  const { notify } = useToast()
  const queryClient = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [editingTrx, setEditingTrx] = useState<Transaksi | null>(null)
  const [cancellingTrx, setCancellingTrx] = useState<Transaksi | null>(null)
  const [alasanBatal, setAlasanBatal] = useState('')
  const [cancelSaving, setCancelSaving] = useState(false)
  const [zoomedNota, setZoomedNota] = useState('')

  const { data: allProkers = [] } = useQuery({
    queryKey: ['proker', period],
    queryFn: () => api.listProker(period),
    enabled: Boolean(period),
  })

  const trxSignature = store.trx
    .filter((t) => t.unitId === unitId)
    .map((t) => `${t.id}:${t.nominal}:${t.tipe}:${t.dibatalkan ? 1 : 0}`)
    .join('|')

  const { data: summary } = useQuery({
    queryKey: ['keuangan-summary', period, unitId, trxSignature],
    queryFn: () => api.getKeuanganSummary(period, unitId),
    enabled: Boolean(period),
  })

  const unitProkers = allProkers.filter((p) => p.unitId === unitId)
  const rows = store.trx.filter((t) => t.unitId === unitId)
  const activeRows = rows.filter((t) => !t.dibatalkan)

  const sumByProker = (prokerId: string, tipe: 'Masuk' | 'Keluar') => {
    const serverProker = summary?.byProker?.[prokerId]
    if (serverProker) {
      return tipe === 'Masuk' ? serverProker.masuk : serverProker.keluar
    }
    return activeRows
      .filter((t) => t.prokerId === prokerId && t.tipe === tipe)
      .reduce((acc, t) => acc + t.nominal, 0)
  }

  const totalMasuk =
    summary?.totalMasuk ??
    activeRows
      .filter((t) => t.tipe === 'Masuk')
      .reduce((acc, t) => acc + t.nominal, 0)
  const totalKeluar =
    summary?.totalKeluar ??
    activeRows
      .filter((t) => t.tipe === 'Keluar')
      .reduce((acc, t) => acc + t.nominal, 0)
  const totalKas = summary?.saldo ?? totalMasuk - totalKeluar

  const handleExport = () => {
    exportXlsx(
      rows.map((t) => ({
        Tanggal: t.tgl,
        Tipe: t.tipe,
        Sumber: t.tipe === 'Masuk' ? t.sumber : '-',
        Nominal: t.nominal,
        Keterangan: t.ket,
        Status: t.dibatalkan ? `Dibatalkan (${t.alasanBatal || '-'})` : 'Aktif',
      })),
      `keuangan-${unitId}`,
    )
  }

  const isKasUnit =
    unitId === 'bendahara' ||
    unitId === 'cendrawaku-bendahara' ||
    unitId === 'cendrawaku-danus'

  return (
    <div className="card">
      <div className="flex flex-wrap gap-2 mb-3">
        <h2 className="font-bold mr-auto">
          {unitId === 'bendahara'
            ? 'Kas Kabinet'
            : unitId === 'cendrawaku-bendahara'
              ? 'Kas Acara Cendrawaku'
              : unitId === 'cendrawaku-danus'
                ? 'Kas & Hasil Penjualan Dana Usaha'
                : 'Dana Proker'}
        </h2>
        {can('finance.add', unitId) && (
          <button className="btn" onClick={() => setFormOpen(true)}>
            <Plus size={18} />
            {unitId === 'cendrawaku-danus'
              ? 'Catat Pemasukan / Transaksi'
              : 'Catat Transaksi'}
          </button>
        )}
        {can('export') && (
          <button className="btn btn-ghost" onClick={handleExport}>
            <Download size={18} />
            Ekspor Excel
          </button>
        )}
      </div>

      {isKasUnit ? (
        <div className="grid sm:grid-cols-3 gap-3 mb-2">
          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-white/50">
              {unitId === 'cendrawaku-danus'
                ? 'Total Dana Terkumpul (Bersih)'
                : 'Saldo Kas'}
            </p>
            <p className="text-2xl font-extrabold num text-white mt-1">
              {formatRupiah(totalKas)}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-500/[0.06] border border-emerald-400/25 p-3.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-300/80">
              {unitId === 'cendrawaku-danus'
                ? 'Total Hasil Penjualan (Masuk)'
                : 'Total Masuk'}
            </p>
            <p className="text-xl font-extrabold num text-emerald-300 mt-1">
              {formatRupiah(totalMasuk)}
            </p>
          </div>
          <div className="rounded-xl bg-maroon-500/[0.08] border border-maroon-300/25 p-3.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-maroon-300/80">
              {unitId === 'cendrawaku-danus'
                ? 'Total Modal / Keluar'
                : 'Total Keluar'}
            </p>
            <p className="text-xl font-extrabold num text-maroon-300 mt-1">
              {formatRupiah(totalKeluar)}
            </p>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-2">Proker</th>
                <th>Masuk</th>
                <th>Keluar</th>
                <th>Sisa</th>
              </tr>
            </thead>
            <tbody>
              {unitProkers.map((proker) => {
                const masuk = sumByProker(proker.id, 'Masuk')
                const keluar = sumByProker(proker.id, 'Keluar')
                return (
                  <tr key={proker.id} className="border-t border-white/10">
                    <td className="py-2 font-semibold">{proker.nama}</td>
                    <td className="num">{formatRupiah(masuk)}</td>
                    <td className="num">{formatRupiah(keluar)}</td>
                    <td className="num font-bold">
                      {formatRupiah(masuk - keluar)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <h3 className="font-bold mt-4 mb-1">Transaksi</h3>
      <ul className="divide-y divide-white/10">
        {rows.map((trx) => (
          <li
            key={trx.id}
            className={`py-2.5 flex gap-2 justify-between items-start flex-wrap ${
              trx.dibatalkan ? 'opacity-65' : ''
            }`}
          >
            <div className="min-w-[200px] flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={trx.dibatalkan ? 'line-through text-muted' : ''}>
                  {trx.ket}
                </span>
                {trx.dibatalkan && (
                  <Badge className="bg-maroon-500/20 text-maroon-300 border border-maroon-300/40">
                    Dibatalkan
                  </Badge>
                )}
              </div>
              <span className="text-xs text-muted block">
                {trx.tgl}
                {trx.tipe === 'Masuk' && trx.sumber ? ` · ${trx.sumber}` : ''}
              </span>
              {trx.dibatalkan && trx.alasanBatal && (
                <span className="text-xs text-maroon-300 block mt-0.5">
                  Alasan batal: {trx.alasanBatal}
                  {trx.dibatalkanOleh ? ` (oleh ${trx.dibatalkanOleh})` : ''}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`num font-bold ${
                  trx.dibatalkan
                    ? 'line-through text-muted'
                    : trx.tipe === 'Keluar'
                      ? 'text-maroon-300'
                      : 'text-emerald-300'
                }`}
              >
                {trx.tipe === 'Keluar' ? '−' : '+'}
                {formatRupiah(trx.nominal)}
              </span>
              {trx.nota && (
                <button
                  className="underline text-navy-400 hover:text-white text-sm"
                  onClick={() => setZoomedNota(trx.nota)}
                >
                  Nota
                </button>
              )}
              {can('finance.add', unitId) && !trx.dibatalkan && (
                <>
                  <button
                    className="btn btn-ghost !min-h-[32px] !px-2 text-xs"
                    title="Edit transaksi"
                    onClick={() => setEditingTrx(trx)}
                  >
                    <Pencil size={13} />
                    Edit
                  </button>
                  <button
                    className="btn btn-ghost !min-h-[32px] !px-2 text-xs !text-maroon-300"
                    title="Batalkan transaksi"
                    onClick={() => {
                      setCancellingTrx(trx)
                      setAlasanBatal('')
                    }}
                  >
                    <Ban size={13} />
                    Batalkan
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      {formOpen && (
        <TransaksiFormModal
          unitId={unitId}
          prokers={unitProkers}
          by={user!.nama}
          onClose={() => {
            setFormOpen(false)
            queryClient.invalidateQueries({ queryKey: ['keuangan-summary'] })
          }}
        />
      )}

      {editingTrx && (
        <TransaksiFormModal
          unitId={unitId}
          prokers={unitProkers}
          by={user!.nama}
          initial={editingTrx}
          onClose={() => {
            setEditingTrx(null)
            queryClient.invalidateQueries({ queryKey: ['keuangan-summary'] })
          }}
        />
      )}

      {cancellingTrx && (
        <Modal
          title="Batalkan Transaksi"
          onClose={() => !cancelSaving && setCancellingTrx(null)}
        >
          <p className="text-sm text-white/80 mb-3">
            Transaksi tidak dihapus permanen agar jejak audit tetap terjaga.
            Transaksi yang dibatalkan tidak dihitung dalam saldo.
          </p>
          <p className="text-xs text-muted mb-3">
            <b>{cancellingTrx.ket}</b> · {cancellingTrx.tipe}{' '}
            <span className="num">{formatRupiah(cancellingTrx.nominal)}</span>
          </p>
          <Field label="Alasan Pembatalan (wajib)">
            <textarea
              className="input min-h-[84px]"
              placeholder="Contoh: Salah input nominal / transaksi duplikat..."
              value={alasanBatal}
              onChange={(e) => setAlasanBatal(e.target.value)}
            />
          </Field>
          <div className="flex gap-2 mt-3">
            <button
              className="btn btn-ghost flex-1"
              disabled={cancelSaving}
              onClick={() => setCancellingTrx(null)}
            >
              Tutup
            </button>
            <button
              className="btn btn-danger flex-1"
              disabled={cancelSaving || alasanBatal.trim().length < 3}
              onClick={async () => {
                setCancelSaving(true)
                try {
                  await store.cancelTrx(
                    cancellingTrx.id,
                    alasanBatal.trim(),
                    user!.nama,
                  )
                  queryClient.invalidateQueries({
                    queryKey: ['keuangan-summary'],
                  })
                  notify('Transaksi berhasil dibatalkan', 'success')
                  setCancellingTrx(null)
                } catch {
                  // Error sudah ditampilkan oleh StoreContext
                } finally {
                  setCancelSaving(false)
                }
              }}
            >
              {cancelSaving ? 'Membatalkan...' : 'Konfirmasi Batalkan'}
            </button>
          </div>
        </Modal>
      )}

      {zoomedNota && (
        <Modal title="Foto Nota" onClose={() => setZoomedNota('')}>
          <div className="overflow-auto max-h-[70vh]">
            <AuthImage
              src={zoomedNota}
              alt="Foto nota"
              className="w-full rounded-xl"
            />
          </div>
        </Modal>
      )}
    </div>
  )
}
