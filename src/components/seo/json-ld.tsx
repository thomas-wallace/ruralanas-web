/**
 * Datos estructurados para buscadores.
 *
 * El contenido va dentro de un `<script>`, donde React no escapa. Un texto con
 * `</script>` cargado en un producto o una noticia cerraría el bloque y lo que
 * siga se ejecutaría como parte de la página. Con `<`, `>` y `&` como secuencias
 * `\uXXXX`, el JSON dice exactamente lo mismo y no puede cerrarlo.
 *
 * Todo JSON-LD del sitio pasa por acá: no usar `JSON.stringify` suelto.
 */

const ESCAPES: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
}

export function JsonLd({ data }: { data: object }) {
  const json = JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, (char) => ESCAPES[char] ?? char)
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
