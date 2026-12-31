# Storefront Ruralanas

Web pública de Ruralanas. Next.js 15 (App Router), TypeScript estricto y Tailwind v4.

Es la traducción a código del prototipo de diseño que está en
[`../../front-web/Ruralanas_home/`](../../front-web/Ruralanas_home/): misma paleta, misma
tipografía, mismo relato por capítulos, ahora en componentes mantenibles y con datos
tipados.

## Arrancar

```bash
npm install
cp .env.example .env.local   # los valores por defecto ya funcionan
npm run dev                  # http://localhost:3000 → redirige a /es
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run clean` | Borra `.next` |
| `npm run dev:clean` | Borra `.next` y arranca en desarrollo |

### Si de golpe falla todo

Dos causas, y las dos se ven igual —errores en todas las rutas— pero se arreglan distinto:

1. **`ERR_CONNECTION_REFUSED` en cualquier página.** No hay servidor: `npm run dev`.
2. **`Cannot find module './NNN.js'` o `__webpack_modules__[moduleId] is not a function`.**
   La carpeta `.next` quedó corrupta. No es un error del código: pasa cuando `next build` y
   `next dev` escriben la misma carpeta a la vez. Se arregla con `npm run dev:clean`.

**No correr `npm run build` mientras `npm run dev` está levantado.** Comparten `.next` y se
pisan. Parar el dev primero, o compilar desde otra copia del repo.

## Qué hay hoy

| Ruta | Estado |
|---|---|
| `/[locale]` | Home (v0.2): foto de fondo, tres pilares, adelanto del catálogo con líneas Deco y Cuero, local de Punta del Este con tiendas asociadas, galería de cuatro paneles y últimas noticias del blog |
| `/[locale]/nosotros` | Portada institucional: cifras, quiénes somos, historia, filosofía y equipo |
| `/[locale]/nosotros/[slug]` | Secciones de Nosotros: `materiales`, `artesanas`, `procesos`, `sustentabilidad` y `en-el-mundo` (el mapa de países alcanzados, que antes estaba en la home) |
| `/[locale]/noticias` | Blog: notas publicadas en WordPress, con filtro por tema y paginación |
| `/[locale]/noticias/[slug]` | Nota completa, con el HTML de WordPress saneado y el diseño del sitio |
| `/[locale]/tienda` | Listado con selecciones (Best Sellers, Exclusivos, Carryover), filtros por categoría y color, y dos vistas (grilla y lista). Sin orden por precio. Las piezas agotadas no se muestran salvo con "Ver agotados" (`?agotados=1`); tampoco aparecen en el adelanto del catálogo de la home |
| `/[locale]/tienda/[slug]` | Ficha con galería con zoom (producto, en uso, textura), caja de compra, bloque de proceso, ficha técnica, cuidados, relacionados y "Completá el look" |
| `/[locale]/carrito` | Carrito propio, con cantidades limitadas por el stock real y totales del motor |
| `/[locale]/checkout` | Checkout híbrido: contacto, envío, tarifa elegida y resumen con total real antes de pagar |
| `/[locale]/gracias` | Retorno de la pasarela; muestra el estado real del pedido, no un "gracias" optimista |
| `/[locale]/campanas` · `/[locale]/campanas/[slug]` | Campañas: contenido editorial de moda (fotos y videos). El menú las muestra sólo si hay alguna publicada |
| `/[locale]/admin/ingresar` | Única entrada al admin. Sin sesión, cualquier página del admin redirige acá antes de mostrar nada |
| `/[locale]/admin/noticias` | Admin: escribir, publicar, programar y mandar a la papelera noticias (se guardan en WordPress) |
| `/[locale]/admin/resenas` | Admin: cargar reseñas |
| `/[locale]/admin/nosotros` | Admin: línea de tiempo de «Nuestra historia» |
| `/[locale]/admin/campanas` | Admin: crear, ordenar y publicar campañas; subir fotos y videos |
| `/[locale]/admin/mapa` | Admin: países del mapa de Nosotros (los de las ventas se suman solos) y locales propios |
| `/api/cart` · `/api/checkout` · `/api/orders` | Capa BFF del motor transaccional |
| `/api/admin/*` | Sesión del admin, noticias, reseñas, línea de tiempo, campañas, mapa y subida de medios |
| `/api/medios/[archivo]` | Fotos y videos subidos desde el admin, con pedidos por rango para el video |
| `/api/revalidate` | Invalida caché por etiqueta: `catalog` tras sincronizar stock, `blog` tras publicar una nota |
| `/sitemap.xml` · `/robots.txt` | Generados: productos, Nosotros y notas en los tres idiomas |

