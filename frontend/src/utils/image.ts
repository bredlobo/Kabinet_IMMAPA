export interface CompressedImage {
  file: File
  previewUrl: string
  before: number
  after: number
}

// Kompresi foto nota di sisi klien (maks 1280px, JPEG 0.72) -> menghasilkan File untuk diunggah ke /api/files/upload
export function compressImage(file: File): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const scale = Math.min(1, 1280 / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl)
            if (!blob) {
              reject(new Error('Gagal mengompresi foto nota'))
              return
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'nota'
            const compressedFile = new File([blob], `${baseName}.jpg`, {
              type: 'image/jpeg',
            })
            const previewUrl = URL.createObjectURL(blob)
            resolve({
              file: compressedFile,
              previewUrl,
              before: file.size,
              after: blob.size,
            })
          },
          'image/jpeg',
          0.72,
        )
      } catch (err) {
        URL.revokeObjectURL(objectUrl)
        reject(err)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('File gambar tidak dapat dibaca'))
    }
    img.src = objectUrl
  })
}
