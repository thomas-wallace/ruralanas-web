/**
 * Formatos de foto y video que acepta el admin. Sin SVG ni HTML: un archivo
 * subido nunca puede ejecutar código en el navegador de quien lo mira.
 */
export const MEDIA_TYPES = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  webm: 'video/webm',
} as const

export type MediaExtension = keyof typeof MEDIA_TYPES

export interface ReadOptions {
  /**
   * Sin caché: lo que está guardado ahora mismo. Lo pide el admin, que tiene
   * que ver lo último; las páginas públicas leen con caché.
   */
  fresh?: boolean
}

/**
 * Un pedazo de una foto o un video. Van por partes porque Vercel corta todo
 * pedido de más de 4,5 MB.
 */
export interface MediaPart {
  /** El mismo en todas las partes de un archivo (UUID). */
  id: string
  /** Byte donde empieza esta parte. */
  offset: number
  /** Tamaño del archivo entero. */
  total: number
  extension: MediaExtension
  /** Nombre original, para reconocerlo en la biblioteca. */
  name: string
  data: Buffer
}

export interface SavedMedia {
  url: string
  /** Número en la biblioteca de WordPress. No existe en el almacén en disco. */
  id?: number
}

/** Lo que tiene que saber hacer un almacén. Agregar otro es implementar esto. */
export interface ContentStore {
  /** `null` si el documento no se guardó nunca. */
  read<T>(name: string, options?: ReadOptions): Promise<T | null>
  /** Reemplaza el documento entero. */
  write(name: string, data: unknown): Promise<void>
  /**
   * Guarda un pedazo de un archivo. Devuelve `null` mientras falten partes y,
   * con la última, el archivo ya publicado.
   */
  savePart(part: MediaPart): Promise<SavedMedia | null>
}
