import { NextResponse } from 'next/server'

import { catalog } from '@/lib/catalog'
import { isLocale } from '@/lib/i18n/config'

/**
 * Las prendas de la lista de deseos, con precio y stock actuales.
 *
 *   GET /api/favoritos?locale=es&slugs=a,b → { products, missing }
 *
 * El navegador guarda sólo los slugs: precio, foto y disponibilidad se piden
 * cada vez, para no mostrar una pieza única que ya se vendió. `missing` son
 * las que ya no están en el catálogo.
 */
export const dynamic = 'force-dynamic'

const MAX_SLUGS = 200

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const locale = searchParams.get('locale') ?? ''
  if (!isLocale(locale)) {
    return NextResponse.json({ error: { code: 'invalid_request' } }, { status: 400 })
  }

  const slugs = [...new Set((searchParams.get('slugs') ?? '').split(',').filter(Boolean))].slice(0, MAX_SLUGS)
  const headers = { 'Cache-Control': 'private, no-store' }
  if (slugs.length === 0) return NextResponse.json({ products: [], missing: [] }, { headers })

  try {
    const all = await catalog.listProducts({ locale })
    // Un catálogo vacío es una falla del origen, no que se haya retirado todo:
    // sin esta guarda, el navegador borraría la lista entera.
    if (all.length === 0) throw new Error('catálogo vacío')

    const bySlug = new Map(all.map((product) => [product.slug, product]))
    return NextResponse.json(
      {
        products: slugs.flatMap((slug) => bySlug.get(slug) ?? []),
        missing: slugs.filter((slug) => !bySlug.has(slug)),
      },
      { headers },
    )
  } catch (error) {
    console.error('[favoritos]', error)
    return NextResponse.json({ error: { code: 'upstream' } }, { status: 502, headers })
  }
}
