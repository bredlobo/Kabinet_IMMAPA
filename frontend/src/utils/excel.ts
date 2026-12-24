import * as XLSX from 'xlsx'
import type { ImportMemberRowInput } from '../types'

export function exportXlsx(rows: object[], filename: string): void {
  const workbook = XLSX.utils.book_new()
  const worksheet = XLSX.utils.json_to_sheet(rows)
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data')
  XLSX.writeFile(workbook, `${filename}.xlsx`)
}

export function downloadMemberTemplate(): void {
  exportXlsx(
    [
      {
        NIM: '103012400111',
        Nama: 'Contoh Anggota',
        Peran: 'Anggota Divisi',
        Divisi: 'senbud',
      },
      {
        NIM: '103012400222',
        Nama: 'Contoh Ketua Divisi',
        Peran: 'Ketua Divisi',
        Divisi: 'kominfo',
      },
    ],
    'template-anggota',
  )
}

interface RawMemberRow {
  NIM?: string | number
  nim?: string | number
  Nama?: string
  nama?: string
  Peran?: string
  peran?: string
  Role?: string
  role?: string
  Jabatan?: string
  jabatan?: string
  Divisi?: string
  divisi?: string
  Unit?: string
  unit?: string
  unitId?: string
}

export async function readMembersXlsx(
  file: File,
): Promise<ImportMemberRowInput[]> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer)
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<RawMemberRow>(firstSheet, {
    defval: '',
  })

  return rows.map((row, idx) => ({
    row: idx + 2,
    nim: String(row.NIM ?? row.nim ?? '').trim(),
    nama: String(row.Nama ?? row.nama ?? '').trim(),
    role: String(
      row.Peran ?? row.peran ?? row.Role ?? row.role ?? row.Jabatan ?? row.jabatan ?? '',
    ).trim(),
    unitId: String(
      row.Divisi ?? row.divisi ?? row.Unit ?? row.unit ?? row.unitId ?? '',
    ).trim(),
  }))
}
