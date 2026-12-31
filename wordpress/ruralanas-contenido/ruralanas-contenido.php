<?php
/**
 * Plugin Name: Ruralanas · Contenido de la tienda
 * Description: Guarda lo que se edita desde el admin de la tienda nueva (línea de tiempo, campañas, mapa de países, noticias, reseñas y sus fotos y videos) y anota a qué países se vende. Sin pantallas propias: la tienda le habla por la API REST.
 * Version: 0.3.0
 * Requires PHP: 8.1
 * Author: Ruralanas
 *
 * Por qué vive en WordPress: la tienda nueva puede correr en un servidor sin
 * disco propio (Vercel). WordPress ya tiene base de datos, backup y biblioteca
 * de medios, así que el contenido del admin se guarda acá, junto al resto.
 *
 * Qué hace, y nada más:
 *   · Documentos JSON por nombre (`/wp-json/ruralanas/v1/documentos/{nombre}`),
 *     guardados como opciones de WordPress que no se cargan en cada página.
 *   · Países con ventas (`/wp-json/ruralanas/v1/paises-ventas`): cada pedido
 *     pagado anota su país de envío. Es lo que alimenta el mapa de Nosotros.
 *   · Fotos y videos por partes (`/wp-json/ruralanas/v1/subidas/{id}`): la tienda
 *     corre en Vercel, que no deja pasar más de 4,5 MB por pedido.
 *   · Reseñas (`POST /wp-json/ruralanas/v1/resenas`), sin una clave de
 *     WooCommerce: la de escritura también abriría productos y pedidos.
 *   · Un rol "Ruralanas · Contenido de la tienda" que puede leer y escribir
 *     estos documentos, subir archivos a la biblioteca y escribir, publicar y
 *     mandar a la papelera noticias (entradas). Nada más: ni páginas, ni
 *     productos, ni pedidos, ni ajustes, ni HTML sin filtrar. Sólo entra por la
 *     API y sólo a las rutas que la tienda usa: no abre el panel. Con ese usuario y
 *     una contraseña de aplicación se conecta la tienda: nunca con un
 *     administrador.
 *
 * Desactivarlo no rompe la tienda: el admin deja de guardar y el sitio muestra
 * el contenido escrito en el código. Los datos quedan en la base hasta que se
 * borre el plugin.
 */

if (!defined('ABSPATH')) {
	exit;
}

const RURALANAS_CONTENIDO_VERSION = '0.3.0';
const RURALANAS_CONTENIDO_CAP = 'manage_ruralanas_content';
const RURALANAS_CONTENIDO_ROLE = 'ruralanas_contenido';
const RURALANAS_CONTENIDO_DOC = 'ruralanas_doc_';
const RURALANAS_CONTENIDO_VENTAS = 'ruralanas_paises_ventas';
/** Un documento entero no pasa de 1 MB: es texto, las fotos van a la biblioteca. */
const RURALANAS_CONTENIDO_MAX = 1048576;
/** Estados de un pedido pagado. En espera (transferencia sin confirmar) no cuenta. */
const RURALANAS_CONTENIDO_PAGADO = ['processing', 'completed'];
/** Tope de un archivo: el mismo que anuncia el admin de la tienda. */
const RURALANAS_CONTENIDO_MAX_FOTO = 15 * 1048576;
const RURALANAS_CONTENIDO_MAX_VIDEO = 200 * 1048576;

// ── Rol y permiso ────────────────────────────────────────────────────────────

/**
 * Se crea al cargar y no al activar: así también queda bien si el plugin se
 * copia a mano o se actualiza sin pasar por "Activar". Sólo escribe cuando
 * cambia la versión.
 */
add_action('init', 'ruralanas_contenido_roles');

