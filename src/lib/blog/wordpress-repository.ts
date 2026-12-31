import 'server-only'

/**
 * Blog leído de la API REST pública de WordPress (`/wp-json/wp/v2`).
 *
 * La empresa ya publica sus noticias ahí, así que no hay un segundo lugar
 * donde cargar contenido: se escribe en el admin de WordPress y la web lo
 * muestra sola, con su propio diseño. No hace falta clave: los posts
 * publicados son públicos.
 *
 * Verificado contra `https://ruralanas.com/wp-json/wp/v2` el 17-09-2026:
 * 5 posts, todos en la categoría "Noticias", en español y maquetados con
 * Elementor. TranslatePress también traduce la API cuando se la pide bajo el
 * prefijo del idioma (`/en/wp-json/...`, verificado el 27-09-2026): título,
 * cuerpo y categorías llegan en inglés, así que cada post declara el idioma en
 * que se pidió.
 */

import { cache } from 'react'

import type { BlogRepository } from './repository'
import { dropLeadingImage, sanitizePostHtml } from './sanitize'
import type { BlogCategory, BlogImage, Post, PostPage, PostSummary } from './types'
import { decodeEntities, stripTags } from '@/lib/catalog/woo-text'
import { defaultLocale, type Locale } from '@/lib/i18n/config'
import { localizeWpApiUrl } from '@/lib/i18n/translatepress'
import { cachedRead, wpGetJson } from '@/lib/wordpress/read'

export const BLOG_TAG = 'blog'

// ── Formas de la API ─────────────────────────────────────────────────────────

interface WpRendered {
  rendered: string
}

interface WpTerm {
  id: number
  slug: string
  name: string
  taxonomy: string
}

interface WpMedia {
  source_url: string
  alt_text?: string
  media_details?: {
    width?: number
    height?: number
    sizes?: Record<string, { source_url: string; width: number; height: number }>
  }
}

interface WpPost {
  slug: string
  date_gmt: string
  modified_gmt: string
  title: WpRendered
  excerpt: WpRendered
  content: WpRendered
  _embedded?: {
    'wp:featuredmedia'?: WpMedia[]
    'wp:term'?: WpTerm[][]
  }
}

interface WpCategory {
  id: number
  slug: string
  name: string
  count: number
}

// ── Transporte ───────────────────────────────────────────────────────────────

function baseUrl(): string {
  const url = process.env.WP_API_URL
  if (!url) throw new Error('WP_API_URL no está configurada. Con BLOG_SOURCE=wordpress es obligatoria.')
  return url.replace(/\/$/, '')
}

function siteOrigin(): string {
  return new URL(baseUrl()).origin
}

/**
 * Diez minutos: publicar desde el admin las invalida al instante, y lo que se
 * escribe directo en WordPress aparece solo.
 */
const REVALIDATE_SECONDS = 600

const apiUrl = (path: string, locale: Locale) => `${localizeWpApiUrl(baseUrl(), locale)}${path}`

// ── Texto ────────────────────────────────────────────────────────────────────

/**
 * Los títulos están cargados EN MAYÚSCULAS. Se pasan a mayúscula inicial, y
 * las palabras que en el cuerpo del post aparecen siempre con mayúscula
 * —nombres propios como Ruralanas o Morosoli— la conservan.
 */
function sentenceCase(raw: string, context = ''): string {
  const text = decodeEntities(raw).trim()
  if (/[a-záéíóúñü]/.test(text)) return text

  const words = context.match(/\p{L}+/gu) ?? []
  const lower = new Set(words.filter((word) => word === word.toLocaleLowerCase('es')))
  const proper = new Set(
    words
      .filter((word) => /^\p{Lu}\p{Ll}+$/u.test(word) && !lower.has(word.toLocaleLowerCase('es')))
      .map((word) => word.toLocaleLowerCase('es')),
  )

  const lowered = text.toLocaleLowerCase('es')
  return lowered.replace(/\p{L}+/gu, (word, offset: number) => {
    if (offset === 0 || proper.has(word)) {
      return word.charAt(0).toLocaleUpperCase('es') + word.slice(1)
    }
    return word
  })
}

function plainText(html: string): string {
  return stripTags(html).replace(/\s+/g, ' ').replace(/\s*\[…\]\s*$/, '…').trim()
}

function readingMinutes(html: string): number {
  const words = plainText(html).split(' ').filter(Boolean).length
  return Math.max(1, Math.round(words / 220))
}

// ── Mapeo ────────────────────────────────────────────────────────────────────

function toImage(post: WpPost, title: string): BlogImage | null {
  const media = post._embedded?.['wp:featuredmedia']?.[0]
  if (!media?.source_url) return null

  // El original, sin recortes: next/image genera los tamaños livianos.
  const best = media.media_details?.sizes?.full
  return {
    src: best?.source_url ?? media.source_url,
    alt: decodeEntities(media.alt_text ?? '') || title,
    width: best?.width ?? media.media_details?.width ?? 1200,
    height: best?.height ?? media.media_details?.height ?? 750,
  }
}

/**
 * Categorías del post. El nombre sale de la lista de categorías y no del
 * término embebido: TranslatePress traduce la lista pero deja el embebido en
 * español.
 */
