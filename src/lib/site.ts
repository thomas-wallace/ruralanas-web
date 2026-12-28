/**
 * Datos del sitio que se usan en más de un lugar: URL pública, contacto y
 * redes. Salen de variables de entorno cuando cambian entre ambientes, y de
 * acá cuando son de la empresa.
 */

export const site = {
  name: 'Ruralanas',
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ruralanas.com').replace(/\/$/, ''),
  foundingDate: '2003',
  phone: '+59842476969',
  whatsapp: 'https://wa.me/59842476969',
  instagram: 'https://instagram.com/ruralanas',
  locality: 'Punta del Este',
  country: 'UY',
} as const

/** URL absoluta a partir de una ruta del sitio. */
export function absoluteUrl(path: string): string {
  return new URL(path, `${site.url}/`).toString()
}

/**
 * Si los buscadores pueden indexar este despliegue. Sólo el dominio real y sólo
 * si está declarado: una copia en `*.vercel.app`, una dirección de prueba como
 * `nueva.ruralanas.com` o la copia local competirían con ruralanas.com como
 * contenido duplicado. Si falta `NEXT_PUBLIC_SITE_URL` tampoco se indexa: un
 * olvido no puede publicar la prueba en Google. En Vercel, además, tiene que ser
 * el despliegue de producción.
 */
export const siteIndexable =
  Boolean(process.env.NEXT_PUBLIC_SITE_URL) &&
  /^(www\.)?ruralanas\.com$/.test(new URL(site.url).hostname) &&
  (process.env.VERCEL_ENV ?? 'production') === 'production'
