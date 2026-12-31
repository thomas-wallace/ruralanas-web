'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { startTransition, useEffect } from 'react'

import { getDictionary, resolveLocale } from '@/lib/i18n'
import { routes } from '@/lib/routes'

/**
 * Lo que se ve si una página no se pudo armar y tampoco había una copia
 * anterior para mostrar. El encabezado, el carrito y el pie siguen en su lugar:
 * se cae la página, no la tienda.
 */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const locale = resolveLocale(usePathname()?.split('/')[1])
  const dict = getDictionary(locale)
  const router = useRouter()

  useEffect(() => {
    console.error('[página]', error.digest ?? error.message)
  }, [error])

  // `reset` solo vuelve a dibujar; los datos los trae `refresh`.
  const retry = () =>
    startTransition(() => {
      router.refresh()
      reset()
    })

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center gap-6 bg-paper px-[var(--spacing-gutter)] pb-20 pt-32 text-center text-earth">
      <title>{`${dict.errorPage.pageTitle} - Ruralanas`}</title>
      <h1 className="m-0 max-w-[620px] font-display text-[clamp(34px,5vw,64px)] font-medium leading-none">
        {dict.errorPage.title}
      </h1>
      <p role="alert" className="m-0 max-w-[420px] text-[16px] leading-relaxed text-slate">
        {dict.errorPage.text}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={retry}
          className="cursor-pointer border border-earth bg-earth px-6 py-3 font-sans text-[11px] tracking-[0.12em] text-paper uppercase transition-colors hover:border-olive hover:bg-olive"
        >
          {dict.errorPage.retry}
        </button>
        <Link
          href={routes.home(locale)}
          className="border border-earth px-6 py-3 font-sans text-[11px] tracking-[0.12em] uppercase transition-colors hover:bg-earth hover:text-paper"
        >
          {dict.notFound.home}
        </Link>
      </div>
    </div>
  )
}
