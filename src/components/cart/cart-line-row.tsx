'use client'

/**
 * Una línea del carrito.
 *
 * El selector de cantidad se apaga cuando `maxUnits` es 1, que con piezas
 * únicas es el caso más frecuente: mostrar un "+" que siempre falla es
 * prometer algo que no existe. En su lugar se muestra la cantidad fija.
 */


import { useCart } from './cart-provider'
import { useFormatPrice } from '@/components/currency/currency-provider'
import { IntentLink } from '@/components/ui/intent-link'
import type { CartLine } from '@/lib/commerce/types'
import type { Dictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'

export function CartLineRow({
  line,
  locale,
  dict,
  compact = false,
}: {
  line: CartLine
  locale: Locale
  dict: Dictionary
  compact?: boolean
}) {
  const formatPrice = useFormatPrice(locale)
  const { setQuantity, remove, busy } = useCart()
  const unique = line.maxUnits <= 1

  return (
    <li className="flex gap-4 border-b border-earth/12 py-4 last:border-b-0">
      <IntentLink
        href={`/${locale}/tienda/${line.slug}`}
        className="block shrink-0 overflow-hidden bg-paper"
        tabIndex={line.slug ? 0 : -1}
      >
        {line.image ? (
          // Imagen del motor o del catálogo: sin next/image porque el origen
          // todavía puede ser un dominio externo no declarado.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={line.image}
            alt={line.name}
            width={compact ? 64 : 96}
            height={compact ? 80 : 120}
            className={`${compact ? 'h-20 w-16' : 'h-30 w-24'} object-cover`}
          />
        ) : (
          <span className={`${compact ? 'h-20 w-16' : 'h-30 w-24'} block`} />
        )}
      </IntentLink>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <IntentLink
          href={`/${locale}/tienda/${line.slug}`}
          className="font-display text-[17px] leading-tight text-earth hover:text-olive"
        >
          {line.name}
        </IntentLink>

        <p className="m-0 font-sans text-[11px] tracking-[0.08em] text-slate uppercase">
          {line.sku}
        </p>

        <div className="mt-1 flex flex-wrap items-center gap-3">
          {unique ? (
            <span className="font-sans text-[11px] tracking-[0.08em] text-slate uppercase">
              {dict.cart.quantity} {line.quantity}
            </span>
          ) : (
            <label className="flex items-center gap-2 font-sans text-[11px] tracking-[0.08em] text-slate uppercase">
              {dict.cart.quantity}
              <select
                value={line.quantity}
                disabled={busy}
                onChange={(event) => void setQuantity(line.key, Number(event.target.value))}
                className="border border-earth/25 bg-transparent px-2 py-1 text-[13px] text-earth disabled:opacity-50"
              >
                {Array.from({ length: line.maxUnits }, (_, index) => index + 1).map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => void remove(line.key)}
            className="cursor-pointer font-sans text-[11px] tracking-[0.08em] text-slate underline underline-offset-4 uppercase hover:text-olive disabled:opacity-50"
          >
            {dict.cart.remove}
          </button>
        </div>
      </div>

      <p className="m-0 shrink-0 font-sans text-[13px] text-earth">
        {formatPrice(line.lineTotal)}
      </p>
    </li>
  )
}
