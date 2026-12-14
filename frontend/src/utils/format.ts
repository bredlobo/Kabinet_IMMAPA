import type { Proker } from '../types'

export function formatProkerDate(proker: Proker): string {
  const formatSingle = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })

  if (!proker.mulai) return 'TBA / Tentatif'
  if (proker.selesai) {
    return `${formatSingle(proker.mulai)} – ${formatSingle(proker.selesai)}`
  }
  return formatSingle(proker.mulai)
}

export function formatRupiah(amount: number): string {
  return 'Rp' + amount.toLocaleString('id-ID')
}

export function formatDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
