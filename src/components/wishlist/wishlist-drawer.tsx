'use client'

/**
 * Cajón de la lista de deseos: lo que abre el huso del encabezado.
 *
 * Mismo formato que el del carrito, y nunca los dos a la vez. Agregar una
 * prenda al carrito no la saca de la lista: eso lo decide quien la guardó.
 */

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useCart } from '@/components/cart/cart-provider'
import { cartErrorMessage } from '@/components/cart/messages'
import { useFormatPrice } from '@/components/currency/currency-provider'
import { AvailabilityBadge } from '@/components/shop/availability-badge'
import { QuickAdd } from '@/components/shop/quick-add'
import { IsotipoIcon } from '@/components/ui/isotipo-icon'
import { IntentLink } from '@/components/ui/intent-link'
import type { ProductSummary } from '@/lib/catalog/types'
import type { Dictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import { routes } from '@/lib/routes'

export function WishlistDrawer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { wishlistOpen } = useCart()
  // Montar al abrir hace que cada apertura pida precio y stock de nuevo.
  return wishlistOpen ? <WishlistPanel locale={locale} dict={dict} /> : null
}

function WishlistPanel({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { wishlist, toggleWish, forgetWishes, closeWishlist, lastError } = useCart()
  const formatPrice = useFormatPrice(locale)
  const panel = useRef<HTMLDivElement>(null)
  const [products, setProducts] = useState<ProductSummary[] | null>(null)
  const [failed, setFailed] = useState(false)

  // Lo guardado al abrir. Quitar una prenda no necesita volver a pedir el resto.
  const slugs = useRef(wishlist)

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setFailed(false)
      if (slugs.current.length === 0) {
        setProducts([])
        return
      }
      try {
        const query = new URLSearchParams({ locale, slugs: slugs.current.join(',') })
        const response = await fetch(`/api/favoritos?${query}`, { signal })
        if (!response.ok) throw new Error(String(response.status))
        const body = (await response.json()) as { products: ProductSummary[]; missing: string[] }
        setProducts(body.products)
        if (body.missing.length > 0) forgetWishes(body.missing)
      } catch {
        if (!signal?.aborted) setFailed(true)
      }
    },
    [locale, forgetWishes],
  )

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  // Escape cierra; el foco entra al panel y vuelve al botón que lo abrió.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeWishlist()
    }
    document.addEventListener('keydown', onKey)
    panel.current?.focus()

    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
      opener?.focus()
    }
  }, [closeWishlist])

  const saved = products?.filter((product) => wishlist.includes(product.slug)) ?? []
  const error = cartErrorMessage(dict, lastError)

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button
        type="button"
        aria-label={dict.cart.close}
        onClick={closeWishlist}
        className="absolute inset-0 cursor-pointer bg-earth/40 backdrop-blur-[2px]"
      />

      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={dict.nav.wishlist}
        tabIndex={-1}
        className="relative flex h-full w-full max-w-[420px] flex-col bg-paper text-earth shadow-2xl outline-none"
        // Cualquier enlace del cajón lleva a otra página: se cierra al seguirlo.
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('a')) closeWishlist()
        }}
      >
        <header className="flex items-center justify-between border-b border-earth/15 px-6 py-5">
          <h2 className="m-0 font-display text-[22px] font-medium">{dict.nav.wishlist}</h2>
          <button
            type="button"
            onClick={closeWishlist}
            aria-label={dict.cart.close}
            className="cursor-pointer p-1 leading-none text-earth hover:text-olive"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M5 5l14 14" />
              <path d="M19 5L5 19" />
            </svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6">
          {error && (
            <p role="alert" className="mt-4 mb-0 border-l-2 border-olive bg-olive/8 px-3 py-2 text-[13px] text-olive">
              {error}
            </p>
          )}

          {failed ? (
            <div role="alert" className="py-16 text-center">
              <p className="m-0 text-[14px] leading-relaxed text-slate">{dict.wishlist.error}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="mt-4 cursor-pointer font-sans text-[11px] tracking-[0.12em] text-earth uppercase underline underline-offset-4 hover:text-olive"
              >
                {dict.wishlist.retry}
              </button>
            </div>
          ) : products === null ? (
            <p role="status" className="py-16 text-center text-[14px] text-slate">
              {dict.wishlist.loading}
            </p>
          ) : saved.length === 0 ? (
            <div className="py-16 text-center">
              <IsotipoIcon size={34} className="mx-auto mb-4 text-olive" />
              <p className="m-0 font-display text-[19px] text-earth">{dict.wishlist.empty}</p>
              <p className="mx-auto mt-2 max-w-[28ch] text-[14px] leading-relaxed text-slate">
                {dict.wishlist.emptyHint}
              </p>
              <IntentLink
                href={routes.shop(locale)}
                className="mt-6 inline-block bg-earth px-6 py-3 font-sans text-[11px] tracking-[0.12em] text-paper uppercase hover:bg-olive"
              >
                {dict.wishlist.browse}
              </IntentLink>
            </div>
          ) : (
            <ul className="m-0 list-none p-0">
              {saved.map((product) => (
                <li key={product.slug} className="flex gap-4 border-b border-earth/12 py-5 last:border-b-0">
                  <IntentLink
                    href={routes.product(locale, product.slug)}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="relative block h-30 w-24 shrink-0 overflow-hidden"
                  >
                    <Image src={product.image.src} alt="" fill sizes="96px" className="object-cover" />
                  </IntentLink>

                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                    <IntentLink
                      href={routes.product(locale, product.slug)}
                      className="font-display text-[17px] leading-tight text-earth hover:text-olive"
                    >
                      {product.name}
                    </IntentLink>
                    <span className="font-sans text-sm text-olive">{formatPrice(product.price)}</span>
                    {product.availability.state !== 'in_stock' && (
                      <AvailabilityBadge availability={product.availability} dict={dict} />
                    )}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <QuickAdd product={product} locale={locale} dict={dict} />
                      <button
                        type="button"
                        onClick={() => {
                          toggleWish(product.slug)
                          // El botón desaparece con la fila: el foco no se pierde.
                          panel.current?.focus()
                        }}
                        aria-label={`${dict.cart.remove} · ${product.name}`}
                        className="cursor-pointer font-sans text-[11px] tracking-[0.08em] text-slate uppercase underline underline-offset-4 hover:text-olive"
                      >
                        {dict.cart.remove}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