function toCategories(post: WpPost, visible: Map<string, string>): BlogCategory[] {
  const terms = post._embedded?.['wp:term']?.flat() ?? []
  return terms
    .filter((term) => term.taxonomy === 'category' && visible.has(term.slug))
    .map((term) => ({
      slug: term.slug,
      name: sentenceCase(visible.get(term.slug) ?? term.name),
      count: 0,
    }))
}

function toSummary(post: WpPost, visible: Map<string, string>): StoredSummary {
  const context = plainText(post.content.rendered)
  const title = sentenceCase(post.title.rendered, context)
  return {
    slug: post.slug,
    title,
    excerpt: plainText(post.excerpt.rendered),
    publishedAt: `${post.date_gmt}Z`,
    updatedAt: `${post.modified_gmt}Z`,
    image: toImage(post, title),
    categories: toCategories(post, visible),
    readingMinutes: readingMinutes(post.content.rendered),
  }
}

// ── Lectura ──────────────────────────────────────────────────────────────────

/**
 * Sin idioma: español y portugués leen la misma dirección y comparten la copia.
 * Se completa al devolverla.
 */
type StoredSummary = Omit<PostSummary, 'language'>

interface BlogIndex {
  posts: (StoredSummary & { categorySlugs: string[] })[]
  /** Las que sirven para filtrar. */
  categories: BlogCategory[]
}

async function fetchPosts(locale: Locale): Promise<WpPost[]> {
  const page = (number: number) =>
    wpGetJson<WpPost[]>(
      apiUrl(`/posts?per_page=100&page=${number}&_embed=wp:featuredmedia,wp:term`, locale),
    )
  const { data, headers } = await page(1)
  const pages = Number(headers.get('x-wp-totalpages') ?? 1)
  for (let number = 2; number <= pages; number += 1) data.push(...(await page(number)).data)
  return data
}

/**
 * Todas las noticias, sin el cuerpo, y sus categorías: dos pedidos que comparten
 * la portada, el listado, los filtros, las notas y el sitemap.
 *
 * Se descartan la categoría por defecto de WordPress y las que contienen todas
 * las notas ("Noticias"): filtrar por ellas no cambia nada.
 */
const blogIndex = cache((locale: Locale): Promise<BlogIndex> =>
  cachedRead<BlogIndex>({
    key: apiUrl('/posts#indice', locale),
    revalidate: REVALIDATE_SECONDS,
    tags: [BLOG_TAG],
    load: async () => {
      const [posts, { data: all }] = await Promise.all([
        fetchPosts(locale),
        wpGetJson<WpCategory[]>(apiUrl('/categories?per_page=100&hide_empty=true', locale)),
      ])
      const useful = all.filter(
        (category) =>
          category.slug !== 'uncategorized' && category.count > 0 && category.count < posts.length,
      )
      const visible = new Map(useful.map((category) => [category.slug, category.name]))
      return {
        posts: posts.map((post) => ({
          ...toSummary(post, visible),
          categorySlugs: (post._embedded?.['wp:term']?.flat() ?? [])
            .filter((term) => term.taxonomy === 'category')
            .map((term) => term.slug),
        })),
        categories: useful.map((category) => ({
          slug: category.slug,
          name: sentenceCase(category.name),
          count: category.count,
        })),
      }
    },
  }),
)

// ── Repositorio ──────────────────────────────────────────────────────────────

export const wordpressBlogRepository: BlogRepository = {
  async listPosts({ locale, page = 1, perPage = 9, category }): Promise<PostPage> {
    const { posts } = await blogIndex(locale)
    const matching = category ? posts.filter((post) => post.categorySlugs.includes(category)) : posts
    return {
      posts: matching
        .slice((page - 1) * perPage, page * perPage)
        .map(({ categorySlugs: _, ...post }) => ({ ...post, language: locale })),
      total: matching.length,
      totalPages: Math.ceil(matching.length / perPage),
      page,
    }
  },

  async getPost(slug, locale) {
    const summary = (await blogIndex(locale)).posts.find((post) => post.slug === slug)
    // Lo que no está en el índice no se pregunta: una dirección inventada no
    // puede costarle un pedido a WordPress.
    if (!summary) return null

    const url = apiUrl(`/posts?slug=${encodeURIComponent(slug)}&_fields=content`, locale)
    const content = await cachedRead<string | null>({
      key: url,
      revalidate: REVALIDATE_SECONDS,
      tags: [BLOG_TAG],
      load: async () => (await wpGetJson<Pick<WpPost, 'content'>[]>(url)).data[0]?.content.rendered ?? null,
    })
    if (content === null) return null

    const { categorySlugs: _, ...post } = summary
    const html = dropLeadingImage(sanitizePostHtml(content, siteOrigin()), summary.image?.src)
    return { ...post, language: locale, html } satisfies Post
  },

  async listCategories(locale) {
    return (await blogIndex(locale)).categories
  },

  async listSlugs() {
    // Los slugs son los mismos en todos los idiomas.
    return (await blogIndex(defaultLocale)).posts.map((post) => post.slug)
  },
}
