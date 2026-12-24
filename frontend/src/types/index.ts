export type ProkerStatus =
  | 'Belum berjalan'
  | 'Sedang berjalan'
  | 'Selesai'
  | 'Batal'

export type Role =
  | 'KETUA_WAKIL'
  | 'WAKIL_KETUA'
  | 'SEKJEN'
  | 'SEKRETARIS_INTI'
  | 'BENDAHARA_INTI'
  | 'KADIV_KABINET'
  | 'DIVISI'
  | 'CENDRAWAKU'
  | 'KETUA_WAKIL_CENDRAWAKU'
  | 'WAKIL_CENDRAWAKU'
  | 'KADIV_CENDRAWAKU'

export type UnitType = 'INTI' | 'DIVISI' | 'EVENT'

export type Action =
  | 'proker.add'
  | 'proker.status'
  | 'surat.approve'
  | 'finance.add'
  | 'mom.add'
  | 'settings'
  | 'export'
  | 'rapat.add'
  | 'surat.submit'
  | 'sekum'

export interface Membership {
  unitId: string
  role: Role
}

export interface User {
  nim: string
  nama: string
  memberships: Membership[]
  mustChangePassword?: boolean
}

export interface Unit {
  id: string
  nama: string
  type: UnitType
}

export interface Period {
  id: string
  label: string
  active: boolean
}

export interface Proker {
  id: string
  nama: string
  unitId: string
  mulai: string | null
  selesai: string | null
  tempat: 'Dalam kampus' | 'Luar kampus'
  status: ProkerStatus
}

export type SuratStatus = 'Direview' | 'Revisi' | 'Selesai' | 'Batal'

export interface Surat {
  id: string
  jenis: string
  perihal: string
  unitId: string
  tujuan: string
  ket: string
  status: SuratStatus
  nomor?: string
  catatan?: string
  pdf?: string
  fileName?: string
  fileUrl?: string
  revisiKe?: number
  by: string
  tgl: string
}

export interface Task {
  nama: string
  pj: string
  tenggat: string
  selesai: boolean
}

export interface Mom {
  id: string
  nomor: string
  jenis: string
  tgl: string
  tempat: string
  unitId: string
  hadir: string[]
  izin?: string[]
  tanpaKeterangan?: string[]
  agenda: string
  agendaItems?: string[]
  bahas: string
  putusan: string
  tasks: Task[]
  by: string
  rapatId?: string
}

export interface Rapat {
  id: string
  judul: string
  tgl: string
  unitId: string
  tempat: string
}

export interface Transaksi {
  id: string
  unitId: string
  prokerId: string
  tipe: 'Masuk' | 'Keluar'
  sumber: string
  tgl: string
  nominal: number
  ket: string
  nota: string
  dibatalkan?: boolean
  alasanBatal?: string | null
  dibatalkanAt?: string | null
  dibatalkanOleh?: string | null
}

export interface ImportMemberRowInput {
  row?: number
  nim: string
  nama: string
  role: string
  unitId?: string
  jabatan?: string
}

export interface ImportMembersResult {
  total: number
  created: number
  failedCount: number
  tempPassword: string
  createdMembers: Array<{
    nim: string
    nama: string
    aktif: boolean
    memberships: Membership[]
  }>
  failed: Array<{
    row: number
    nim: string
    nama: string
    reason: string
  }>
}

export interface Member {
  nim: string
  nama: string
  jabatan: string[]
  aktif: boolean
  memberships?: Membership[]
}

export interface ActivityLog {
  at: string
  by: string
  aksi: string
  modul: string
}

export interface MasterItem {
  nama: string
  aktif: boolean
  dipakai: boolean
}

export type MasterItemKey = 'js' | 'jr' | 'sd'

export type PosterStatus = 'Diajukan' | 'Diproses' | 'Selesai'

export interface PosterRequest {
  id: string
  unitId: string
  jabatan: string
  namaLengkap: string
  noTelp: string
  namaKegiatan: string
  detailKegiatan: string
  jenisKegiatan: 'Dalam kampus' | 'Luar kampus'
  timeline: string
  lokasi: string
  kebutuhanDesain: string[]
  ukuranBanner: string
  temaJudul: string
  caption: string
  status: PosterStatus
  catatanKominfo?: string
  by: string
  tgl: string
}

export type UndanganStatus = 'Akan Dihadiri' | 'Hadir' | 'Tidak Hadir'

export interface UndanganEksternal {
  id: string
  namaAcara: string
  penyelenggara: string
  tgl: string
  waktu: string
  tempat: string
  perwakilan: string
  status: UndanganStatus
  catatan: string
  dokumentasi: string
  videoDurasi?: number
  publikasiIg?: boolean
  by: string
}

export type JobdeskStatus =
  | 'Belum Dikerjakan'
  | 'Sedang Dikerjakan'
  | 'Selesai'

export interface CendrawakuJobdesk {
  id: string
  unitId: string
  judul: string
  deskripsi: string
  pj: string
  tenggat: string
  status: JobdeskStatus
  by: string
}

export type ProkerDivisi = 'Logistik' | 'Acara' | 'Sponsor' | 'PDD'

export interface ProkerPanitia {
  id: string
  prokerId: string
  divisi: ProkerDivisi
  userId?: string | null
  nim: string
  nama: string
  jabatan: 'Koordinator' | 'Staf'
  isTempAccount: boolean
  by: string
}

export interface ProkerJobdesk {
  id: string
  prokerId: string
  divisi: ProkerDivisi
  judul: string
  deskripsi: string
  pj: string
  tenggat: string
  status: JobdeskStatus
  by: string
}

export interface ProkerDetail extends Proker {
  panitia: ProkerPanitia[]
  jobdesks: ProkerJobdesk[]
}