Idiomas: ES, EN y PT (portugués de Brasil, ruta `/pt`, `lang="pt-BR"`). FR y DE aparecen
en el selector como planificados; agregarlos es escribir un diccionario más en
`src/lib/i18n/dictionaries/` y un `src/content/about/` más.

**PT no está en TranslatePress de producción** (verificado el 10-10-2026: `/pt/wp-json/`
da 404). Lo que es nuestro está traducido —interfaz, Nosotros, fichas de
`product-copy.ts`, cuidados, envío, colores, talles y categorías—, pero el nombre y la
descripción de las piezas que no están en `product-copy.ts`, y las notas del blog, salen en
español. El día que se active portugués en TranslatePress, se suma `pt` a
`TRANSLATED_IN_WORDPRESS` en `src/lib/i18n/translatepress.ts`. El checkout de Woo tampoco
tiene portugués hasta entonces.

## Dónde se cambia cada cosa

Ningún texto, foto ni URL vive dentro de un componente. Cada cosa tiene un único lugar:

| Qué | Dónde |
|---|---|
| Textos de interfaz y de la home (ES/EN/PT) | `src/lib/i18n/dictionaries/` |
| Fotos, producto destacado y cantidades de la home | `src/content/home.ts` |
| Países del mapa de alcance | Admin → Mapa (la lista inicial está en `src/content/world-reach.ts`) |
| Páginas de Nosotros: secciones, bloques y fotos | `src/content/about/{es,en,pt}.ts` |
| Línea de tiempo de «Nuestra historia» | Admin → Nosotros (no se toca código) |
| Campañas, sus fotos y videos | Admin → Campañas (no se toca código) |
| Fotos en uso y de textura de cada ficha | `src/content/product-media.ts` |
| Técnica, horas y talleres de cada pieza | `src/content/product-process.ts` |
| Exclusivos y Carryover | `src/content/collections.ts` |
| Notas del blog | Admin de WordPress → Entradas (no se toca código) |
| Productos, precios y stock | Dolibarr → WooCommerce (no se toca código) |
| Colores de marca | `src/app/globals.css`, bloque `@theme` |
| Logo | `public/logo.png` (maestro) + `node scripts/generar-logo.mjs` |
| URLs internas | `src/lib/routes.ts` |
| Contacto, redes y URL pública | `src/lib/site.ts` y `NEXT_PUBLIC_SITE_URL` |

**Agregar una sección a Nosotros** es sumar un objeto a `sections` en los dos archivos de
`src/content/about`, con el mismo `slug`. La página, el menú de secciones, las tarjetas, el
footer y el sitemap la toman solos. Los bloques disponibles están tipados en
`src/lib/about/types.ts`; dos de ellos se ocultan mientras no tengan datos reales:
`certifications` (lista vacía) y `artisans` (el catálogo todavía no trae artesanas).

### El logo

El maestro es `public/logo.png`, tal como lo entregó el estudio. **No se usa directamente**:
viene con el trazo en gris `#373435` sobre un fondo **blanco opaco**, y sobre `paper` o
`ash` eso se vería como un recuadro blanco alrededor del logo.

`node scripts/generar-logo.mjs` deriva de él las tres piezas que sí se usan, y hay que
volver a correrlo sólo si cambia el maestro:

| Archivo | Para qué |
|---|---|
| `public/logo-ruralanas.png` | Huso + palabra. Encabezado y pie |
| `public/isotipo.png` | Sólo el huso, para espacios angostos |
| `src/app/icon.png` | Favicon. Next lo toma de esa ruta, no hay que declararlo |

