import { MasterCategory, Role } from '@prisma/client'
import { Type } from 'class-transformer'
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator'

import { SAFE_FILE_URL_REGEX } from '../utils/security.utils'

export class LoginDto {
  @IsString()
  @Matches(/^\d{8,15}$/, { message: 'NIM harus berupa 8–15 digit angka' })
  nim: string

  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi' })
  password: string
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(8, { message: 'Password minimal 8 karakter' })
  password: string
}

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refreshToken: string
}

export class CreateProkerDto {
  @IsOptional()
  @IsString()
  periodId?: string

  @IsString()
  @IsNotEmpty()
  unitId: string

  @IsString()
  @IsNotEmpty()
  nama: string

  @IsOptional()
  @IsString()
  mulai?: string | null

  @IsOptional()
  @IsString()
  selesai?: string | null

  @IsString()
  @IsIn(['Dalam kampus', 'Luar kampus'])
  tempat: string

  @IsOptional()
  @IsIn(['Belum berjalan', 'Sedang berjalan', 'Selesai', 'Batal'])
  status?: string
}

export class UpdateProkerStatusDto {
  @IsString()
  @IsIn(['Belum berjalan', 'Sedang berjalan', 'Selesai', 'Batal'])
  status: string
}

export class UpdateProkerDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  unitId?: string

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nama?: string

  @IsOptional()
  @IsString()
  mulai?: string | null

  @IsOptional()
  @IsString()
  selesai?: string | null

  @IsOptional()
  @IsString()
  @IsIn(['Dalam kampus', 'Luar kampus'])
  tempat?: string

  @IsOptional()
  @IsIn(['Belum berjalan', 'Sedang berjalan', 'Selesai', 'Batal'])
  status?: string
}

export class AddProkerPanitiaDto {
  @IsIn(['Logistik', 'Acara', 'Sponsor', 'PDD'])
  divisi: 'Logistik' | 'Acara' | 'Sponsor' | 'PDD'

  @IsString()
  @Matches(/^\d{8,15}$/, { message: 'NIM harus berupa 8–15 digit angka' })
  nim: string

  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi' })
  nama: string

  @IsOptional()
  @IsIn(['Koordinator', 'Staf'])
  jabatan?: 'Koordinator' | 'Staf'
}

export class CreateProkerJobdeskDto {
  @IsIn(['Logistik', 'Acara', 'Sponsor', 'PDD'])
  divisi: 'Logistik' | 'Acara' | 'Sponsor' | 'PDD'

  @IsString()
  @IsNotEmpty({ message: 'Judul job desk wajib diisi' })
  judul: string

  @IsOptional()
  @IsString()
  deskripsi?: string

  @IsOptional()
  @IsString()
  pj?: string

  @IsOptional()
  @IsString()
  tenggat?: string

  @IsOptional()
  @IsIn(['Belum Dikerjakan', 'Sedang Dikerjakan', 'Selesai'])
  status?: 'Belum Dikerjakan' | 'Sedang Dikerjakan' | 'Selesai'
}

export class CreateSuratDto {
  @IsOptional()
  @IsString()
  periodId?: string

  @IsString()
  @IsNotEmpty()
  unitId: string

  @IsString()
  @IsNotEmpty()
  jenis: string

  @IsString()
  @IsNotEmpty()
  perihal: string

  @IsString()
  @IsNotEmpty()
  tujuan: string

  @IsOptional()
  @IsString()
  ket?: string

  @IsOptional()
  @IsString()
  fileName?: string

  @IsOptional()
  @IsString()
  @Matches(SAFE_FILE_URL_REGEX, {
    message: 'URL file tidak valid atau tidak diizinkan',
  })
  fileUrl?: string

  @IsOptional()
  @IsInt()
  @Min(0)
  revisiKe?: number
}

export class UpdateSuratStatusDto {
  @IsIn(['Direview', 'Revisi', 'Selesai', 'Batal'])
  status: 'Direview' | 'Revisi' | 'Selesai' | 'Batal'

  @IsOptional()
  @IsString()
  catatan?: string
}

export class ReplaceSuratFileDto {
  @IsString()
  @IsNotEmpty()
  fileName: string

  @IsString()
  @IsNotEmpty()
  @Matches(SAFE_FILE_URL_REGEX, {
    message: 'URL file tidak valid atau tidak diizinkan',
  })
  fileUrl: string
}

export class UpdateSuratNomorDto {
  @IsString()
  @IsNotEmpty()
  nomor: string
}

export class CreateMomDto {
  @IsOptional()
  @IsString()
  periodId?: string

  @IsOptional()
  @IsString()
  unitId?: string

  @IsString()
  @IsNotEmpty()
  jenis: string

  @IsString()
  @IsNotEmpty()
  tgl: string

  @IsOptional()
  @IsString()
  by?: string

  @IsOptional()
  @IsString()
  nomor?: string

  @IsOptional()
  @IsString()
  tempat?: string

  @IsOptional()
  @IsString()
  rapatId?: string
}

export class MomTaskDto {
  @IsString()
  nama: string

  @IsString()
  pj: string

  @IsString()
  tenggat: string

  @IsBoolean()
  selesai: boolean
}

export class UpdateMomDto {
  @IsOptional()
  @IsString()
  nomor?: string

  @IsOptional()
  @IsString()
  tempat?: string

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  hadir?: string[]

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  izin?: string[]

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tanpaKeterangan?: string[]

  @IsOptional()
  @IsString()
  agenda?: string

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  agendaItems?: string[]

