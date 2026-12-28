/**
 * Salida hacia el CRM.
 *
 *   formulario ──> esta web ──> servicio de integración ──> HubSpot
 *
 * El navegador nunca habla con HubSpot: el token no puede salir del servidor y
 * el CRM tiene que poder cambiarse sin tocar el frontend. El consentimiento
 * viaja con el lead porque hace falta registrarlo en los tres sistemas.
 */

import 'server-only'

import { createHash } from 'node:crypto'

export type LeadSource = 'contacto' | 'newsletter' | 'mayorista' | 'aviso-reposicion'

export interface Lead {
  source: LeadSource
  email: string
  name?: string
  message?: string
  /** Idioma en que la persona escribió: define en qué idioma se le responde. */
  locale: string
  /** Slug del producto, cuando el lead sale de un aviso de reposición. */
  productSlug?: string
  /** Consentimiento explícito para comunicaciones comerciales. */
  marketingConsent: boolean
  /** Texto exacto que aceptó, para poder probar el consentimiento después. */
  consentText?: string
}

export interface LeadResult {
  ok: boolean
  error?: string
}

/** Queda en el registro del servidor: la persona sólo ve "no pudimos enviarlo". */
function failed(error: string): LeadResult {
  console.error('[lead] no se pudo entregar:', error)
  return { ok: false, error }
}

/**
 * Clave de idempotencia: un reenvío del mismo formulario en el día no se
 * duplica, pero otro mensaje de la misma persona, o el aviso de otra pieza, sí
 * entra. Va como hash para que el email no quede en registros.
 */
function idempotencyKey(lead: Lead): string {
  const day = new Date().toISOString().slice(0, 10)
  const content = [lead.email.toLowerCase(), lead.productSlug, lead.message, day]
  return `web:${lead.source}:${createHash('sha256').update(JSON.stringify(content)).digest('hex')}`
}

async function sendToIntegrationService(lead: Lead): Promise<LeadResult> {
  const url = process.env.INTEGRATION_API_URL
  if (!url) return failed('INTEGRATION_API_URL no configurada')

  const token = process.env.INTEGRATION_API_TOKEN

  try {
    const response = await fetch(`${url.replace(/\/$/, '')}/leads`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      // El servicio contesta apenas guarda el dato: si tarda, algo anda mal.
      signal: AbortSignal.timeout(8_000),
      body: JSON.stringify({
        ...lead,
        idempotencyKey: idempotencyKey(lead),
      }),
    })

    if (!response.ok) return failed(`el servicio respondió ${response.status}`)
    return { ok: true }
  } catch (error) {
    return failed(error instanceof Error ? error.message : 'error de red')
  }
}

async function logLead(lead: Lead): Promise<LeadResult> {
  // Sólo para desarrollo sin el servicio levantado: acá el dato no llega a nadie.
  console.info('[lead]', JSON.stringify({ ...lead, email: lead.email.toLowerCase() }))
  return { ok: true }
}

export async function submitLead(lead: Lead): Promise<LeadResult> {
  const sink = process.env.LEADS_SINK ?? 'log'
  return sink === 'http' ? sendToIntegrationService(lead) : logLead(lead)
}