function ruralanas_contenido_roles(): void {
	if (get_option('ruralanas_contenido_roles') === RURALANAS_CONTENIDO_VERSION) {
		return;
	}
	$admin = get_role('administrator');
	if ($admin) {
		$admin->add_cap(RURALANAS_CONTENIDO_CAP);
	}
	remove_role(RURALANAS_CONTENIDO_ROLE);
	add_role(RURALANAS_CONTENIDO_ROLE, 'Ruralanas · Contenido de la tienda', [
		'read'                     => true,
		'upload_files'             => true,
		RURALANAS_CONTENIDO_CAP    => true,
		// Noticias (entradas), también las que escribió otra persona. Sin
		// `unfiltered_html`: WordPress limpia el HTML que llega.
		'edit_posts'               => true,
		'edit_others_posts'        => true,
		'edit_published_posts'     => true,
		'publish_posts'            => true,
		'delete_posts'             => true,
		'delete_others_posts'      => true,
		'delete_published_posts'   => true,
	]);
	update_option('ruralanas_contenido_roles', RURALANAS_CONTENIDO_VERSION, true);
}

register_uninstall_hook(__FILE__, 'ruralanas_contenido_uninstall');

/** Al borrar el plugin (no al desactivarlo) se van el rol y el permiso. Los datos quedan. */
function ruralanas_contenido_uninstall(): void {
	remove_role(RURALANAS_CONTENIDO_ROLE);
	$admin = get_role('administrator');
	if ($admin) {
		$admin->remove_cap(RURALANAS_CONTENIDO_CAP);
	}
	delete_option('ruralanas_contenido_roles');
}

function ruralanas_contenido_can(): bool {
	return current_user_can(RURALANAS_CONTENIDO_CAP);
}

// ── Hasta dónde llega el usuario de la tienda ────────────────────────────────
//
// Los permisos de WordPress son gruesos: quien edita entradas ajenas también
// puede borrar fotos ajenas o tocar otros contenidos que se apoyan en los mismos
// permisos (plantillas de Elementor, por ejemplo). Si la contraseña de la tienda
// se filtrara, esto es lo único que abriría.

function ruralanas_contenido_es_la_tienda($user): bool {
	return $user instanceof WP_User && in_array(RURALANAS_CONTENIDO_ROLE, (array) $user->roles, true);
}

/** Método → rutas que usa la tienda. Todo lo demás se rechaza. */
const RURALANAS_CONTENIDO_RUTAS = [
	'GET'    => '#^/(ruralanas/v1/.+|wp/v2/(posts|media|categories)(/\d+)?)$#',
	'POST'   => '#^/(ruralanas/v1/.+|wp/v2/posts(/\d+)?)$#',
	'PUT'    => '#^/ruralanas/v1/.+$#',
	'DELETE' => '#^/wp/v2/posts/\d+$#',
];

add_filter('rest_pre_dispatch', function ($result, $server, $request) {
	if ($result !== null || !ruralanas_contenido_es_la_tienda(wp_get_current_user())) {
		return $result;
	}
	$allowed = RURALANAS_CONTENIDO_RUTAS[$request->get_method()] ?? null;
	$forever = $request->get_method() === 'DELETE' && rest_sanitize_boolean($request->get_param('force') ?? false);
	if ($allowed && !$forever && preg_match($allowed, untrailingslashit($request->get_route()))) {
		return $result;
	}
	return new WP_Error('ruralanas_fuera_de_alcance', 'El usuario de la tienda no puede hacer esto.', ['status' => 403]);
}, 10, 3);

/**
 * Ni el panel ni XML-RPC: este usuario sólo sirve para la API. La contraseña de
 * aplicación no pasa por acá, así que la tienda entra igual.
 */
add_filter('authenticate', function ($user) {
	return ruralanas_contenido_es_la_tienda($user)
		? new WP_Error('ruralanas_solo_api', 'Este usuario es sólo para la tienda: no puede entrar al panel.')
		: $user;
}, PHP_INT_MAX);

// ── Documentos ───────────────────────────────────────────────────────────────

/**
 * El documento se guarda tal como llega, como texto JSON. Se decodifica sin
 * convertir a arrays de PHP: si no, un objeto vacío `{}` volvería como `[]`.
 */
