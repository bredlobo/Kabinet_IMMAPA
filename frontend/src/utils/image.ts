export interface CompressedImage {
  url: string
  before: number
  after: number
}

// Kompresi foto nota di sisi klien (maks 1280px, JPEG 0.7)
export function compressImage(file: File): Promise<CompressedImage> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = img.width * scale
      canvas.height = img.height * scale
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)

      const url = canvas.toDataURL('image/jpeg', 0.7)
      resolve({
        url,
        before: file.size,
        after: Math.round(url.length * 0.75),
      })
    }
    img.src = URL.createObjectURL(file)
  })
}