Lo que hace el script es volver transparente el blanco y recortar los márgenes. El alfa sale
de la luminancia de cada píxel, no de un umbral, porque el logo es casi todo curva fina y un
recorte duro le comería el antialiasing. **El color no se toca**: el logo es blanco y negro
y así se usa. Es el único gris del sitio que no sale de la paleta, y es deliberado.

Un detalle de tamaño que no es obvio: el huso es más alto que las letras, así que la palabra
ocupa sólo el **41%** del alto del archivo. Por eso el logo va a 36px en el encabezado —no a
28— para tener la misma presencia que el texto que reemplazó.

### La marca de agua

El huso aparece de fondo, muy tenue, en **tres lugares de Nosotros y en ninguno más**
(`src/components/ui/watermark.tsx`):

| Dónde | Por qué ahí |
|---|---|
| Encabezado de las 5 secciones | Hay vacío real entre las migas y el título, y es un lugar estructural: una vez por página |
| La cita de *Las artesanas* | El único punto donde significa algo: el símbolo del oficio detrás de la voz de quien teje |
| La línea de tiempo de la portada | Un recorrido vertical largo, con el margen derecho vacío |

Tres reglas que conviene no romper al agregar un uso nuevo:

- **Poca cantidad.** Una marca de agua en cada bloque deja de ser un gesto y pasa a ser papel
  tapiz. La tentación es el bloque `cta`, que se repite en las cuatro secciones: ahí
  justamente no va.
- **Grande o nada.** El huso es casi todo trazo fino. Medido: por debajo de unos 250px de
  alto se deshace y se lee como suciedad. Donde el bloque es más bajo que el huso, conviene
  agrandarlo y dejar que `overflow-hidden` corte las dos puntas: queda sólo la espiral, que
  funciona como textura. Con las puntas a la vista parecen un rasguño sobre el texto.
- **Nunca sobre una foto**, y nunca sobre una grilla densa. Sólo sobre fondo liso con aire.

Opacidad: **7% sobre `paper`, 9% sobre `ash`**, que es más oscuro y deja menos margen. Medido
también: al 4% desaparece y al 14% ya pelea con el texto. Va en el gris del logo, sin teñir.

### La paleta

Siete colores y ninguno más. Están en el bloque `@theme` de `src/app/globals.css` y no se
escribe un hex en ningún otro lado:

| Token | Hex | Para qué |
|---|---|---|
| `shell` | `#e4dcce` | Secciones narrativas, cabeceras de página y el pie |
| `paper` | `#f0eeea` | Fondo del cuerpo y de la tienda |
| `ash` | `#ccc7c0` | Bordes y huecos de foto. **No como fondo de texto**, ver abajo |
| `earth` | `#5a3f26` | Títulos, texto principal, botón primario y velo sobre las fotos |
| `olive` | `#806f38` | El dato: precio, volanta, disponibilidad, destacados |
| `caramel` | `#a58057` | Detalles que no cargan información. **Nunca texto ni foco**, ver abajo |
| `slate` | `#656058` | Texto secundario |

El sitio **no tiene bloques oscuros**. La única excepción son los lugares donde el texto va
encima de una foto o del video del hero: ahí el velo sigue siendo oscuro —`earth`, no
negro— porque sin él el texto no se lee. Es una restricción de contraste, no una decisión
de estilo.

Dos reglas que salieron de medir y conviene no volver a romper:

- **`caramel` no se usa como color de texto sobre los tres fondos claros.** Da entre 2,1:1
  y 2,6:1 cuando AA pide 4,5:1. Tampoco sirve como fondo de botón —`earth` encima da
  2,68:1— ni como anillo de foco, que necesita 3:1. Funcionaba cuando el sitio era oscuro.
  Sobre foto o video sí se lee, y ahí se sigue usando.
