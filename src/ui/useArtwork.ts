import { useEffect, useState } from 'react'
import { platform } from '@platform'

// The catalog has only 146 artwork files; keep their object URLs for this session.
const urls = new Map<string, string>()

/**
 * Artwork uses the same verified cache as offline-kit downloads. The plugin
 * has no media cache: its resource provider serves the library's files directly.
 */
export function useArtwork(url: string | null, sha256: string | null) {
  const [image, setImage] = useState<{ url: string; objectUrl: string } | null>(() => url && sha256 && urls.has(sha256) ? {url, objectUrl: urls.get(sha256)!} : null)
  useEffect(() => {
    if (!url || !sha256) { setImage(null); return }
    const known = urls.get(sha256)
    if (known) { setImage({ url, objectUrl: known }); return }
    setImage(null)
    const mediaCache = platform.mediaCache
    if (!mediaCache) {
      setImage({ url, objectUrl: url })
      return
    }
    let active = true
    let objectUrl: string | undefined
    void mediaCache.fetch(url, sha256).then((bytes) => {
      if (!active) return
      objectUrl = urls.get(sha256) ?? URL.createObjectURL(new Blob([bytes]))
      urls.set(sha256, objectUrl)
      setImage({ url, objectUrl })
    }).catch(() => { /* Keep the text fallback when artwork is unavailable. */ })
    return () => {
      active = false

    }
  }, [url, sha256])
  return image?.url === url ? image.objectUrl : null
}
