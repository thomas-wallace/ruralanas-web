import 'server-only'

/**
 * Lectura de WordPress: la única puerta por la que las páginas públicas leen
 * catálogo, noticias, reseñas y contenido del admin.
 *
 * Existe porque el WordPress vive en un hosting compartido que se satura con
 * pocos pedidos a la vez. Antes cada página pedía lo suyo por su cuenta: abrir
 * la portada precargaba varias fichas y cada una bajaba el catálogo entero.
 *
 *   página → caché compartida (Next) → un pedido por recurso → WordPress
 *                                            └ si falla → última copia buena
 *
 *   1. Caché compartida entre instancias, con vencimiento y etiquetas. Vencida,
 *      se sirve igual y se renueva por detrás.
 *   2. Si varias páginas piden lo mismo a la vez, sale un solo pedido por
 *      instancia y las demás esperan esa respuesta.
 *   3. Cada lectura correcta deja una copia aparte, sin vencimiento y que no se
 *      borra al invalidar. Es la que se sirve si WordPress no contesta.
 *   4. Después de una falla se lo deja descansar unos segundos, nunca hay más
 *      de `MAX_PARALLEL` pedidos a la vez y todos tienen un tiempo límite.
 *
 * Es para mostrar, no para vender: el stock y el precio que valen se piden en
 * vivo al agregar al carrito y al pagar (ver `lib/commerce`).
 */

import { unstable_cache } from 'next/cache'

const MAX_PARALLEL = 4
const TIMEOUT_MS = 15_000
const RETRY_DELAY_MS = 400
/** Cuánto se espera para volver a pedir algo que acaba de fallar. */
const COOLDOWN_MS = 10_000

/** Subirla cuando cambia la forma de lo guardado: descarta lo anterior. */
const CACHE_VERSION = 'wp-1'

interface Shared {
  inflight: Map<string, Promise<unknown>>
  failures: Map<string, { error: unknown; until: number }>
  lastGood: Map<string, unknown>
  active: number
  waiting: (() => void)[]
}

// En `globalThis`: cada ruta compilada puede traer su copia de este módulo, y
// con estados separados no se juntaría nada.
const KEY = Symbol.for('ruralanas.wordpress.read')
const globalWithState = globalThis as typeof globalThis & { [KEY]?: Shared }
const shared: Shared = (globalWithState[KEY] ??= {
  inflight: new Map(),
  failures: new Map(),
  lastGood: new Map(),
  active: 0,
  waiting: [],
})

// ── Transporte ───────────────────────────────────────────────────────────────

async function withSlot<T>(task: () => Promise<T>): Promise<T> {
  // El turno se hereda: quien termina se lo pasa al primero de la fila.
  if (shared.active >= MAX_PARALLEL) await new Promise<void>((resolve) => shared.waiting.push(resolve))
  else shared.active += 1
  try {
    return await task()
  } finally {
    const next = shared.waiting.shift()
    if (next) next()
    else shared.active -= 1
  }
}

const isTransient = (status: number) => status === 429 || status >= 500

/**
 * GET a WordPress, sin caché, con límite de tiempo y un reintento si la falla
 * es pasajera. Devuelve también las respuestas de error: qué significa un 404
 * lo sabe quien pregunta.
 */
export async function wpGet(url: string, headers: Record<string, string> = {}): Promise<Response> {
  const attempt = () =>
    withSlot(async () => {
      const response = await fetch(url, {
        headers: { accept: 'application/json', ...headers },
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      // `fetch` vuelve con la cabecera. El turno se suelta recién con el
      // contenido entero: hasta ahí WordPress sigue ocupado.
      const body = await response.text()
      return new Response(body || null, { status: response.status, headers: response.headers })
    })

  const first = await attempt().catch((error: unknown) => {
    // Si se agotó el tiempo, insistir sólo suma carga y espera.
    if (error instanceof Error && error.name === 'TimeoutError') throw error
    return null
  })
  if (first && !isTransient(first.status)) return first

  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * (1 + Math.random())))
  return attempt()
}

/** `wpGet` para cuando cualquier respuesta que no sea correcta es una falla. */
export async function wpGetJson<T>(url: string): Promise<{ data: T; headers: Headers }> {
  const response = await wpGet(url)
  if (!response.ok) throw new Error(`WordPress respondió ${response.status} en ${new URL(url).pathname}`)
  return { data: (await response.json()) as T, headers: response.headers }
}

// ── Caché ────────────────────────────────────────────────────────────────────

/**
 * `unstable_cache` arma la clave con el código fuente de la función, que cambia
 * de una compilación a otra: cada despliegue perdería la copia buena. Con un
 * texto fijo, la clave depende sólo de `key`.
 */
function stable<T>(load: () => Promise<T>): () => Promise<T> {
  return Object.assign(() => load(), { toString: () => CACHE_VERSION })
}

const copyOf = <T>(key: string, load: () => Promise<T>) =>
  unstable_cache(stable(load), ['copia', key], { revalidate: false })

/** Un pedido por recurso a la vez, y ninguno justo después de una falla. */
function loadOnce<T>(key: string, load: () => Promise<T>): Promise<T> {
  const pending = shared.inflight.get(key) as Promise<T> | undefined
  if (pending) return pending

  const failure = shared.failures.get(key)
  if (failure && failure.until > Date.now()) return Promise.reject(failure.error)

  const started = load()
    .then(
      (value) => {
        shared.failures.delete(key)
        shared.lastGood.set(key, value)
        return value
      },
      (error: unknown) => {
        shared.failures.set(key, { error, until: Date.now() + COOLDOWN_MS })
        throw error
      },
    )
    .finally(() => shared.inflight.delete(key))
  shared.inflight.set(key, started)
  return started
}

export interface CachedRead<T> {
  /** Identifica el recurso, no la página: quien pida lo mismo usa la misma. */
  key: string
  /** Segundos que se considera al día. */
  revalidate: number
  /** Etiquetas que lo invalidan (`revalidateTag`). */
  tags: string[]
  /** Pide el recurso. Tiene que fallar si la respuesta no sirve para guardar. */
  load: () => Promise<T>
}

export async function cachedRead<T>({ key, revalidate, tags, load }: CachedRead<T>): Promise<T> {
  // Cada página pasa por acá aunque comparta el pedido con otra: así Next sabe
  // de qué etiquetas y de qué vencimiento depende.
  const read = unstable_cache(
    stable(async () => {
      const value = await loadOnce(key, load)
      // Dentro de otra caché, `unstable_cache` no lee: siempre pisa la copia.
      await copyOf(key, async () => value)().catch(() => undefined)
      return value
    }),
    [key],
    { revalidate, tags },
  )

  try {
    return await read()
  } catch (error) {
    if (shared.lastGood.has(key)) {
      console.warn(`[wordpress] ${key}: se sirve la última copia buena.`, String(error))
      return shared.lastGood.get(key) as T
    }
    const copy = await copyOf<T>(key, () => Promise.reject(error))()
    console.warn(`[wordpress] ${key}: se sirve la última copia buena.`, String(error))
    return copy
  }
}
