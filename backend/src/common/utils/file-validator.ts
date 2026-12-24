import { BadRequestException } from '@nestjs/common'
import { randomUUID } from 'crypto'
import * as path from 'path'

export const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.docx',
  '.doc',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.mp4',
  '.webm',
  '.mov',
])

export const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mov'])

export const MAX_DOC_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB untuk dokumen & foto nota
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024 // 25 MB untuk video undangan (7–15 detik)

export const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
}

function hasMagicBytes(ext: string, buf: Buffer): boolean {
  if (buf.length < 4) return false

  // PDF: %PDF (25 50 44 46)
  if (ext === '.pdf') {
    return (
      buf[0] === 0x25 &&
      buf[1] === 0x50 &&
      buf[2] === 0x44 &&
      buf[3] === 0x46
    )
  }

  // DOCX (ZIP container): PK\x03\x04 (50 4B 03 04)
  if (ext === '.docx') {
    return (
      buf[0] === 0x50 &&
      buf[1] === 0x4b &&
      buf[2] === 0x03 &&
      buf[3] === 0x04
    )
  }

  // Legacy DOC (OLE2 Compound): D0 CF 11 E0
  if (ext === '.doc') {
    return (
      buf[0] === 0xd0 &&
      buf[1] === 0xcf &&
      buf[2] === 0x11 &&
      buf[3] === 0xe0
    )
  }

  // JPEG: FF D8 FF
  if (ext === '.jpg' || ext === '.jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (ext === '.png') {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    )
  }

  // WEBP: RIFF....WEBP
  if (ext === '.webp') {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    )
  }

  // MP4: ISO Base Media File Format -> bytes 4..7 == 'ftyp'
  if (ext === '.mp4') {
    return buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp'
  }

  // MOV (QuickTime): bytes 4..7 == 'ftyp' | 'moov' | 'wide' | 'mdat' | 'free'
  if (ext === '.mov') {
    if (buf.length < 8) return false
    const atom = buf.subarray(4, 8).toString('ascii')
    return (
      atom === 'ftyp' ||
      atom === 'moov' ||
      atom === 'wide' ||
      atom === 'mdat' ||
      atom === 'free'
    )
  }

  // WEBM (EBML / Matroska): 1A 45 DF A3
  if (ext === '.webm') {
    return (
      buf[0] === 0x1a &&
      buf[1] === 0x45 &&
      buf[2] === 0xdf &&
      buf[3] === 0xa3
    )
  }

  return false
}

export interface ValidatedUpload {
  storedName: string
  ext: string
  mimeType: string
  originalName: string
  size: number
}

export function validateUploadedFile(
  originalName: string,
  buffer: Buffer,
): ValidatedUpload {
  if (!originalName || !buffer || buffer.length === 0) {
    throw new BadRequestException('File kosong atau tidak valid')
  }

  const ext = path.extname(originalName).toLowerCase()
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new BadRequestException(
      `Ekstensi file "${ext || '(tanpa ekstensi)'}" tidak diizinkan. Hanya PDF, DOC/DOCX, JPG, PNG, WEBP, MP4, WEBM, MOV.`,
    )
  }

  const maxBytes = VIDEO_EXTENSIONS.has(ext)
    ? MAX_VIDEO_BYTES
    : MAX_DOC_IMAGE_BYTES
  if (buffer.length > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024))
    throw new BadRequestException(
      `Ukuran file melebihi batas maksimal ${maxMb} MB`,
    )
  }

  if (!hasMagicBytes(ext, buffer)) {
    throw new BadRequestException(
      'Isi biner file (magic bytes) tidak cocok dengan ekstensinya. Upload ditolak.',
    )
  }

  return {
    storedName: `${randomUUID()}${ext}`,
    ext,
    mimeType: MIME_BY_EXT[ext] || 'application/octet-stream',
    originalName: path.basename(originalName),
    size: buffer.length,
  }
}