- **`slate` va entero, sin opacidad.** `text-slate/75` daba 3,5:1 sobre papel; entero da
  5,5:1. La paleta tiene un solo gris, así que hay un solo escalón de texto secundario.
- **`ash` no lleva texto encima.** Es el más oscuro de los tres fondos y no deja margen:
  el gris cae a 3,7:1 y el oliva a 2,9:1. Sirve para bordes y para el hueco que ocupa una
  foto mientras carga. Donde había texto sobre `ash` —el pie del sitio— el fondo pasó a
  `shell`, que da 7,1:1 con `earth` en lugar de 5,8:1.

Contrastes de `earth` sobre cada fondo, por si hace falta decidir rápido: **8,3:1** sobre
`paper`, **7,1:1** sobre `shell`, **5,8:1** sobre `ash`. Los del gris: 5,4 / 4,6 / 3,7.

Ojo con un falso amigo: `merlot` sigue existiendo en `src/lib/catalog/colors.ts`, pero ahí
es el color de una lana teñida —un dato de producto—, no un color de interfaz.

**El mapa se arma solo con las ventas.** Entra todo país de la lista cargada en Admin →
Mapa más todo país con un pedido pagado: el plugin `wordpress/ruralanas-contenido` anota el
país de envío de cada pedido que pasa a "procesando" o "completado", sin que nadie lo cargue.
Desde el admin se agrega un país a mano, se oculta uno (también uno con ventas: si sólo se lo
sacara de la lista, el próximo pedido lo volvería a poner), se editan los locales y se
revisan una vez los pedidos de antes de instalar el plugin. La lista inicial —la que manda
mientras nadie guarde— es `src/content/world-reach.ts`. Las ventas sólo se leen con
`CONTENT_STORE=wordpress`; un país nuevo aparece en el mapa en menos de una hora, o al
instante si WordPress tiene `RURALANAS_TIENDA_URL` y `RURALANAS_REVALIDATE_TOKEN`.

El mapa en sí —`src/lib/world/geometry.ts`— es un archivo generado, no se edita a mano. Lo
produce `node scripts/generar-mapa-mundial.mjs` desde Natural Earth 110m, y sólo hay que
volver a correrlo si se cambia la proyección o el nivel de detalle. Se resolvió así, y no
con una librería de mapas, por tres razones: las fronteras son dato estático, el storefront
no tiene ninguna dependencia de UI, y el SVG lo arma el servidor, de modo que los 118 KB de
siluetas viajan en el HTML y **nunca** en el bundle de JavaScript. Lo único que se hidrata
es la etiqueta que sigue al mouse.

A esa resolución no existen los micro-estados (Singapur, Malta, Andorra). Se dibujan como
nodo con las coordenadas de `COUNTRY_NODES` (`src/content/world-reach.ts`), que ya trae los
habituales; si llega una venta de uno que falte, la consola de desarrollo lo avisa.

**Publicar una nota** se hace en WordPress, como siempre. Aparece en menos de una hora, o
al instante con `POST /api/revalidate { "tags": ["blog"] }`. El HTML de Elementor se limpia
en `src/lib/blog/sanitize.ts`: sólo pasan párrafos, títulos, listas, enlaces, imágenes y
videos de YouTube. Las notas están en español; la versión en inglés lo avisa.

## Arquitectura de datos

### Una sola puerta para leer WordPress

Catálogo, noticias, reseñas y contenido del admin se leen con `cachedRead` (`src/lib/wordpress/read.ts`),
nunca con un `fetch` propio. Caché compartida con etiquetas, un solo pedido por recurso aunque lo pidan
varias páginas a la vez, hasta cuatro pedidos simultáneos y, si WordPress falla, la última copia buena.
Juntar pedidos y limitarlos vale por instancia de servidor; la caché y la copia buena son compartidas.

- El stock y el precio **que valen** se piden en vivo al agregar al carrito y al pagar. Si no se pueden
  confirmar, no se vende.
- En listados se usa `IntentLink`, que precarga al pasar el mouse o tocar, no por estar a la vista.
- Sin ninguna copia para mostrar aparece `src/app/[locale]/error.tsx`, con «Probar de nuevo».


