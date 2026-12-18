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
  User,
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

export const users: User[] = [
  {
    nim: '1101000001',
    nama: 'Ketua & Wakil (Demo)',
    memberships: [{ unitId: '*', role: 'KETUA_WAKIL' }],
  },
  {
    nim: '1101000002',
    nama: 'Sekretaris Inti (Demo)',
    memberships: [{ unitId: 'sekretaris', role: 'SEKRETARIS_INTI' }],
  },
  {
    nim: '1101000003',
    nama: 'Bendahara Inti (Demo)',
    memberships: [{ unitId: 'bendahara', role: 'BENDAHARA_INTI' }],
  },
  {
    nim: '1101000004',
    nama: 'Divisi Seni Budaya (Demo)',
    memberships: [{ unitId: 'senbud', role: 'DIVISI' }],
  },
  {
    nim: '1101000005',
    nama: 'Divisi Pengmas (Demo)',
    memberships: [{ unitId: 'pengmas', role: 'DIVISI' }],
  },
  {
    nim: '1101000006',
    nama: 'Divisi Eksternal (Demo)',
    memberships: [{ unitId: 'eksternal', role: 'DIVISI' }],
  },
  {
    nim: '1101000007',
    nama: 'Divisi Internal (Demo)',
    memberships: [{ unitId: 'internal', role: 'DIVISI' }],
  },
  {
    nim: '1101000008',
    nama: 'Divisi Bisnis & Kreatif (Demo)',
    memberships: [{ unitId: 'bisnis', role: 'DIVISI' }],
  },
  {
    nim: '1101000009',
    nama: 'Cendrawaku (Demo)',
    memberships: [{ unitId: 'cendrawaku', role: 'CENDRAWAKU' }],
  },
  {
    nim: '1101000010',
    nama: 'Divisi Kominfo (Demo)',
    memberships: [{ unitId: 'kominfo', role: 'DIVISI' }],
  },
]

export const periods: Period[] = [
  { id: '2027', label: 'Periode 2027 (Aktif)', active: true },
  { id: '2026', label: 'Periode 2026 (Arsip)', active: false },
]

export const suratSeed: Surat[] = [
  {
    id: 's1',
    jenis: 'Surat Peminjaman',
    perihal: 'Peminjaman Aula Charity I',
    unitId: 'pengmas',
    tujuan: 'Kemahasiswaan',
    ket: '',
    status: 'Direview',
    fileName: 'Surat-Peminjaman-Aula-Charity-I.pdf',
    by: 'Sekdiv Pengmas',
    tgl: '2027-05-20',
  },
  {
    id: 's2',
    jenis: 'Surat Undangan',
    perihal: 'Undangan Mangente',
    unitId: 'eksternal',
    tujuan: 'Mitra',
    ket: '',
    status: 'Selesai',
    nomor: '002/SRT/IMMAPA/V/2027',
    fileName: 'Undangan-Mangente-Final.pdf',
    by: 'Sekdiv Eksternal',
    tgl: '2027-05-10',
  },
]

export const momSeed: Mom[] = [
  {
    id: 'm1',
    nomor: '002/MOM/IMMAPA/V/2027',
    jenis: 'Pleno',
    tgl: '2027-05-12',
    tempat: 'Ruang Sidang',
    unitId: 'sekretaris',
    hadir: ['Ketua (Demo)', 'Sekum (Demo)'],
    agenda: 'Evaluasi Charity I',
    bahas: 'Persiapan dana dan lokasi',
    putusan: 'Lokasi disetujui',
    tasks: [
      {
        nama: 'Kirim proposal',
        pj: 'Sekum (Demo)',
        tenggat: '2027-05-15',
        selesai: false,
      },
    ],
    by: 'Sekum (Demo)',
  },
]

export const rapatSeed: Rapat[] = [
  {
    id: 'r1',
    judul: 'Rapat Divisi Internal',
    tgl: '2027-05-14',
    unitId: 'internal',
    tempat: 'Gedung Kuliah',
  },
]

export const transaksiSeed: Transaksi[] = []

export const membersSeed: Member[] = [
  {
    nim: '1101000001',
    nama: 'Ketua & Wakil (Demo)',
    jabatan: ['Ketua & Wakil'],
    aktif: true,
  },
  {
    nim: '1101000002',
    nama: 'Sekretaris Inti (Demo)',
    jabatan: ['Sekretaris Inti'],
    aktif: true,
  },
  {
    nim: '1101000003',
    nama: 'Bendahara Inti (Demo)',
    jabatan: ['Bendahara Inti'],
    aktif: true,
  },
  {
    nim: '1101000007',
    nama: 'Divisi Internal (Demo)',
    jabatan: ['Divisi Internal'],
    aktif: true,
  },
  {
    nim: '1101000009',
    nama: 'Cendrawaku (Demo)',
    jabatan: ['Cendrawaku'],
    aktif: true,
  },
]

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