  @IsOptional()
  @IsString()
  bahas?: string

  @IsOptional()
  @IsString()
  putusan?: string

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MomTaskDto)
  tasks?: MomTaskDto[]
}

export class CreateRapatDto {
  @IsOptional()
  @IsString()
  periodId?: string

  @IsString()
  @IsNotEmpty()
  unitId: string

  @IsString()
  @IsNotEmpty()
  judul: string

  @IsString()
  @IsNotEmpty()
  tgl: string

  @IsOptional()
  @IsString()
  tempat?: string
}

export class CreateTransaksiDto {
  @IsOptional()
  @IsString()
  periodId?: string

  @IsString()
  @IsNotEmpty()
  unitId: string

  @IsOptional()
  @IsString()
  prokerId?: string | null

  @IsIn(['Masuk', 'Keluar'])
  tipe: 'Masuk' | 'Keluar'

  @IsOptional()
  @IsString()
  sumber?: string

  @IsString()
  @IsNotEmpty()
  tgl: string

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  nominal: number

  @IsString()
  @IsNotEmpty()
  ket: string

  @IsString()
  @IsNotEmpty()
  nota: string
}

export class CreateMemberDto {
  @IsString()
  @Matches(/^\d{8,15}$/, { message: 'NIM harus berupa 8–15 digit angka' })
  nim: string

  @IsString()
  @IsNotEmpty()
  nama: string

  @IsOptional()
  @IsString()
  unitId?: string

  @IsOptional()
  @IsEnum(Role)
  role?: Role
}

export class UpdateCountersDto {
  @IsOptional()
  @IsString()
  periodId?: string

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  nomorSurat?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  nomorMom?: number
}

export class CreateMasterItemDto {
  @IsEnum(MasterCategory)
  category: MasterCategory

  @IsString()
  @IsNotEmpty()
  nama: string
}

export class CreatePosterRequestDto {
  @IsOptional()
  @IsString()
  periodId?: string

  @IsString()
  @IsNotEmpty()
  unitId: string

  @IsString()
  @IsNotEmpty()
  jabatan: string

  @IsString()
  @IsNotEmpty()
  namaLengkap: string

  @IsString()
  @IsNotEmpty()
  noTelp: string

  @IsString()
  @IsNotEmpty()
  namaKegiatan: string

  @IsString()
  @IsNotEmpty()
  detailKegiatan: string

  @IsIn(['Dalam kampus', 'Luar kampus'])
  jenisKegiatan: 'Dalam kampus' | 'Luar kampus'

  @IsString()
  @IsNotEmpty()
  timeline: string

  @IsString()
  @IsNotEmpty()
  lokasi: string

  @IsArray()
  @IsString({ each: true })
  kebutuhanDesain: string[]

  @IsOptional()
  @IsString()
  ukuranBanner?: string

  @IsString()
  @IsNotEmpty()
  temaJudul: string

  @IsOptional()
  @IsString()
  caption?: string
}

export class UpdatePosterStatusDto {
  @IsIn(['Diajukan', 'Diproses', 'Selesai'])
  status: 'Diajukan' | 'Diproses' | 'Selesai'

  @IsOptional()
  @IsString()
  catatanKominfo?: string
}

export class CreateUndanganDto {
  @IsOptional()
  @IsString()
  periodId?: string

  @IsString()
  @IsNotEmpty()
  namaAcara: string

  @IsString()
  @IsNotEmpty()
  penyelenggara: string

  @IsString()
  @IsNotEmpty()
  tgl: string

  @IsOptional()
  @IsString()
  waktu?: string

  @IsString()
  @IsNotEmpty()
  tempat: string

  @IsString()
  @IsNotEmpty()
  perwakilan: string

  @IsOptional()
  @IsIn(['Akan Dihadiri', 'Hadir', 'Tidak Hadir'])
  status?: 'Akan Dihadiri' | 'Hadir' | 'Tidak Hadir'

  @IsOptional()
  @IsString()
  catatan?: string

  @IsOptional()
  @IsString()
  dokumentasi?: string
}

export class UpdateUndanganStatusDto {
  @IsIn(['Akan Dihadiri', 'Hadir', 'Tidak Hadir'])
  status: 'Akan Dihadiri' | 'Hadir' | 'Tidak Hadir'

  @IsOptional()
  @IsString()
  catatan?: string
}

export class CreateJobdeskDto {
  @IsOptional()
  @IsString()
  periodId?: string

  @IsString()
  @IsNotEmpty()
  unitId: string

  @IsString()
  @IsNotEmpty()
  judul: string

  @IsOptional()
  @IsString()
  deskripsi?: string

  @IsOptional()
  @IsString()
  pj?: string

  @IsOptional()
  @IsString()
  tenggat?: string

  @IsOptional()
  @IsIn(['Belum Dikerjakan', 'Sedang Dikerjakan', 'Selesai'])
  status?: 'Belum Dikerjakan' | 'Sedang Dikerjakan' | 'Selesai'
}

export class UpdateJobdeskStatusDto {
  @IsIn(['Belum Dikerjakan', 'Sedang Dikerjakan', 'Selesai'])
  status: 'Belum Dikerjakan' | 'Sedang Dikerjakan' | 'Selesai'
}

export function parsePagination(pageRaw = '1', limitRaw = '50') {
  const page = Math.max(1, parseInt(pageRaw, 10) || 1)
  const limit = Math.min(100, Math.max(1, parseInt(limitRaw, 10) || 50))
  return { skip: (page - 1) * limit, take: limit }
}