La web **no habla con el ERP ni con el CRM**. Habla con dos puertos, y del otro lado va a
estar el servicio de integración descrito en
[`09-plataforma/servicio-integracion.md`](../../../09-plataforma/servicio-integracion.md).

```
Dolibarr (ERP) ──> servicio de integración ──> [catalog]  ──> páginas
                            ▲                                    │
HubSpot (CRM)  <────────────┴─────────────── [leads]  <── formularios

navegador ──> /api/cart · /api/checkout ──> [commerce] ──> WooCommerce (Store API)
```

**Catálogo** — `src/lib/catalog/`

- `types.ts` — modelo de dominio. Es el contrato que el backend tiene que cumplir.
- `repository.ts` — la interfaz. Todo componente lee por acá.
- `mock-repository.ts` — los 16 productos del prototipo, con la forma del dato real.
- `http-repository.ts` — implementación contra el servicio, ya escrita.

Se cambia de origen con una variable: `CATALOG_SOURCE=mock | woo | http`. Ningún componente
cambia.

- `woo-repository.ts` — **origen activo**. Lee la Store API pública de WooCommerce, que hoy
  ya refleja el stock de Dolibarr. Trae los 18 productos con fotos, precios, categorías,
  disponibilidad y variantes de color. No trae artesana, técnica ni horas de tejido: eso
  llega con el ERP, y hasta entonces la ficha esconde el bloque en vez de inventarlo. Ver
  [D-018](../../../00-estrategia/decisiones.md).

**Comercio** — `src/lib/commerce/`

El carrito, el checkout y los pedidos salen por un tercer puerto, con la misma forma que el
catálogo.

- `types.ts` — modelo del carrito: línea, totales, tarifa de envío, pedido.
- `repository.ts` — la interfaz. Las rutas de API leen y escriben sólo por acá.
- `local-repository.ts` — motor de prototipo: calcula sobre el catálogo, respeta el stock,
  recorre el flujo entero y **no cobra**. Todo pedido suyo viaja con `simulated: true`.
- `woo/` — WooCommerce headless por Store API: `client.ts` (Cart-Token, Nonce y su
  reintento), `sku-map.ts` (sku de Dolibarr → id de Woo) y `repository.ts`.

Se cambia de motor con `COMMERCE_SOURCE=local | woo | woo-hosted`. **El modo activo es
`woo-hosted`**: el carrito se arma acá contra la Store API y el botón de finalizar compra
entrega a `/checkout/` de WooCommerce, que es donde están todas las pasarelas. Un checkout
propio sólo puede cobrar con `bacs` y `ppcp`; ver [D-017](../../../00-estrategia/decisiones.md).

> **Requisito de despliegue.** El carrito viaja al checkout por la cookie de sesión de Woo, y
> una cookie no cruza de un origen a otro. El storefront tiene que servirse desde el mismo
> origen que WooCommerce. En desarrollo, con el storefront en `localhost`, el salto abre el
> checkout vacío: es esperable y la propia página lo avisa.

**El navegador nunca habla con WordPress.** Toda llamada pasa por `/api/cart`,
`/api/checkout` y `/api/orders` de este mismo dominio. Tres consecuencias: no hay que
habilitar CORS en WooCommerce, el dominio de la tienda no se filtra al cliente, y el
`Cart-Token` —que identifica un carrito con stock comprometido— vive en una cookie
`httpOnly` fuera del alcance de cualquier script.

**Reseñas** — `src/lib/reviews/`

Reseñas propias guardadas en WooCommerce ([D-019](../../../00-estrategia/decisiones.md)). Se
leen por la Store API pública —sin clave y sin costo— y se cargan desde
`/[idioma]/admin/resenas`, que las guarda por el plugin `wordpress/ruralanas-contenido`.
WordPress sigue siendo donde se moderan y se borran.

Cada reseña cuelga de una pieza concreta y se ve en su ficha; sin reseñas, la sección no se
dibuja. Una reseña es siempre texto real, con permiso de quien lo escribió.