function ruralanas_contenido_doc_get(WP_REST_Request $request) {
	$raw = get_option(RURALANAS_CONTENIDO_DOC . $request['name'], null);
	if (!is_string($raw)) {
		return ['data' => null, 'updated' => null];
	}
	$stored = json_decode($raw);
	return is_object($stored) ? $stored : ['data' => null, 'updated' => null];
}

function ruralanas_contenido_doc_put(WP_REST_Request $request) {
	$body = $request->get_body();
	if (strlen($body) > RURALANAS_CONTENIDO_MAX) {
		return new WP_Error('ruralanas_too_large', 'El documento pasa de 1 MB.', ['status' => 413]);
	}
	$parsed = json_decode($body);
	if (!is_object($parsed) || !property_exists($parsed, 'data')) {
		return new WP_Error('ruralanas_invalid', 'Se esperaba { "data": … }.', ['status' => 400]);
	}

	$stored = ['data' => $parsed->data, 'updated' => gmdate('c')];
	update_option(
		RURALANAS_CONTENIDO_DOC . $request['name'],
		wp_json_encode($stored, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
		false
	);
	return $stored;
}

// ── Países con ventas ────────────────────────────────────────────────────────

/**
 * `{ "AR": { "since": "2024-03-01", "order": 1234 } }`: el primer pedido pagado
 * a cada país. Anotar es idempotente —un país ya anotado no cambia salvo que
 * aparezca un pedido más viejo—, así que da igual si un pedido pasa por
 * "procesando" y después por "completado", o si se recalcula dos veces.
 */
function ruralanas_contenido_ventas(): array {
	$sales = get_option(RURALANAS_CONTENIDO_VENTAS, []);
	return is_array($sales) ? $sales : [];
}

/** País de envío; si el pedido no tiene (retiro en el local), el de facturación. */
function ruralanas_contenido_pais(WC_Order $order): string {
	$code = strtoupper((string) ($order->get_shipping_country() ?: $order->get_billing_country()));
	return preg_match('/^[A-Z]{2}$/', $code) ? $code : '';
}

/** Suma un pedido a `$sales`. Devuelve true si el país no estaba. */
function ruralanas_contenido_anotar(array &$sales, WC_Order $order): bool {
	$code = ruralanas_contenido_pais($order);
	if ($code === '') {
		return false;
	}
	$date = $order->get_date_paid() ?: $order->get_date_created();
	$day = $date ? $date->date('Y-m-d') : gmdate('Y-m-d');

	$known = $sales[$code] ?? null;
	if ($known && ($known['since'] ?? '9999') <= $day) {
		return false;
	}
	$sales[$code] = ['since' => $day, 'order' => $order->get_id()];
	return $known === null;
}

function ruralanas_contenido_pedido_pagado($order_id): void {
	$order = wc_get_order($order_id);
	if (!$order instanceof WC_Order) {
		return;
	}
	$sales = ruralanas_contenido_ventas();
	$before = $sales;
	$new_country = ruralanas_contenido_anotar($sales, $order);
	if ($sales !== $before) {
		update_option(RURALANAS_CONTENIDO_VENTAS, $sales, false);
	}
	if ($new_country) {
		ruralanas_contenido_avisar_tienda();
	}
}
add_action('woocommerce_order_status_processing', 'ruralanas_contenido_pedido_pagado');
add_action('woocommerce_order_status_completed', 'ruralanas_contenido_pedido_pagado');

/**
 * Le pide a la tienda que vuelva a dibujar el mapa ya, en vez de esperar a su
 * próxima revisión (como mucho una hora). Opcional: hace falta definir en
 * wp-config.php `RURALANAS_TIENDA_URL` y `RURALANAS_REVALIDATE_TOKEN` (el mismo
 * `REVALIDATE_TOKEN` de la tienda). No bloquea el pedido: si falla, no pasa nada.
 */
function ruralanas_contenido_avisar_tienda(): void {
	if (!defined('RURALANAS_TIENDA_URL') || !defined('RURALANAS_REVALIDATE_TOKEN')) {
		return;
	}
	wp_remote_post(untrailingslashit(RURALANAS_TIENDA_URL) . '/api/revalidate', [
		'timeout'  => 3,
		'blocking' => false,
		'headers'  => [
			'content-type'       => 'application/json',
			'x-revalidate-token' => RURALANAS_REVALIDATE_TOKEN,
		],
		'body'     => wp_json_encode(['tags' => ['world-reach']]),
	]);
}

/**
 * Recorre los pedidos pagados de antes de instalar el plugin, de a una página
 * por llamada para no pasar el tiempo máximo del hosting. El admin de la tienda
 * pide la página 1, 2, 3… hasta que `pagina` llega a `paginas`.
 */
function ruralanas_contenido_recalcular(WP_REST_Request $request) {
	if (!function_exists('wc_get_orders')) {
		return new WP_Error('ruralanas_no_woo', 'WooCommerce no está activo.', ['status' => 503]);
	}
	$page = max(1, (int) $request['pagina']);
	$result = wc_get_orders([
		'type'     => 'shop_order',
		'status'   => RURALANAS_CONTENIDO_PAGADO,
		'limit'    => 200,
		'page'     => $page,
		'paginate' => true,
		'orderby'  => 'ID',
		'order'    => 'ASC',
	]);

	$sales = ruralanas_contenido_ventas();
	$before = $sales;
	foreach ($result->orders as $order) {
		if ($order instanceof WC_Order) {
			ruralanas_contenido_anotar($sales, $order);
		}
	}
	if ($sales !== $before) {
		update_option(RURALANAS_CONTENIDO_VENTAS, $sales, false);
	}

	return [
		'pagina'  => $page,
		'paginas' => (int) $result->max_num_pages,
		'pedidos' => (int) $result->total,
		'paises'  => count($sales),
	];
}

// ── Fotos y videos, por partes ───────────────────────────────────────────────

/**
 * Recibe un pedazo de un archivo (`desde` = en qué byte empieza) y, con el
 * último, lo arma y lo pasa a la biblioteca de medios. Repetir un pedazo es
 * inofensivo: se escribe en el mismo lugar. Las partes viven en la carpeta
 * temporal del servidor, fuera de la web, y lo abandonado se borra al otro día.
 */
function ruralanas_contenido_subir(WP_REST_Request $request) {
	$from = (int) $request['desde'];
	$total = (int) $request['total'];
	$body = $request->get_body();
	$size = strlen($body);
	if ($total > RURALANAS_CONTENIDO_MAX_VIDEO) {
		return new WP_Error('ruralanas_too_large', 'El archivo pesa demasiado.', ['status' => 413]);
	}
	if ($size === 0 || $from + $size > $total) {
		return new WP_Error('ruralanas_invalid', 'Llegó una parte vacía o de más.', ['status' => 400]);
	}

	// La última parte ya se había procesado y se perdió la respuesta: se repite
	// el resultado, sin guardar el archivo dos veces.
	$memory = 'ruralanas_subida_' . $request['id'];
	$done = $from + $size === $total ? get_transient($memory) : false;
	if (is_array($done)) {
		return $done;
	}

	$dir = trailingslashit(get_temp_dir()) . 'ruralanas-' . substr(wp_hash('ruralanas-subidas'), 0, 16);
	if (!wp_mkdir_p($dir)) {
		return new WP_Error('ruralanas_disk', 'El servidor no tiene dónde guardar el archivo.', ['status' => 500]);
	}
	if ($from === 0) {
		foreach (glob($dir . '/*.parte') ?: [] as $old) {
			if (filemtime($old) < time() - DAY_IN_SECONDS) {
				wp_delete_file($old);
			}
		}
	}

	$path = $dir . '/' . $request['id'] . '.parte';
	$file = fopen($path, 'c+b');
	if (!$file || !flock($file, LOCK_EX)) {
		return new WP_Error('ruralanas_disk', 'El servidor no pudo guardar el archivo.', ['status' => 500]);
	}
	if (fstat($file)['size'] < $from) {
		fclose($file);
		return new WP_Error('ruralanas_gap', 'Falta una parte anterior del archivo. Probá subirlo de nuevo.', ['status' => 409]);
	}
	$written = ftruncate($file, $from) && fseek($file, $from) === 0 ? fwrite($file, $body) : false;
	fclose($file);
	if ($written !== $size) {
		return new WP_Error('ruralanas_disk', 'El servidor se quedó sin lugar para el archivo.', ['status' => 507]);
	}
	if ($from + $size < $total) {
		return ['completo' => false];
	}

	$result = ruralanas_contenido_a_la_biblioteca($path, (string) $request['nombre'], $total);
	if (file_exists($path)) {
		wp_delete_file($path);
	}
	if (is_array($result)) {
		set_transient($memory, $result, HOUR_IN_SECONDS);
	}
	return $result;
}

function ruralanas_contenido_a_la_biblioteca(string $path, string $name, int $size) {
	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/media.php';
	require_once ABSPATH . 'wp-admin/includes/image.php';

	// El tipo lo dice el contenido, no el nombre.
	$mime = (string) (wp_get_image_mime($path) ?: mime_content_type($path));
	$photo = in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true);
	// Los primeros bytes no alcanzan: una foto de verdad también tiene medidas.
	if ($photo && empty(wp_getimagesize($path)[0])) {
		return new WP_Error('ruralanas_type', 'El archivo no es una foto válida.', ['status' => 415]);
	}
	if (!$photo && !in_array($mime, ['video/mp4', 'video/quicktime', 'video/x-m4v', 'video/webm', 'video/x-matroska'], true)) {
		return new WP_Error('ruralanas_type', 'El archivo no es una foto ni un video admitido.', ['status' => 415]);
	}
	if ($photo && $size > RURALANAS_CONTENIDO_MAX_FOTO) {
		return new WP_Error('ruralanas_too_large', 'La foto pesa demasiado: hasta 15 MB.', ['status' => 413]);
	}

	$id = media_handle_sideload(['name' => sanitize_file_name($name), 'tmp_name' => $path], 0);
	if (is_wp_error($id)) {
		$id->add_data(['status' => 500]);
		return $id;
	}
	return ['completo' => true, 'id' => $id, 'url' => wp_get_attachment_url($id)];
}

