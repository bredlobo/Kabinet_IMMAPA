import type { Action, ProkerStatus, Role, SuratStatus } from '../types'

export const ROLE_LABELS: Record<Role, string> = {
  KETUA_WAKIL: 'Ketua Umum',
  WAKIL_KETUA: 'Wakil Ketua Umum',
  SEKJEN: 'Sekretaris Jendral',
  SEKRETARIS_INTI: 'Sekretaris Inti',
  BENDAHARA_INTI: 'Bendahara Inti',
  KADIV_KABINET: 'Ketua Divisi',
  DIVISI: 'Anggota Divisi',
  CENDRAWAKU: 'Panitia Cendrawaku',
  KETUA_WAKIL_CENDRAWAKU: 'Ketua Cendrawaku',
  WAKIL_CENDRAWAKU: 'Wakil Ketua Cendrawaku',
  KADIV_CENDRAWAKU: 'Kepala / Wakil Divisi Cendrawaku',
}

export const ROLE_PERMISSIONS: Record<Action, Role[]> = {
  'proker.add': ['KETUA_WAKIL', 'WAKIL_KETUA', 'SEKRETARIS_INTI'],
  'proker.status': [
    'KETUA_WAKIL',
    'WAKIL_KETUA',
    'KADIV_KABINET',
    'KETUA_WAKIL_CENDRAWAKU',
    'WAKIL_CENDRAWAKU',
  ],
  'surat.approve': ['KETUA_WAKIL', 'WAKIL_KETUA', 'SEKJEN', 'SEKRETARIS_INTI'],
  'surat.submit': [
    'KETUA_WAKIL',
    'WAKIL_KETUA',
    'SEKJEN',
    'SEKRETARIS_INTI',
    'KADIV_KABINET',
    'DIVISI',
    'CENDRAWAKU',
    'KETUA_WAKIL_CENDRAWAKU',
    'WAKIL_CENDRAWAKU',
    'KADIV_CENDRAWAKU',
  ],
  sekum: ['KETUA_WAKIL', 'WAKIL_KETUA', 'SEKJEN', 'SEKRETARIS_INTI'],
  'finance.add': [
    'KETUA_WAKIL',
    'WAKIL_KETUA',
    'SEKJEN',
    'BENDAHARA_INTI',
    'KADIV_KABINET',
    'DIVISI',
    'CENDRAWAKU',
    'KETUA_WAKIL_CENDRAWAKU',
    'WAKIL_CENDRAWAKU',
    'KADIV_CENDRAWAKU',
  ],
  'mom.add': [
    'KETUA_WAKIL',
    'WAKIL_KETUA',
    'SEKJEN',
    'SEKRETARIS_INTI',
    'BENDAHARA_INTI',
    'KADIV_KABINET',
    'DIVISI',
    'CENDRAWAKU',
    'KETUA_WAKIL_CENDRAWAKU',
    'WAKIL_CENDRAWAKU',
    'KADIV_CENDRAWAKU',
  ],
  'rapat.add': ['KETUA_WAKIL', 'WAKIL_KETUA'],
  settings: ['KETUA_WAKIL', 'WAKIL_KETUA', 'SEKJEN'],
  export: [
    'KETUA_WAKIL',
    'WAKIL_KETUA',
    'SEKJEN',
    'SEKRETARIS_INTI',
    'BENDAHARA_INTI',
    'KADIV_KABINET',
    'DIVISI',
    'CENDRAWAKU',
    'KETUA_WAKIL_CENDRAWAKU',
    'WAKIL_CENDRAWAKU',
    'KADIV_CENDRAWAKU',
  ],
}

export const PROKER_STATUS_LIST: ProkerStatus[] = [
  'Belum berjalan',
  'Sedang berjalan',
  'Selesai',
  'Batal',
]

export const PROKER_STATUS_CLASS: Record<ProkerStatus, string> = {
  'Belum berjalan': 'bg-white/[0.06] text-navy-200 border border-white/15',
  'Sedang berjalan':
    'bg-navy-600/25 text-navy-200 border border-navy-400/50 shadow-[0_0_12px_rgba(21,121,230,0.35)]',
  Selesai:
    'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40',
  Batal: 'bg-maroon-500/20 text-maroon-300 border border-maroon-300/40',
}

export const SURAT_STATUS_LIST: SuratStatus[] = [
  'Direview',
  'Revisi',
  'Selesai',
  'Batal',
]

export const ROMAN_MONTHS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
]
