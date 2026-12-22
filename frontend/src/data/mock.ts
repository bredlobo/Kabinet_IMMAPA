import type {
  MasterItem,
  Member,
  Mom,
  Period,
  Proker,
  Rapat,
  Surat,
  Transaksi,
  Unit,
} from '../types'

export const units: Unit[] = [
  { id: 'sekretaris', nama: 'Sekretaris', type: 'INTI' },
  { id: 'bendahara', nama: 'Bendahara', type: 'INTI' },
  { id: 'senbud', nama: 'Seni Budaya', type: 'DIVISI' },
  { id: 'pengmas', nama: 'Pengabdian Masyarakat', type: 'DIVISI' },
  { id: 'eksternal', nama: 'Eksternal', type: 'DIVISI' },
  { id: 'internal', nama: 'Internal', type: 'DIVISI' },
  { id: 'bisnis', nama: 'Bisnis & Kreatif', type: 'DIVISI' },
  { id: 'kominfo', nama: 'Kominfo', type: 'DIVISI' },
  { id: 'cendrawaku', nama: 'Cendrawaku (Inti)', type: 'EVENT' },
  { id: 'cendrawaku-sekretaris', nama: 'Sekretaris Cendrawaku', type: 'EVENT' },
  { id: 'cendrawaku-bendahara', nama: 'Bendahara Cendrawaku', type: 'EVENT' },
  { id: 'cendrawaku-logistik', nama: 'Logistik', type: 'EVENT' },
  { id: 'cendrawaku-acara', nama: 'Acara', type: 'EVENT' },
  { id: 'cendrawaku-danus', nama: 'Dana Usaha', type: 'EVENT' },
  { id: 'cendrawaku-pr', nama: 'Public Relation', type: 'EVENT' },
]

function createProker(
  index: number,
  nama: string,
  unitId: string,
  mulai: string | null,
  selesai: string | null,
  tempat: 'Dalam kampus' | 'Luar kampus',
): Proker {
  return {
    id: `p${index}`,
    nama,
    unitId,
    mulai,
    selesai,
    tempat,
    status: 'Belum berjalan',
  }
}

export const prokerSeed: Proker[] = [
  createProker(1, 'Latihan Dasar Kepemimpinan (LDK)', 'internal', '2027-03-20', '2027-03-21', 'Luar kampus'),
  createProker(2, 'Latihan Rutin Menari I, II, III', 'senbud', '2027-04-07', '2027-04-09', 'Dalam kampus'),
  createProker(3, 'Torang Bagoyang', 'senbud', '2027-04-10', null, 'Luar kampus'),
  createProker(4, 'IMMAPA Belajar I (Pra-UTS Genap)', 'internal', '2027-04-17', '2027-04-18', 'Dalam kampus'),
  createProker(5, 'Workshop', 'bisnis', '2027-05-08', null, 'Dalam kampus'),
  createProker(6, 'Mangente', 'eksternal', '2027-05-29', null, 'Luar kampus'),
  createProker(7, 'Charity I', 'pengmas', '2027-06-05', null, 'Luar kampus'),
  createProker(8, 'IMMAPA Belajar II (Pra-UAS Genap)', 'internal', '2027-06-12', '2027-06-13', 'Dalam kampus'),
  createProker(9, 'Nawi Arigi Pace Mace', 'senbud', '2027-09-18', null, 'Dalam kampus'),
  createProker(10, 'Charity II', 'pengmas', '2027-10-09', null, 'Luar kampus'),
  createProker(11, 'IMMAPA Belajar III (Pra-UTS Ganjil)', 'internal', '2027-10-30', '2027-10-31', 'Dalam kampus'),
  createProker(12, 'Latihan Rutin Menari IV, V, VI', 'senbud', '2027-11-10', '2027-11-12', 'Dalam kampus'),
  createProker(13, 'Pra Event Cendrawaku', 'cendrawaku', '2027-11-13', null, 'Luar kampus'),
  createProker(14, 'Cendrawaku (Main Event)', 'cendrawaku', '2027-11-20', null, 'Dalam kampus'),
]

export const periods: Period[] = [
  { id: '2027', label: 'Periode 2027 (Aktif)', active: true },
  { id: '2026', label: 'Periode 2026 (Arsip)', active: false },
]

export const suratSeed: Surat[] = []

export const momSeed: Mom[] = []

export const rapatSeed: Rapat[] = []

export const transaksiSeed: Transaksi[] = []

export const membersSeed: Member[] = []

export const jenisSuratSeed: MasterItem[] = [
  { nama: 'Proposal', aktif: true, dipakai: false },
  { nama: 'LPJ', aktif: true, dipakai: false },
  { nama: 'TAK', aktif: true, dipakai: false },
  { nama: 'Surat Peminjaman', aktif: true, dipakai: true },
  { nama: 'Surat Undangan', aktif: true, dipakai: true },
  { nama: 'Surat Izin', aktif: true, dipakai: false },
  { nama: 'Dispensasi', aktif: true, dipakai: false },
]

export const jenisRapatSeed: MasterItem[] = [
  { nama: 'Pleno', aktif: true, dipakai: true },
  { nama: 'Inti', aktif: true, dipakai: false },
  { nama: 'Divisi', aktif: true, dipakai: false },
]

export const sumberDanaSeed: MasterItem[] = [
  { nama: 'DAP', aktif: true, dipakai: true },
  { nama: 'Donasi', aktif: true, dipakai: false },
  { nama: 'Sponsor', aktif: true, dipakai: false },
]