// ── Reseñas ──────────────────────────────────────────────────────────────────

/**
 * Publica una reseña en una pieza. Queda en WooCommerce como cualquier otra: se
 * edita o se borra en Productos → Reseñas. Devuelve la forma de la Store API.
 */
function ruralanas_contenido_resena(WP_REST_Request $request) {
	if (!function_exists('wc_get_product')) {
		return new WP_Error('ruralanas_no_woo', 'WooCommerce no está activo.', ['status' => 503]);
	}
	$product = wc_get_product((int) $request['producto']);
	if (!$product || $product->get_status() !== 'publish' || $product->is_type('variation')) {
		return new WP_Error('ruralanas_product', 'Esa pieza no existe o no está publicada.', ['status' => 400]);
	}
	$author = mb_substr(sanitize_text_field($request['autor']), 0, 100);
	$text = mb_substr(sanitize_textarea_field($request['texto']), 0, 5000);
	if ($author === '' || $text === '') {
		return new WP_Error('ruralanas_invalid', 'Faltan el nombre o el texto.', ['status' => 400]);
	}
	$email = sanitize_email((string) $request['email']);
	$verified = $email !== '' && wc_customer_bought_product($email, 0, $product->get_id());

	$id = wp_insert_comment(wp_slash([
		'comment_post_ID'      => $product->get_id(),
		'comment_author'       => $author,
		'comment_author_email' => $email,
		'comment_content'      => $text,
		'comment_type'         => 'review',
		'comment_approved'     => 1,
		'comment_meta'         => ['rating' => (int) $request['estrellas'], 'verified' => (int) $verified],
	]));
	if (!$id) {
		return new WP_Error('ruralanas_review', 'WordPress no pudo guardar la reseña.', ['status' => 500]);
	}
	// El promedio de la pieza se calculó antes de que existiera la nota.
	WC_Comments::clear_transients($product->get_id());

	return [
		'id'                => $id,
		'date_created'      => mysql_to_rfc3339(get_comment($id)->comment_date),
		'product_id'        => $product->get_id(),
		'product_name'      => $product->get_name(),
		'product_permalink' => $product->get_permalink(),
		'reviewer'          => $author,
		'review'            => $text,
		'rating'            => (int) $request['estrellas'],
		'verified'          => $verified,
	];
}

