import 'server-only'

/**
 * Reseñas guardadas en WooCommerce.
 *
 * **Lectura** por la Store API pública (`/products/reviews`): sin clave, sin
 * costo y sin CORS, porque la llamada sale del servidor.
 *
 * **Escritura** por el plugin `wordpress/ruralanas-contenido`, con el mismo
 * usuario que guarda el resto del admin. La API de WooCommerce pediría una clave
 * de lectura/escritura, que también abre productos y pedidos.
 *
 * Verificado el 05-09-2026: `GET /wp-json/wc/store/v1/products/reviews`
 * responde `[]` en la instalación, o sea que el sistema está activo y vacío.
 */

import { stripTags } from '@/lib/catalog/woo-text'
import { wordpressFailure, wordpressRequest } from '@/lib/content-store'
import { cachedRead, wpGetJson } from '@/lib/wordpress/read'
import type { NewReview, ReviewsQuery, ReviewsRepository } from './repository'
import type { Review, ReviewsPage } from './types'

export const REVIEWS_TAG = 'reviews'

/** El máximo que da la Store API por página. */
const PER_PAGE = 100

interface WooReview {
  id: number
  date_created: string
  product_id: number
  product_name: string
  product_permalink: string
  product_image?: { thumbnail?: string; src?: string }
  reviewer: string
  review: string
  rating: number
  verified: boolean
  reviewer_avatar_urls?: Record<string, string>
}

function storeApiBase(): string {
  const url = process.env.WOO_STORE_API_URL
  if (!url) throw new Error('WOO_STORE_API_URL no está configurada.')
  return url.replace(/\/$/, '')
}

function slugFromPermalink(permalink: string): string {
  try {
    const parts = new URL(permalink).pathname.split('/').filter(Boolean)
    return parts[parts.length - 1] ?? ''
  } catch {
    return ''
  }
}

function toReview(raw: WooReview): Review {
  return {
    id: String(raw.id),
    author: stripTags(raw.reviewer || '').trim() || 'Anónimo',
    avatar: raw.reviewer_avatar_urls?.['96'] ?? raw.reviewer_avatar_urls?.['48'],
    text: stripTags(raw.review || ''),
    rating: Math.max(1, Math.min(5, Math.round(raw.rating))),
    publishedAt: raw.date_created,
    verified: Boolean(raw.verified),
    product: raw.product_id
      ? {
          id: String(raw.product_id),
          name: stripTags(raw.product_name || ''),
          slug: slugFromPermalink(raw.product_permalink || ''),
          image: raw.product_image?.thumbnail ?? raw.product_image?.src,
        }
      : undefined,
  }
}

async function fetchReviews(productId?: string): Promise<WooReview[]> {
  const params = new URLSearchParams({ per_page: String(PER_PAGE) })
  if (productId) params.set('product_id', productId)
  const url = `${storeApiBase()}/products/reviews?${params}`

  return cachedRead<WooReview[]>({
    key: url,
    // Una reseña nueva no puede tardar horas en aparecer, pero tampoco hace
    // falta pegarle a WordPress en cada visita. Cinco minutos, y el admin
    // invalida al publicar.
    revalidate: 300,
    tags: [REVIEWS_TAG],
    load: async () => {
      const { data } = await wpGetJson<unknown>(url)
      if (!Array.isArray(data)) throw new Error('Reseñas: respuesta inesperada')
      return data as WooReview[]
    },
  })
}

/**
 * Las de una pieza salen de la lista completa, así todas las fichas comparten
 * un pedido. Si algún día no entran en una página, cada ficha pide las suyas.
 */
async function fetchAll(productId?: string): Promise<WooReview[]> {
  const all = await fetchReviews()
  if (!productId) return all
  if (all.length >= PER_PAGE) return fetchReviews(productId)
  return all.filter((review) => String(review.product_id) === productId)
}

export const wooReviewsRepository: ReviewsRepository = {
  kind: 'woo',

  async list(query: ReviewsQuery): Promise<ReviewsPage> {
    const raw = await fetchAll(query.productId)
    const all = raw.map(toReview)

    // El promedio se calcula sobre TODAS las reseñas, no sobre las que se
    // muestran: un promedio sacado de las tres mejores no es un promedio.
    const count = all.length
    const average = count > 0 ? all.reduce((total, item) => total + item.rating, 0) / count : null

    let visible = [...all].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
    )
    if (query.minRating) visible = visible.filter((item) => item.rating >= query.minRating!)

    return {
      reviews: query.limit ? visible.slice(0, query.limit) : visible,
      summary: { average, count },
      source: 'woo',
    }
  },

  async create(review: NewReview): Promise<Review> {
    const response = await wordpressRequest('/ruralanas/v1/resenas', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        producto: Number(review.productId),
        autor: review.author,
        email: review.email,
        texto: review.text,
        estrellas: review.rating,
      }),
      cache: 'no-store',
    })
    if (!response.ok) throw await wordpressFailure(response, 'guardar la reseña')
    return toReview((await response.json()) as WooReview)
  },
}
