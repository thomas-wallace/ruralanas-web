import 'server-only'

/**
 * Almacén en el WordPress de ruralanas.com (`CONTENT_STORE=wordpress`).
 *
 * Los documentos los guarda el plugin `wordpress/ruralanas-contenido`, en la
 * base de WordPress, y las fotos y videos van a su biblioteca de medios. Así el
 * contenido del admin entra en el mismo backup que los pedidos, y la tienda
 * puede correr en un servidor sin disco propio.
 *
 * La tienda entra con un usuario de rol "Ruralanas · Contenido de la tienda" y
 * una contraseña de aplicación (Usuarios → Perfil → Contraseñas de aplicación):
 * ese rol sólo puede tocar estos documentos y subir archivos. Nunca con un
 * administrador.
 *
 *   CONTENT_WP_USER          usuario de ese rol
 *   CONTENT_WP_APP_PASSWORD  su contraseña de aplicación
 *
 * La dirección es la misma API que ya usa el blog (`WP_API_URL`), sin `/wp/v2`.
 */

import { cachedRead, wpGet } from '@/lib/wordpress/read'
import type { ContentStore, MediaExtension, MediaPart, ReadOptions, SavedMedia } from './types'

/** Etiqueta de caché de un documento. Guardarlo la invalida. */
export const documentTag = (name: string) => `content:${name}`

/** Las páginas públicas vuelven a mirar WordPress cada tanto aunque nadie guarde. */
const REVALIDATE_SECONDS = 300

function restRoot(): string | null {
  const api = process.env.WP_API_URL?.trim()
  return api ? api.replace(/\/wp\/v2\/?$/, '') : null
}

export function wordpressConfigured(): boolean {
  return Boolean(
    restRoot() && process.env.CONTENT_WP_USER?.trim() && process.env.CONTENT_WP_APP_PASSWORD?.trim(),
  )
}

function authorization(): string {
  const user = process.env.CONTENT_WP_USER?.trim() ?? ''
  // WordPress muestra la contraseña de aplicación con espacios; los acepta igual.
  const password = process.env.CONTENT_WP_APP_PASSWORD?.trim() ?? ''
  return `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`
}

/** Mensaje de un error de WordPress, para mostrar en el admin. */
export async function failure(response: Response, what: string): Promise<Error> {
  const body = (await response.json().catch(() => null)) as { message?: string } | null
  const detail = body?.message ? `: ${body.message}` : ''
  return new Error(`WordPress respondió ${response.status} al ${what}${detail}`)
}

/**
 * Pedido autenticado a la API de WordPress. Lo usan este almacén y quien lea
 * otros datos del mismo plugin (los países con ventas, en `lib/world`).
 */
export async function wordpressRequest(
  pathname: string,
  init: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> } = {},
): Promise<Response> {
  const root = restRoot()
  if (!root || !wordpressConfigured()) {
    throw new Error('Falta CONTENT_WP_USER o CONTENT_WP_APP_PASSWORD (o WP_API_URL).')
  }
  const headers = { authorization: authorization(), accept: 'application/json', ...init.headers }
  // Leer pasa por la fila común; una escritura no se reintenta sola.
  if (!init.method || init.method === 'GET') return wpGet(`${root}${pathname}`, headers)
  return fetch(`${root}${pathname}`, { cache: 'no-store', ...init, headers })
}

/** Nombre legible en la biblioteca de medios: el original, sin caracteres raros. */
function libraryName(originalName: string, extension: MediaExtension): string {
  const base = originalName
    .replace(/\.[^.]+$/, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `${base || 'campana'}.${extension}`
}

/**
 * Pasa un pedazo de archivo al plugin, que con el último lo arma y lo guarda en
 * la biblioteca de medios. El id de la biblioteca hace falta para usarlo como
 * imagen destacada de una noticia.
 */
export async function saveLibraryPart(part: MediaPart): Promise<SavedMedia | null> {
  const query = new URLSearchParams({
    desde: String(part.offset),
    total: String(part.total),
    nombre: libraryName(part.name, part.extension),
  })
  const response = await wordpressRequest(`/ruralanas/v1/subidas/${part.id}?${query}`, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'content-type': 'application/octet-stream' },
    body: new Uint8Array(part.data),
  })
  if (!response.ok) throw await failure(response, 'subir el archivo')
  const body = (await response.json()) as { completo?: boolean; id?: number; url?: string }
  if (!body.completo) return null
  if (!body.id || !body.url) throw new Error('WordPress no devolvió la dirección del archivo.')
  return { id: body.id, url: body.url }
}

export const wordpressStore: ContentStore = {
  async read<T>(name: string, options: ReadOptions = {}): Promise<T | null> {
    // Sin configurar: como si nunca se hubiera guardado. El sitio muestra el
    // contenido del código, y el admin avisa al intentar guardar.
    if (!wordpressConfigured()) {
      console.warn(`[content-store] WordPress sin configurar: «${name}» sale del código.`)
      return null
    }

    const load = async (): Promise<T | null> => {
      const response = await wordpressRequest(`/ruralanas/v1/documentos/${name}`)
      if (!response.ok) {
        const error = await failure(response, `leer «${name}»`)
        // Plugin apagado o contraseña vencida: no se arregla solo, y sin esto se
        // caería la tienda entera (el menú mira si hay campañas). El visitante ve
        // el contenido del código; el admin sí recibe el error, para no guardar
        // encima. Una falla pasajera se deja pasar: `cachedRead` sirve lo último
        // que leyó bien en vez de cambiarlo por contenido viejo.
        if (!options.fresh && [401, 403, 404].includes(response.status)) {
          console.error(`[content-store] ${error.message}. Se muestra el contenido del código.`)
          return null
        }
        throw error
      }
      const body = (await response.json()) as { data?: T | null }
      return body.data ?? null
    }

    if (options.fresh) return load()
    return cachedRead({
      key: `${restRoot()}/ruralanas/v1/documentos/${name}`,
      revalidate: REVALIDATE_SECONDS,
      tags: ['content', documentTag(name)],
      load,
    })
  },

  async write(name: string, data: unknown): Promise<void> {
    const response = await wordpressRequest(`/ruralanas/v1/documentos/${name}`, {
      method: 'PUT',
      cache: 'no-store',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data }),
    })
    if (!response.ok) throw await failure(response, `guardar «${name}»`)
  },

  savePart: saveLibraryPart,
}
