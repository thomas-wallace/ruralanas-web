'use server'

/**
 * Acciones de los formularios. Corren en el servidor: el cliente no ve ni la
 * URL ni el token del servicio de integración.
 */

import { headers } from 'next/headers'

import { subscribe } from '@/lib/newsletter'
import { clientIp } from '@/lib/security/client-ip'
import { RateLimit } from '@/lib/security/rate-limit'

import { submitLead } from './gateway'
import type { LeadSource } from './gateway'

export interface FormState {
  status: 'idle' | 'ok' | 'error'
  message?: string
}

/** Largos máximos. Los formularios los ponen también en el campo (`maxLength`). */
const LIMITS = { email: 254, name: 120, message: 5000, productSlug: 200 }

/**
 * Freno de envíos: 5 por persona y 60 en total cada diez minutos, por
 * formulario. Sin una IP confiable (ver `clientIp`) sólo rige el total: un
 * límite de 5 compartido por todos dejaría afuera a clientes de verdad.
 */
const WINDOW_MS = 10 * 60 * 1000
const perVisitor = new RateLimit(5, WINDOW_MS)
const overall = new RateLimit(60, WINDOW_MS)

async function allowed(source: LeadSource): Promise<boolean> {
  const ip = clientIp(await headers())
  if (ip && !perVisitor.take(`${source}:${ip}`)) return false
  return overall.take(source)
}

/**
 * Campo trampa: invisible para una persona, los bots lo completan. Se les
 * responde que salió bien para que no insistan.
 */
function isBot(formData: FormData): boolean {
  return Boolean(String(formData.get('website') ?? ''))
}

function tooLong(lead: ReturnType<typeof readLead>): boolean {
  return (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).some(
    (field) => (lead[field]?.length ?? 0) > LIMITS[field],
  )
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const MESSAGES = {
  es: {
    invalidEmail: 'Revisá el email, parece incompleto.',
    missingName: 'Necesitamos tu nombre para responderte.',
    missingMessage: 'Contanos qué necesitás.',
    failed: 'No pudimos enviarlo. Probá de nuevo o escribinos por WhatsApp.',
    tooLong: 'El mensaje es demasiado largo. Contanos lo principal y seguimos por email.',
    tooMany: 'Recibimos varios envíos seguidos. Probá de nuevo en unos minutos o escribinos por WhatsApp.',
    contactOk: 'Recibido. Te respondemos dentro de las próximas 24 horas hábiles.',
    newsletterOk: 'Listo. Te vamos a escribir poco y solo cuando valga la pena.',
    restockOk: 'Te avisamos apenas vuelva a estar disponible.',
  },
  en: {
    invalidEmail: 'That email looks incomplete.',
    missingName: 'We need your name to reply.',
    missingMessage: 'Tell us what you need.',
    failed: 'We could not send it. Try again or write to us on WhatsApp.',
    tooLong: 'That message is too long. Tell us the essentials and we will continue by email.',
    tooMany: 'We received several submissions in a row. Try again in a few minutes or write to us on WhatsApp.',
    contactOk: 'Received. We reply within 24 business hours.',
    newsletterOk: 'Done. We write rarely, and only when it is worth it.',
    restockOk: 'We will let you know as soon as it is back.',
  },
  pt: {
    invalidEmail: 'Confira o e-mail, parece incompleto.',
    missingName: 'Precisamos do seu nome para responder.',
    missingMessage: 'Conte para nós do que você precisa.',
    failed: 'Não conseguimos enviar. Tente de novo ou escreva para nós pelo WhatsApp.',
    tooLong: 'A mensagem é longa demais. Conte o principal e continuamos por e-mail.',
    tooMany: 'Recebemos vários envios seguidos. Tente de novo em alguns minutos ou escreva para nós pelo WhatsApp.',
    contactOk: 'Recebido. Respondemos nas próximas 24 horas úteis.',
    newsletterOk: 'Pronto. Vamos escrever pouco e só quando valer a pena.',
    restockOk: 'Avisamos assim que voltar a estar disponível.',
  },
} as const

function dict(locale: string) {
  return locale === 'en' || locale === 'pt' ? MESSAGES[locale] : MESSAGES.es
}

function readLead(formData: FormData, source: LeadSource) {
  return {
    source,
    email: String(formData.get('email') ?? '').trim(),
    name: String(formData.get('name') ?? '').trim() || undefined,
    message: String(formData.get('message') ?? '').trim() || undefined,
    locale: String(formData.get('locale') ?? 'es').slice(0, 5),
    productSlug: String(formData.get('productSlug') ?? '').trim() || undefined,
  }
}

export async function sendContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const lead = readLead(formData, 'contacto')
  const t = dict(lead.locale)

  if (isBot(formData)) return { status: 'ok', message: t.contactOk }
  if (!lead.name) return { status: 'error', message: t.missingName }
  if (!EMAIL.test(lead.email)) return { status: 'error', message: t.invalidEmail }
  if (!lead.message) return { status: 'error', message: t.missingMessage }
  if (tooLong(lead)) return { status: 'error', message: t.tooLong }
  if (!(await allowed('contacto'))) return { status: 'error', message: t.tooMany }

  const result = await submitLead({ ...lead, marketingConsent: false })
  return result.ok
    ? { status: 'ok', message: t.contactOk }
    : { status: 'error', message: t.failed }
}

export async function subscribeNewsletter(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const lead = readLead(formData, 'newsletter')
  const t = dict(lead.locale)

  if (isBot(formData)) return { status: 'ok', message: t.newsletterOk }

  if (tooLong(lead) || !EMAIL.test(lead.email)) return { status: 'error', message: t.invalidEmail }
  if (!(await allowed('newsletter'))) return { status: 'error', message: t.tooMany }

  // Alta a lista = consentimiento explícito de marketing.
  const result = await subscribe({
    email: lead.email,
    locale: lead.locale,
    origin: String(formData.get('origin') ?? 'web').slice(0, 40),
    consentText: String(formData.get('consent') ?? '').slice(0, 300),
  })
  return result.ok
    ? { status: 'ok', message: t.newsletterOk }
    : { status: 'error', message: t.failed }
}

export async function requestRestockAlert(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const lead = readLead(formData, 'aviso-reposicion')
  const t = dict(lead.locale)

  if (isBot(formData)) return { status: 'ok', message: t.restockOk }
  if (tooLong(lead) || !EMAIL.test(lead.email)) return { status: 'error', message: t.invalidEmail }
  if (!(await allowed('aviso-reposicion'))) return { status: 'error', message: t.tooMany }

  const result = await submitLead({ ...lead, marketingConsent: false })
  return result.ok
    ? { status: 'ok', message: t.restockOk }
    : { status: 'error', message: t.failed }
}
