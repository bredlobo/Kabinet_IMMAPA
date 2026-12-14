import * as XLSX from 'xlsx'
import type { Member } from '../types'

export function exportXlsx(rows: object[], filename: string): void {
  const workbook = XLSX.utils.book_new()
  const worksheet = XLSX.utils.json_to_sheet(rows)
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data')
  XLSX.writeFile(workbook, `${filename}.xlsx`)
}

export function downloadMemberTemplate(): void {
  exportXlsx(
    [{ NIM: '1101000010', Nama: 'Contoh Nama', Jabatan: 'Anggota' }],
    'template-anggota',
  )
}

interface RawMemberRow {
  NIM?: string | number
  Nama?: string
  Jabatan?: string
}

export async function readMembersXlsx(file: File): Promise<Member[]> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer)
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<RawMemberRow>(firstSheet)

  return rows.map((row) => ({
    nim: String(row.NIM ?? ''),
    nama: String(row.Nama ?? ''),
    jabatan: [row.Jabatan || 'Anggota'],
    aktif: true,
  }))
}
