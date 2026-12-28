/**
 * IP del visitante, sólo de una fuente que él no pueda escribir.
 *
 * `x-forwarded-for` la puede mandar cualquiera en su pedido: vale únicamente si
 * la escribe el proxy que está adelante. Cuál es ese proxy depende de dónde
 * corra la tienda, y se declara con `TRUSTED_PROXY`:
 *
 *   vercel      → `x-vercel-forwarded-for`, que Vercel siempre pisa. Es el valor
 *                 por defecto cuando corre ahí (`VERCEL=1`).
 *   last-hop    → la última IP de `x-forwarded-for`: la que agrega el proxy
 *                 propio (Apache o LiteSpeed de cPanel, nginx). Sólo con
 *                 exactamente un proxy adelante y el puerto de Node cerrado.
 *   (sin valor) → no se confía en nada y devuelve `null`. Quien llama usa
 *                 entonces un límite común a todos: más estricto, no menos.
 */

import { isIP } from 'node:net'

export function clientIp(headers: Headers): string | null {
  const proxy = process.env.TRUSTED_PROXY?.trim() || (process.env.VERCEL === '1' ? 'vercel' : '')

  let candidate: string | undefined
  if (proxy === 'vercel') {
    candidate = headers.get('x-vercel-forwarded-for')?.split(',')[0]
  } else if (proxy === 'last-hop') {
    candidate = headers.get('x-forwarded-for')?.split(',').pop()
  }

  const ip = candidate?.trim() ?? ''
  return isIP(ip) ? bucketAddress(ip) : null
}

/**
 * En IPv6 una sola conexión recibe un bloque /64 entero, o sea millones de
 * direcciones: se cuenta el bloque, no cada dirección.
 */
function bucketAddress(ip: string): string {
  if (isIP(ip) === 4) return ip
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)
  if (mapped?.[1]) return mapped[1]

  const [head = '', tail] = ip.toLowerCase().split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length)
  return [...left, ...Array<string>(zeros).fill('0'), ...right]
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ''))
    .join(':')
}
