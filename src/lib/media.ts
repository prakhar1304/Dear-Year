import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Media } from './db'

/** Downscale + re-encode a picked photo so a year of memories stays light on the device. */
export async function compressImage(file: Blob, max = 1600, quality = 0.84): Promise<{ blob: Blob; w: number; h: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions).catch(() => null)
  let source: CanvasImageSource
  let sw: number
  let sh: number
  if (bitmap) {
    source = bitmap
    sw = bitmap.width
    sh = bitmap.height
  } else {
    const img = await loadImg(URL.createObjectURL(file))
    source = img
    sw = img.naturalWidth
    sh = img.naturalHeight
  }
  const scale = Math.min(1, max / Math.max(sw, sh))
  const w = Math.round(sw * scale)
  const h = Math.round(sh * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(source, 0, 0, w, h)
  const blob = await canvasToJpeg(canvas, quality)
  return { blob, w, h }
}

/** toDataURL is synchronous and, in many WebViews, an order of magnitude faster than toBlob. */
export async function canvasToJpeg(canvas: HTMLCanvasElement, quality = 0.84): Promise<Blob> {
  return dataUrlToBlob(canvas.toDataURL('image/jpeg', quality))
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = rej
    img.src = src
  })
}

/** Decode an audio blob into N normalised peaks for drawing a waveform. */
export async function audioPeaks(blob: Blob, n = 56): Promise<{ peaks: number[]; duration: number }> {
  try {
    const ctx = new AudioContext()
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer())
    const data = buf.getChannelData(0)
    const step = Math.floor(data.length / n) || 1
    const peaks: number[] = []
    for (let i = 0; i < n; i++) {
      let max = 0
      for (let j = i * step; j < (i + 1) * step && j < data.length; j += 16) max = Math.max(max, Math.abs(data[j]))
      peaks.push(max)
    }
    const top = Math.max(...peaks, 0.01)
    void ctx.close()
    return { peaks: peaks.map((p) => Math.max(0.06, p / top)), duration: buf.duration }
  } catch {
    return { peaks: Array.from({ length: n }, (_, i) => 0.3 + 0.5 * Math.abs(Math.sin(i * 0.7))), duration: 0 }
  }
}

/** Object URL that is revoked when the blob changes or the component unmounts. */
export function useObjectUrl(blob: Blob | undefined | null): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) {
      setUrl(undefined)
      return
    }
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}

export function useMedia(id: string | undefined): Media | undefined {
  return useLiveQuery(() => (id ? db.media.get(id) : undefined), [id])
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.onerror = rej
    r.readAsDataURL(blob)
  })
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return (await fetch(dataUrl)).blob()
}
