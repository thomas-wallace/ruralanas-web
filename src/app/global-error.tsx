'use client'

import { usePathname } from 'next/navigation'

import { getDictionary, resolveLocale } from '@/lib/i18n'

/**
 * Última red: sólo aparece si falla el marco del sitio (encabezado, pie), que
 * es donde `error.tsx` ya no llega. Trae sus propios estilos porque en ese caso
 * la hoja del sitio puede no estar.
 */
export default function GlobalError() {
  const locale = resolveLocale(usePathname()?.split('/')[1])
  const { errorPage } = getDictionary(locale)

  return (
    <html lang={locale}>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
          padding: 24,
          textAlign: 'center',
          fontFamily: 'Georgia, serif',
          background: '#f0eeea',
          color: '#5a3d25',
        }}
      >
        <title>{`${errorPage.pageTitle} - Ruralanas`}</title>
        <h1 style={{ margin: 0, fontWeight: 500 }}>{errorPage.title}</h1>
        <p style={{ margin: 0, maxWidth: 420, lineHeight: 1.6 }}>{errorPage.text}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{ padding: '12px 24px', border: 0, background: '#5a3d25', color: '#fff', cursor: 'pointer' }}
        >
          {errorPage.retry}
        </button>
      </body>
    </html>
  )
}