Para cargarlas alcanza con el usuario de contenido (`CONTENT_WP_USER`,
`CONTENT_WP_APP_PASSWORD`). No se usa una clave de WooCommerce: la de lectura/escritura
también abriría productos y pedidos.

**Acceso al admin** — `src/lib/admin/`

Se entra por `/[locale]/admin/ingresar` con `ADMIN_PASSWORD` (mínimo doce caracteres). La
puerta tiene tres capas, para que no dependa de que una sola esté bien escrita:

1. **Middleware**: sin sesión válida, ninguna página del admin se dibuja (redirige al
   ingreso) y ninguna API de `/api/admin/*` responde (401), salvo la de entrar. Las
   escrituras que no vienen de una página de este mismo sitio se rechazan (403, CSRF).
   Todo el admin sale con `no-store`, `noindex` y `X-Frame-Options: DENY`.
2. **Layout del panel** (`app/[locale]/admin/(panel)/layout.tsx`): vuelve a verificar la
   sesión en el servidor antes de dibujar.
3. **Cada API** verifica con `isAdmin()`.

La sesión es una cookie `httpOnly`, `SameSite=Strict` y, en producción, `Secure` con
prefijo `__Host-`, firmada con la contraseña: dura 8 horas y cambiar la contraseña cierra
todas las sesiones. Límites conocidos: el freno de intentos fallidos vive en la memoria de
cada instancia (en Vercel no se comparte entre instancias), y una contraseña compartida no
dice quién cambió qué. El paso siguiente es entrar con cuentas individuales de WordPress.

**Dolibarr, sólo lectura** — `src/lib/dolibarr/`

Lectura directa del ERP por su API REST, con un usuario que sólo tiene lectura sobre
Productos, Stock y Categorías. El cliente sólo sabe hacer GET, y el token
(`DOLIBARR_API_KEY`) viaja en la cabecera `DOLAPIKEY` desde el servidor: nunca en una URL ni
en el bundle del navegador.

| Ruta | Qué devuelve | Caché |
|---|---|---|
| `GET /api/productos` | `{ total, productos }`: todo lo que está a la venta | 5 min |
| `GET /api/productos/:ref` | Un producto por referencia, con el stock al día. 404 si no existe **o no está a la venta** | 1 min |
| `GET /api/categorias` | `{ total, categorias }` | 1 h |
| `GET /api/imagenes/productos/:ref/:archivo` | La foto, desde disco. Nunca llama al ERP | 1 año, inmutable |

Cada producto sale con `id, sku, nombre, descripcion, precio, precio_sin_iva, iva, stock,
disponible, imagenes, actualizado` y nada más: `transform.ts` arma el objeto de cero, así que
`cost_price`, `pmp` y cualquier campo interno no pueden salir por descuido.

Las fotos se bajan de Dolibarr **una vez** y se guardan en `DOLIBARR_MEDIA_DIR` (por defecto
`.data/dolibarr-media`, fuera de Git). Cada hora se vuelve a listar y sólo se descarga lo
nuevo; el nombre guardado lleva un hash, así que una foto reemplazada en el ERP cambia de
URL. `POST /api/revalidate { "tags": ["catalog"] }` vacía la caché de productos y de fotos.

Los errores salen como `{ error: { code, message } }`: `unauthorized` (token inválido o API
apagada) y `forbidden` (falta un permiso) como 502, porque son configuración nuestra y no del
visitante; `not_found` como 404. El detalle se registra en el servidor, sin el token.

`npm run verificar:dolibarr -- --base http://localhost:3000 --ref <REF>` compara contra el
ERP real: total de productos, stock de una pieza y ausencia del token en respuestas y bundle.

Estas rutas todavía **no alimentan las páginas**: la tienda sigue leyendo de Woo
(`CATALOG_SOURCE=woo`). Conectarlas es un paso aparte, ver
[pendientes](../../../00-estrategia/pendientes.md).

**Leads** — `src/lib/leads/`

