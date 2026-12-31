import type { NextConfig } from 'next'

import { siteIndexable } from './src/lib/site'

/** Sólo en la copia de prueba: dónde está el WordPress local (ver middleware). */
const wordpressProxy = process.env.WP_PROXY_ORIGIN

const isDev = process.env.NODE_ENV === 'development'

/**
 * Lo que se exige ya: no afecta a scripts ni a imágenes, así que no puede
 * romper una página. Nadie más puede meter la tienda en un marco, ni un HTML
 * inyectado cambiar a dónde apuntan los enlaces o los formularios.
 */
const CSP = ["base-uri 'self'", "object-src 'none'", "frame-ancestors 'self'", "form-action 'self'"].join('; ')

/**
 * La política completa, en modo aviso: el navegador anota en la consola lo que
 * bloquearía, sin bloquearlo. Cuando una pasada por todo el sitio publicado no
 * dé avisos, se pasa a `Content-Security-Policy`. `'unsafe-inline'` hace falta
 * mientras las páginas sean estáticas: Next pone sus datos en scripts en línea.
 */
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://ruralanas.com",
  "media-src 'self' blob: https://ruralanas.com",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? ' ws:' : ''}`,
  'frame-src https://www.youtube-nocookie.com https://www.youtube.com https://youtube.com https://player.vimeo.com',
  CSP,
].join('; ')

/**
 * Páginas de la tienda. Quedan afuera las de WordPress que pasan por acá con
 * `WP_PROXY_ORIGIN` (ver middleware): el checkout de Woo carga las pasarelas de
 * pago desde sus dominios y tiene sus propias cabeceras.
 */
const STORE_PAGES =
  '/((?!api/|_next/|cart|checkout/|my-account|wp-|wc-api/|en/cart|en/checkout/|en/my-account).*)'

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Sin `includeSubDomains`: el correo y Dolibarr viven en subdominios.
          // El navegador la ignora sin HTTPS, así que en local no hace nada.
          { key: 'Strict-Transport-Security', value: 'max-age=15552000' },
          // Vale también para fotos y APIs, que no tienen etiqueta `robots`.
          ...(siteIndexable ? [] : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
        ],
      },
      {
        source: STORE_PAGES,
        headers: [
          { key: 'Content-Security-Policy', value: CSP },
          { key: 'Content-Security-Policy-Report-Only', value: CSP_REPORT_ONLY },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
  reactStrictMode: true,
  // La copia de prueba corre al mismo tiempo que el servidor de desarrollo:
  // cada uno compila en su carpeta para no pisarse la caché.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // WooCommerce usa barra final (`/checkout/`) y redirige si falta. Con el
  // proxy de la copia, Next no tiene que sacarla: se armaría un ciclo.
  skipTrailingSlashRedirect: Boolean(wordpressProxy),
  images: {
    // Formatos modernos primero: el catálogo es 100% foto y el LCP depende de esto.
    formats: ['image/avif', 'image/webp'],
    // Cuánto se guarda cada foto ya achicada. Por defecto es un minuto, y después
    // se vuelve a bajar el original de WordPress. Una foto cambiada en la
    // biblioteca de medios tiene otro nombre de archivo, así que no queda vieja.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Las fotos del catálogo se sirven desde la biblioteca de medios de
    // WordPress mientras el módulo 08 no las reemplace.
    remotePatterns: [
      { protocol: 'https', hostname: 'ruralanas.com', pathname: '/wp-content/uploads/**' },
      // La copia de prueba sirve las fotos desde su propio WordPress.
      ...(wordpressProxy
        ? [{ protocol: 'http' as const, hostname: 'localhost', pathname: '/wp-content/uploads/**' }]
        : []),
    ],
  },
  eslint: {
    // El lint vive en CI, no bloquea el build local.
    ignoreDuringBuilds: true,
  },
}

export default config
