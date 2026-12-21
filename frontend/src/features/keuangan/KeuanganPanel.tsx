import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, Plus } from 'lucide-react'
import { Modal } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { api } from '../../services/api'
import { exportXlsx } from '../../utils/excel'
import { formatRupiah } from '../../utils/format'
import { TransaksiFormModal } from './TransaksiFormModal'

interface KeuanganPanelProps {
  unitId: string
}

export function KeuanganPanel({ unitId }: KeuanganPanelProps) {
  const { can, user, period } = useAuth()
  const store = useStore()
  const [formOpen, setFormOpen] = useState(false)
  const [zoomedNota, setZoomedNota] = useState('')

  const { data: allProkers = [] } = useQuery({
    queryKey: ['proker', period],
    queryFn: () => api.listProker(period),
  })

  const unitProkers = allProkers.filter((p) => p.unitId === unitId)
  const rows = store.trx.filter((t) => t.unitId === unitId)

  const sumByProker = (prokerId: string, tipe: 'Masuk' | 'Keluar') =>
    rows
      .filter((t) => t.prokerId === prokerId && t.tipe === tipe)
      .reduce((acc, t) => acc + t.nominal, 0)

  const totalMasuk = rows
    .filter((t) => t.tipe === 'Masuk')
    .reduce((acc, t) => acc + t.nominal, 0)
  const totalKeluar = rows
    .filter((t) => t.tipe === 'Keluar')
    .reduce((acc, t) => acc + t.nominal, 0)
  const totalKas = totalMasuk - totalKeluar

  const handleExport = () => {
    exportXlsx(
      rows.map((t) => ({
        Tanggal: t.tgl,
        Tipe: t.tipe,
        Sumber: t.tipe === 'Masuk' ? t.sumber : '-',
        Nominal: t.nominal,
        Keterangan: t.ket,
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
            className="py-2 flex gap-2 justify-between flex-wrap"
          >
            <span>
              {trx.ket}
              <br />
              <span className="text-xs text-muted">
                {trx.tgl}
                {trx.tipe === 'Masuk' && trx.sumber ? ` · ${trx.sumber}` : ''}
              </span>
            </span>
            <span
              className={`num font-bold ${trx.tipe === 'Keluar' ? 'text-maroon-300' : 'text-emerald-300'}`}
            >
              {trx.tipe === 'Keluar' ? '−' : '+'}
              {formatRupiah(trx.nominal)}
              {trx.nota && (
                <button
                  className="ml-2 underline text-navy-400 hover:text-white text-sm"
                  onClick={() => setZoomedNota(trx.nota)}
                >
                  Nota
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>

      {formOpen && (
        <TransaksiFormModal
          unitId={unitId}
          prokers={unitProkers}
          by={user!.nama}
          onClose={() => setFormOpen(false)}
        />
      )}

      {zoomedNota && (
        <Modal title="Foto Nota" onClose={() => setZoomedNota('')}>
          <div className="overflow-auto max-h-[70vh]">
            <img
              src={zoomedNota}
              alt="Foto nota"
              className="w-full"
              style={{ touchAction: 'pinch-zoom' }}
            />
          </div>
        </Modal>
      )}
    </div>
  )
}