Contacto, newsletter y aviso de reposición entran por acciones de servidor, se validan y
salen por `submitLead()`. Con `LEADS_SINK=log` se escriben en consola y no llegan a nadie; con
`http` van al servicio (`09-plataforma/sync`), que los deja en HubSpot. El navegador nunca ve un token.

**Límites y cabeceras** — `src/lib/security/`, `next.config.ts`

- **Ingreso al admin**: 8 intentos por IP y 40 en total cada 15 minutos.
- **Formularios**: 5 envíos por IP y 60 en total cada 10 minutos, campo trampa y largo máximo.
- **La IP no se lee de `x-forwarded-for` a secas**, que la escribe cualquiera: ver
  `TRUSTED_PROXY` en `.env.example`.
- Las cuentas viven en el proceso (las del admin, también en `CONTENT_DATA_DIR`). **En Vercel
  cada instancia lleva la suya**: antes de publicar ahí hay que sumar una regla de límite en su
  firewall para `/api/admin/session`.
- La CSP completa va en modo aviso (`Content-Security-Policy-Report-Only`); se exige una parte.

**Newsletter** — `src/lib/newsletter/`

La franja de suscripción va arriba del pie en todas las páginas públicas (no en carrito,
checkout, gracias ni admin). El alta pasa por `subscribe()`, que la entrega al proveedor de
`NEWSLETTER_PROVIDER`. Hoy hay uno, `crm`: el mismo camino de los leads hacia HubSpot, con
el texto de consentimiento que se mostró. **La plataforma de mailing no está decidida.**
Sumarla es escribir su proveedor en ese archivo; el formulario no cambia. Lo recomendable es
que el alta siga pasando por el servicio de integración y que él la reparta, para que
HubSpot siga siendo el único maestro del contacto.

**Contenido editable desde el admin** — `src/lib/content-store/`

La línea de tiempo de Nosotros, las campañas y el mapa se guardan como documentos JSON en
uno de dos lugares, según `CONTENT_STORE`:

- `wordpress` — **el de producción y Vercel.** En la base del WordPress de ruralanas.com,
  por el plugin `wordpress/ruralanas-contenido`; las fotos y videos van a su biblioteca de
  medios. Entra en el mismo backup que los pedidos y no necesita disco en el servidor de la
  tienda. La tienda se conecta con un usuario de rol «Ruralanas · Contenido de la tienda» y
  una contraseña de aplicación (`CONTENT_WP_USER`, `CONTENT_WP_APP_PASSWORD`); ese usuario
  sólo entra por la API y sólo a lo que la tienda usa. Instalación en
  `wordpress/ruralanas-contenido/README.md`.
- `file` (por defecto) — en el disco (`CONTENT_DATA_DIR`, por defecto `.data/content`), y
  los archivos subidos en `media/`. Sirve en desarrollo; en un servidor propio, la carpeta
  tiene que persistir entre despliegues.

Las fotos (hasta 15 MB) y los videos (hasta 200 MB) suben en partes de 3 MB, porque Vercel
corta todo pedido de más de 4,5 MB; el plugin las une.

Si WordPress rechaza a la tienda (plugin apagado, contraseña vencida), el sitio sigue en pie
con el contenido del código y el admin muestra el error en vez de dejar guardar encima.

Mientras nadie guarde, la línea de tiempo sale de `src/content/about/`, el mapa de
`src/content/world-reach.ts` y las campañas arrancan con un borrador hecho con la sesión de
fotos con modelos de la biblioteca de WordPress.

## Decisiones tomadas al portar

- **Variante de tienda: "Mostrador"** (la 1b del prototipo), con sidebar de filtros en
  escritorio y panel inferior en móvil. La grilla de 4 columnas de la 1a se lee como
  catálogo mayorista; con piezas de 249 USD el aire es parte del producto. La 1c se
  conservó como **vista de lista**, disponible con un toggle.
- **Los filtros viven en la URL**, no en estado de React: la tienda funciona sin
  JavaScript, cada combinación es compartible y Google puede rastrear las categorías.