// ── Noticias ─────────────────────────────────────────────────────────────────

/**
 * Las noticias viejas se armaron con Elementor: su texto vive en Elementor y no
 * en el contenido de la entrada, así que cambiarlo por la API no se vería. El
 * admin de la tienda lo sabe por este campo y no deja editar ese texto.
 */
add_action('rest_api_init', function () {
	register_rest_field('post', 'ruralanas_builder', [
		'get_callback' => fn ($post) => get_post_meta($post['id'], '_elementor_edit_mode', true) === 'builder',
		'schema'       => ['type' => 'boolean', 'context' => ['edit'], 'readonly' => true],
	]);
});

// ── Rutas ────────────────────────────────────────────────────────────────────

add_action('rest_api_init', function () {
	register_rest_route('ruralanas/v1', '/documentos/(?P<name>[a-z0-9-]{1,60})', [
		['methods' => 'GET', 'callback' => 'ruralanas_contenido_doc_get', 'permission_callback' => 'ruralanas_contenido_can'],
		['methods' => 'PUT', 'callback' => 'ruralanas_contenido_doc_put', 'permission_callback' => 'ruralanas_contenido_can'],
	]);
	register_rest_route('ruralanas/v1', '/paises-ventas', [
		'methods'             => 'GET',
		'callback'            => fn () => (object) ruralanas_contenido_ventas(),
		'permission_callback' => 'ruralanas_contenido_can',
	]);
	register_rest_route('ruralanas/v1', '/paises-ventas/recalcular', [
		'methods'             => 'POST',
		'callback'            => 'ruralanas_contenido_recalcular',
		'permission_callback' => 'ruralanas_contenido_can',
		'args'                => ['pagina' => ['type' => 'integer', 'default' => 1, 'minimum' => 1]],
	]);
	register_rest_route('ruralanas/v1', '/subidas/(?P<id>[a-f0-9-]{36})', [
		'methods'             => 'POST',
		'callback'            => 'ruralanas_contenido_subir',
		'permission_callback' => fn () => ruralanas_contenido_can() && current_user_can('upload_files'),
		'args'                => [
			'desde'  => ['type' => 'integer', 'required' => true, 'minimum' => 0],
			'total'  => ['type' => 'integer', 'required' => true, 'minimum' => 1],
			'nombre' => ['type' => 'string', 'required' => true, 'pattern' => '^[A-Za-z0-9_-]{1,80}\\.(jpg|png|webp|mp4|webm)$'],
		],
	]);
	register_rest_route('ruralanas/v1', '/resenas', [
		'methods'             => 'POST',
		'callback'            => 'ruralanas_contenido_resena',
		'permission_callback' => 'ruralanas_contenido_can',
		'args'                => [
			'producto'  => ['type' => 'integer', 'required' => true, 'minimum' => 1],
			'autor'     => ['type' => 'string', 'required' => true],
			'email'     => ['type' => 'string'],
			'texto'     => ['type' => 'string', 'required' => true],
			'estrellas' => ['type' => 'integer', 'required' => true, 'minimum' => 1, 'maximum' => 5],
		],
	]);
});
