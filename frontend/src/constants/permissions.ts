import type { Action, ProkerStatus, Role, SuratStatus } from '../types'

export const ROLE_PERMISSIONS: Record<Action, Role[]> = {
  'proker.add': ['KETUA', 'WAKIL', 'SEKUM'],
  'proker.status': ['KETUA', 'WAKIL'],
  'surat.approve': ['KETUA', 'WAKIL', 'SEKUM'],
  'finance.add': ['KETUA', 'WAKIL', 'BENDUM', 'BENDIV'],
  'mom.add': [
    'KETUA',
    'WAKIL',
    'SEKUM',
    'KADIV',
    'SEKDIV',
    'BENDIV',
    'PANITIA',
    'ANGGOTA',
    'BENDUM',
  ],
  settings: ['KETUA', 'WAKIL'],
  'rapat.add': ['KETUA', 'WAKIL', 'SEKUM', 'KADIV', 'SEKDIV'],
  'surat.submit': ['KETUA', 'WAKIL', 'SEKUM', 'SEKDIV'],
  sekum: ['KETUA', 'WAKIL', 'SEKUM'],
  export: ['KETUA', 'WAKIL', 'SEKUM', 'BENDUM', 'KADIV', 'SEKDIV', 'BENDIV'],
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

export const SURAT_STEPS: SuratStatus[] = ['Direview', 'Selesai']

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
