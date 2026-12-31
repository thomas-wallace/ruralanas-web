# Ruralanas · Contenido de la tienda (plugin de WordPress)

Guarda en el WordPress de ruralanas.com lo que se edita desde el admin de la tienda nueva:
campañas, noticias, línea de tiempo de Nosotros, mapa de países, reseñas y sus fotos y
videos. También anota el país de cada pedido pagado, para el mapa. No tiene pantallas: la
tienda le habla por la API REST (`/wp-json/ruralanas/v1/…`).

## Instalar en producción

Cambia WordPress de producción: con respaldo verificado y avisando.

1. **Respaldo.** cPanel → Backup → descargar la base de datos.
2. **Plugin.** WordPress → Plugins → Añadir nuevo → Subir plugin → `ruralanas-contenido.zip`
   → Instalar → Activar. El zip se arma con `python wordpress/empaquetar.py`.
3. **Usuario.** Usuarios → Añadir nuevo:
   - nombre `tienda-contenido`, con un correo propio que no use otra cuenta;
   - contraseña: la que genera WordPress (no hace falta guardarla: no abre el panel);
   - sin tildar "Enviar al usuario un correo";
   - perfil **Ruralanas · Contenido de la tienda**. Nunca Administrador ni Editor.
4. **Contraseña de aplicación.** Usuarios → `tienda-contenido` → Editar → Contraseñas de
   aplicación → nombre `Tienda Vercel` → Añadir. Se muestra una sola vez.
5. **Vercel** → Settings → Environment Variables (Production), como Sensitive:
   `CONTENT_STORE=wordpress`, `CONTENT_WP_USER=tienda-contenido` y
   `CONTENT_WP_APP_PASSWORD` con la del paso 4. `WP_API_URL` ya está. Volver a desplegar.
6. En la tienda: Admin → Mapa → "Buscar países en pedidos anteriores", una vez.

Para cortar el acceso: revocar la contraseña de aplicación, o desactivar el plugin.

Opcional, para que un país nuevo aparezca en el mapa al instante y no en menos de una hora,
en `wp-config.php`:
```php
define('RURALANAS_TIENDA_URL', 'https://ruralanas.com');
define('RURALANAS_REVALIDATE_TOKEN', '<el mismo REVALIDATE_TOKEN de la tienda>');
```

## Qué puede hacer ese usuario

| Puede | No puede |
|---|---|
| Leer y guardar los documentos del admin | Entrar al panel de WordPress ni usar XML-RPC |
| Escribir, publicar y mandar a la papelera noticias | Borrar noticias para siempre |
| Subir fotos (15 MB) y videos (200 MB) | Cambiar o borrar archivos de la biblioteca |
| Publicar reseñas | Editarlas o borrarlas |
| Ver a qué países se vendió | Ver pedidos, clientes, productos, páginas, usuarios o ajustes |

WordPress limpia además el HTML que manda (no tiene `unfiltered_html`).

## Qué guarda y dónde

- Cada documento es una opción `ruralanas_doc_{nombre}` (sin carga automática).
- Fotos y videos, en la biblioteca de medios. Llegan en partes a la carpeta temporal del
  servidor, fuera de la web; lo que quede a medias se borra al otro día.
- Las reseñas, en Productos → Reseñas, como cualquier otra.
- Los países con ventas, en `ruralanas_paises_ventas`: el primer pedido pagado
  ("procesando" o "completado") a cada país. Es idempotente; no cuenta pedidos.
- Desactivar el plugin no rompe la tienda: deja de guardar y el sitio muestra el
  contenido escrito en el código. Borrarlo quita el rol; los datos quedan.
- Las noticias viejas armadas con Elementor: la API marca `ruralanas_builder` y
  el admin no deja cambiar su texto (Elementor lo guarda aparte); sí título,
  foto, bajada, categorías y fecha.
