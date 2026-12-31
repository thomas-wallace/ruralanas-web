'use client'

import Link from 'next/link'
import { useState, type ComponentProps } from 'react'

/**
 * Enlace que precarga la página cuando alguien muestra intención de abrirla
 * —pasa el mouse, lo enfoca o lo toca— y no por el solo hecho de estar a la
 * vista.
 *
 * Es el que va en listados: con el `<Link>` común, una grilla de dieciocho
 * piezas arma dieciocho fichas en el servidor aunque no se abra ninguna.
 */
export function IntentLink({
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: Omit<ComponentProps<typeof Link>, 'prefetch'>) {
  const [intent, setIntent] = useState(false)

  return (
    <Link
      {...props}
      prefetch={intent ? undefined : false}
      onMouseEnter={(event) => {
        setIntent(true)
        onMouseEnter?.(event)
      }}
      onFocus={(event) => {
        setIntent(true)
        onFocus?.(event)
      }}
      onTouchStart={(event) => {
        setIntent(true)
        onTouchStart?.(event)
      }}
    />
  )
}
