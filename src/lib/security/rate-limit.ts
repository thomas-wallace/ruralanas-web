/**
 * Límite de intentos por ventana de tiempo.
 *
 * `take()` cuenta y decide en el mismo paso, sin esperas en el medio: muchos
 * pedidos en paralelo no pueden pasar todos antes de que se anote el primero.
 *
 * Vive en la memoria del proceso. Con `file` además queda en disco, para que un
 * reinicio no ponga la cuenta en cero. En una plataforma con varias instancias
 * y sin disco común (Vercel) cada una lleva su cuenta: ahí hace falta sumar una
 * regla en el firewall de la plataforma (ver README, «Límites y cabeceras»).
 */

import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'

interface Entry {
  count: number
  until: number
}

/** Tope de claves en memoria: el límite no puede ser una forma de agotarla. */
const MAX_KEYS = 10_000

export class RateLimit {
  private entries = new Map<string, Entry>()
  /** Si el disco falla una vez se sigue en memoria: releer un archivo viejo bajaría la cuenta. */
  private diskFailed = false

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly file?: () => string,
  ) {}

  /** Consume un intento. `false` si ya no quedaban. */
  take(key: string): boolean {
    this.load()
    const now = Date.now()
    const id = hash(key)
    const entry = this.entries.get(id)

    if (entry && entry.until > now) {
      if (entry.count >= this.max) return false
      entry.count += 1
    } else {
      this.prune(now)
      this.entries.set(id, { count: 1, until: now + this.windowMs })
    }
    this.save()
    return true
  }

  /** Devuelve el intento consumido: era legítimo. */
  refund(key: string): void {
    this.load()
    const entry = this.entries.get(hash(key))
    if (!entry) return
    entry.count = Math.max(0, entry.count - 1)
    this.save()
  }

  reset(key: string): void {
    this.load()
    if (this.entries.delete(hash(key))) this.save()
  }

  private prune(now: number): void {
    if (this.entries.size < MAX_KEYS) return
    for (const [key, entry] of this.entries) if (entry.until <= now) this.entries.delete(key)
    // Todas vigentes: sale la más vieja.
    const oldest = this.entries.keys().next().value
    if (this.entries.size >= MAX_KEYS && oldest) this.entries.delete(oldest)
  }

  private load(): void {
    if (!this.file || this.diskFailed) return
    try {
      const saved = JSON.parse(readFileSync(this.file(), 'utf8')) as [string, Entry][]
      this.entries = new Map(saved)
    } catch {
      // Todavía no existe o no hay disco: sigue con lo que hay en memoria.
    }
  }

  private save(): void {
    if (!this.file || this.diskFailed) return
    const file = this.file()
    const temporary = `${file}.${process.pid}.tmp`
    try {
      mkdirSync(path.dirname(file), { recursive: true })
      writeFileSync(temporary, JSON.stringify([...this.entries]))
      renameSync(temporary, file)
    } catch {
      this.diskFailed = true
    }
  }
}

/** Las claves son IPs: se guardan como hash, no en claro. */
function hash(key: string): string {
  return createHash('sha256').update(key).digest('hex').slice(0, 32)
}