- **Selecciones de la tienda** (04-11-2026). "Best Sellers" sale de Woo ordenando por
  ventas (`orderby=popularity`); la Store API no expone las cantidades, sólo el orden.
  "Exclusivos" y "Carryover" no existen como dato en Woo ni en Dolibarr y se eligen a mano
  en `src/content/collections.ts`. Una selección vacía no se muestra.
- **Filtro por color en lugar de técnica.** Los colores salen de los términos `pa_color`
  de cada pieza, así que un color nuevo en Woo aparece solo; la muestra se pinta con
  `lib/catalog/colors.ts`. La técnica sigue en el modelo para cuando llegue del ERP, pero
  ya no es filtro.
- **Segunda foto al pasar el mouse.** La tarjeta muestra la foto de la prenda en uso o,
  si no hay, otra toma del producto; nunca la caja de regalo ni un detalle de textura.
  Sólo en dispositivos con puntero; en el celular no cambia.
- **Fotos de la ficha** (04-11-2026). Woo no dice qué muestra cada foto, y las de la
  sesión con modelos están en la biblioteca de medios sin asociar a ningún producto.
  `src/content/product-media.ts` clasifica las de Woo por nombre de archivo y suma las de
  uso. La galería las ordena: principal, en uso, textura, resto y caja. Todas tienen zoom
  (clic o toque, y se recorre con el puntero o arrastrando).
- **Bloque de proceso** debajo de la descripción: horas, técnica y talleres
  involucrados, cada uno sólo si hay dato real. La técnica sale de la descripción de cada
  pieza en Woo; horas y talleres esperan a Ruralanas o al ERP. Todo en
  `src/content/product-process.ts`.
- **"Completá el look"** cierra la ficha de lo que se viste: prendas en stock de la otra
  categoría de prendas (a una ruana, accesorios; a un accesorio, ruanas y chalecos),
  primero las que comparten más colores. La deco y la lana no lo muestran.
- **Fuentes autoalojadas** con `next/font` en vez de la CDN de Google: sin request
  bloqueante a un tercero y sin salto de layout.
- **El scrub por fotogramas del video solo corre en pantallas grandes.** Extraer cien
  frames a memoria en un móvil es caro y el seek encadenado entrecorta en Safari iOS. En
  móvil el video se reproduce en bucle y el marco sigue animándose con el scroll.
- **`stock 1` no lleva etiqueta de "pieza única"** con el catálogo de Woo: se muestra
  como disponible común, y en el carrito la línea dice la cantidad fija. (El catálogo mock
  conserva el estado `last_one`.) Agotado nunca es un callejón sin salida: hay plazo de producción o formulario de
  aviso.
- **Lo que falta producir se ve.** Las fotos, ilustraciones, sellos y el mapa que todavía
  no existen se dibujan como marcos punteados, igual que en el prototipo. Es el inventario
  visible del trabajo del módulo 08.

## Lo que este proyecto todavía no tiene

- Conexión real con WooCommerce. El código del motor está escrito y el flujo funciona de
  punta a punta, pero corre contra el repositorio de prototipo: falta apuntar
  `WOO_STORE_API_URL` a la instalación, conciliar los SKU y probar una compra real con la
  pasarela de cada mercado (módulo 07).
- Analítica del checkout. `add_to_cart`, `begin_checkout` y `add_payment_info` tienen su
  punto de emisión identificado en el flujo; `purchase` se emite desde el servidor al
  confirmarse el pago por webhook, no desde la página de gracias.
- Analítica. Los siete eventos del módulo 05 no están instrumentados: falta decidir el
  destino antes de escribir el `track()`.
- Regalo corporativo.
- Certificados de la lana: el bloque existe en `/nosotros/materiales` y se muestra en cuanto
  se carguen datos verificados.
- Fichas individuales de artesanas: la sección `/nosotros/artesanas` ya las muestra si el
  catálogo las trae, pero hoy no llegan (esperan al ERP y al consentimiento).
- Datos reales. Los nombres y zonas de las artesanas en `mock-repository.ts` son de
  muestra y **requieren consentimiento** antes de publicarse.
