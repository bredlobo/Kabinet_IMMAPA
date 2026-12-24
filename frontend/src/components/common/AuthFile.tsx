import { useEffect, useState } from 'react'
import { api } from '../../services/api'

function useAuthMediaUrl(src: string | undefined) {
  const [blobUrl, setBlobUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!src) {
      setBlobUrl('')
      setError('')
      return
    }
    if (src.startsWith('data:') || src.startsWith('blob:')) {
      setBlobUrl(src)
      setError('')
      return
    }

    let active = true
    let createdUrl = ''
    setLoading(true)
    setError('')

    api
      .fetchAuthenticatedBlobUrl(src)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url)
          return
        }
        createdUrl = url
        setBlobUrl(url)
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Gagal memuat media')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      if (createdUrl) URL.revokeObjectURL(createdUrl)
    }
  }, [src])

  return { blobUrl, loading, error }
}

export function AuthImage({
  src,
  alt,
  className,
}: {
  src: string
  alt: string
  className?: string
}) {
  const { blobUrl, loading, error } = useAuthMediaUrl(src)

  if (loading) {
    return (
      <div
        className={`rounded-xl bg-white/[0.06] animate-pulse min-h-[48px] min-w-[48px] ${className || ''}`}
      />
    )
  }
  if (error || !blobUrl) {
    return (
      <span className="text-xs text-maroon-300">
        {error || 'Gambar gagal dimuat'}
      </span>
    )
  }
  return <img src={blobUrl} alt={alt} className={className} />
}

export function AuthVideo({
  src,
  className,
}: {
  src: string
  className?: string
}) {
  const { blobUrl, loading, error } = useAuthMediaUrl(src)

  if (loading) {
    return (
      <div className="w-full h-44 rounded-xl bg-white/[0.06] animate-pulse grid place-items-center text-xs text-white/55">
        Memuat video terautentikasi...
      </div>
    )
  }
  if (error || !blobUrl) {
    return (
      <p className="text-xs text-maroon-300 bg-maroon-500/15 border border-maroon-300/30 rounded-xl p-3">
        {error || 'Video tidak dapat dimuat'}
      </p>
    )
  }
  return <video src={blobUrl} controls className={className} />
}
