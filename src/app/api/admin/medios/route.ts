/**
 * Subida de fotos y videos desde el admin, por partes: Vercel corta todo pedido
 * de más de 4,5 MB. El navegador las manda en orden (`upload-media.ts`) y con la
 * última responde la dirección del archivo.
 *
 *   POST ?id=<uuid>&desde=<byte>&total=<bytes>&tipo=<extensión>&nombre=<original>
 *        [&para=noticias]   cuerpo: los bytes de la parte
 *
 * El tipo lo deciden los primeros bytes del archivo, no su nombre ni lo que
 * declare el navegador. Se responde con la primera parte y el navegador lo
 * repite en las demás; WordPress vuelve a mirar el archivo armado.
 */

import { NextResponse } from 'next/server'

import { isAdmin } from '@/lib/admin/session'
import { newsAdminAvailable } from '@/lib/blog/admin'
import { MEDIA_TYPES, saveLibraryPart, saveMediaPart, type MediaExtension } from '@/lib/content-store'
import { isVideo, sniffMedia } from '@/lib/content-store/sniff'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
// La última parte espera a que WordPress arme los tamaños de la foto.
export const maxDuration = 60

const MAX_IMAGE = 15 * 1024 * 1024
const MAX_VIDEO = 200 * 1024 * 1024
const MAX_PART = 4 * 1024 * 1024

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(request: Request) {
  if (!isAdmin(request)) return fail('Necesitás iniciar sesión.', 401)

  const query = new URL(request.url).searchParams
  const id = query.get('id') ?? ''
  const offset = Number(query.get('desde'))
  const total = Number(query.get('total'))
  const name = (query.get('nombre') ?? '').slice(0, 200) || 'archivo'
  // Las fotos de las noticias van siempre a WordPress, que es donde viven.
  const news = query.get('para') === 'noticias'

  const data = Buffer.from(await request.arrayBuffer())
  if (
    !/^[a-f0-9-]{36}$/.test(id) ||
    !Number.isInteger(offset) ||
    !Number.isInteger(total) ||
    offset < 0 ||
    data.length === 0 ||
    data.length > MAX_PART ||
    offset + data.length > total
  ) {
    return fail('No llegó bien el archivo. Probá de nuevo.', 400)
  }
  if (news && !newsAdminAvailable()) return fail('Falta conectar con WordPress.', 503)

  const declared = query.get('tipo') ?? ''
  const extension = offset === 0 ? sniffMedia(data) : declared in MEDIA_TYPES ? (declared as MediaExtension) : null
  if (!extension || (news && isVideo(extension))) {
    return fail(`«${name}» no es ${news ? 'una foto JPG, PNG ni WebP' : 'JPG, PNG, WebP, MP4 ni WebM'}.`, 415)
  }
  const video = isVideo(extension)
  if (total > (video ? MAX_VIDEO : MAX_IMAGE)) {
    return fail(`«${name}» pesa demasiado: hasta ${video ? '200' : '15'} MB.`, 413)
  }

  try {
    const part = { id, offset, total, extension, name, data }
    const saved = await (news ? saveLibraryPart(part) : saveMediaPart(part))
    return NextResponse.json({ type: extension, kind: video ? 'video' : 'image', ...(saved ?? {}) })
  } catch (error) {
    console.error('[admin/medios] POST', error)
    return fail(`No se pudo guardar «${name}». ${(error as Error).message}`, 502)
  }
}
