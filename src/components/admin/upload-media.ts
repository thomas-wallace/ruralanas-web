'use client'

import { adminFetch } from './admin-fetch'

/** Menos que los 4,5 MB que Vercel deja pasar por pedido. */
const PART = 3 * 1024 * 1024

export interface UploadedMedia {
  url: string
  kind: 'image' | 'video'
  /** Número en la biblioteca de WordPress, si se guarda ahí. */
  id?: number
}

/**
 * Sube una foto o un video en partes, en orden (ver `api/admin/medios`). Cada
 * parte se intenta dos veces: repetirla no la duplica. `onProgress` va de 0 a 1.
 */
export async function uploadMedia(
  file: File,
  options: { news?: boolean; onProgress?: (done: number) => void } = {},
): Promise<UploadedMedia> {
  if (!file.size) throw new Error(`«${file.name}» está vacío.`)
  const id = crypto.randomUUID()
  let type = ''

  for (let offset = 0; offset < file.size; offset += PART) {
    const query = new URLSearchParams({
      id,
      desde: String(offset),
      total: String(file.size),
      tipo: type,
      nombre: file.name,
      ...(options.news ? { para: 'noticias' } : {}),
    })
    const send = () =>
      adminFetch(`/api/admin/medios?${query}`, {
        method: 'POST',
        headers: { 'content-type': 'application/octet-stream' },
        body: file.slice(offset, offset + PART),
      }).catch(() => null)

    let response = await send()
    if (!response || response.status >= 500) response = await send()

    const result = (await response?.json().catch(() => null)) as
      | (Partial<UploadedMedia> & { type?: string; error?: string })
      | null
    if (!response?.ok || !result?.type || !result.kind) {
      throw new Error(result?.error ?? `No se pudo subir «${file.name}». Revisá la conexión y probá de nuevo.`)
    }
    type = result.type
    options.onProgress?.(Math.min(1, (offset + PART) / file.size))
    if (result.url) return { url: result.url, kind: result.kind, id: result.id }
  }
  throw new Error(`No se pudo terminar de subir «${file.name}».`)
}
