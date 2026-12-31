<?php
/**
 * Arreglos al cobro con el plugin oficial de dLocal Go (2.0.5), sin tocarlo:
 * corrigen lo que manda y lo que recibe de la API. Relevado con el sandbox real
 * el 28 y el 31-12-2026; ver 01-web/dlocal-go.md.
 *
 *  1. El plugin describe el pago como «Order #123» y con el «#» la página de
 *     dLocal Go no cobra. Se le saca.
 *  2. dLocal Go acepta cada número de pedido una sola vez, así que volver a
 *     pagar un pedido desde la tienda fallaba («Order id is duplicated»). Ahora
 *     se retoma el pago anterior si sigue abierto; si ya no sirve, se crea otro
 *     como «123-2». Antes se consulta siempre el anterior: si ya está pagado no
 *     se cobra de nuevo.
 */
defined('ABSPATH') || exit;

/** Todos los pagos que se crearon para un pedido, en orden. */
const RURALANAS_DLOCAL_PAYMENTS = '_ruralanas_dlocal_pagos';
/** El enlace de pago vence a las 24 horas: antes de eso ya no se lo reutiliza. */
const RURALANAS_DLOCAL_LINK_TTL = 23 * HOUR_IN_SECONDS;

/** `payments`, `payments/DP-1`, `refunds/…`; null si la dirección no es de dLocal Go. */
function ruralanas_dlocal_path(string $url): ?string {
	return preg_match('#^https://api(?:-sbx)?\.dlocalgo\.com/v1/([^?]*)#', $url, $match) ? trim($match[1], '/') : null;
}

/** Mientras es true, los filtros dejan pasar los pedidos propios tal cual. */
function ruralanas_dlocal_raw(?bool $set = null): bool {
	static $raw = false;
	if ($set !== null) {
		$raw = $set;
	}
	return $raw;
}

/** @return array{0:int,1:array} Código HTTP (0 si no hubo respuesta) y cuerpo. */
function ruralanas_dlocal_parse($response): array {
	if (is_wp_error($response)) {
		return [0, []];
	}
	$body = json_decode(wp_remote_retrieve_body($response), true);
	return [(int) wp_remote_retrieve_response_code($response), is_array($body) ? $body : []];
}

function ruralanas_dlocal_reply(array $body): array {
	return [
		'headers'  => [],
		'body'     => wp_json_encode($body),
		'response' => ['code' => 200, 'message' => 'OK'],
		'cookies'  => [],
		'filename' => null,
	];
}

// 1. El «#» de la descripción.
add_filter('http_request_args', function ($args, $url) {
	if (ruralanas_dlocal_path($url) !== 'payments' || empty($args['body']) || !is_string($args['body'])) {
		return $args;
	}
	$body = json_decode($args['body'], true);
	if (is_array($body) && isset($body['description'])) {
		$body['description'] = str_replace('#', '', $body['description']);
		$args['body'] = wp_json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
	}
	return $args;
}, 10, 2);

// 2. Crear un pago: retomar el anterior, reconocerlo como pagado o abrir otro.
add_filter('pre_http_request', function ($pre, $args, $url) {
	if ($pre !== false || ruralanas_dlocal_raw() || ($args['method'] ?? '') !== 'POST' || ruralanas_dlocal_path($url) !== 'payments') {
		return $pre;
	}
	$body = json_decode((string) $args['body'], true);
	$order = is_array($body) && ctype_digit((string) ($body['order_id'] ?? '')) ? wc_get_order((int) $body['order_id']) : null;
	if (!$order instanceof WC_Order) {
		return $pre;
	}

	ruralanas_dlocal_raw(true);
	try {
		return ruralanas_dlocal_create($order, $body, $args, $url);
	} finally {
		ruralanas_dlocal_raw(false);
	}
}, 10, 3);

function ruralanas_dlocal_create(WC_Order $order, array $body, array $args, string $url) {
	$payments = array_filter((array) $order->get_meta(RURALANAS_DLOCAL_PAYMENTS));
	$previous = (string) $order->get_meta('_dlocal_go_payment_id');
	$environment = strpos($url, 'api-sbx.') !== false ? 'sandbox' : 'live';

	if ($previous !== '' && $order->get_meta('_dlocal_go_environment') === $environment) {
		if (!in_array($previous, $payments, true)) {
			$payments[] = $previous;
		}
		[$code, $info] = ruralanas_dlocal_parse(wp_remote_get(untrailingslashit($url) . '/' . rawurlencode($previous), [
			'headers' => $args['headers'],
			'timeout' => $args['timeout'],
		]));
		// Sin saber cómo quedó el pago anterior no se abre otro: podría cobrar dos veces.
		if ($code !== 404 && ($code !== 200 || empty($info['status']))) {
			return new WP_Error('ruralanas_dlocal_unknown', 'No se pudo consultar el pago anterior ' . $previous);
		}
		if (($info['status'] ?? '') === 'PAID') {
			// La página de "pedido recibido" lo confirma y marca el pedido como pagado.
			return ruralanas_dlocal_reply(['id' => $previous, 'redirect_url' => $order->get_checkout_order_received_url()]);
		}
		if (ruralanas_dlocal_reusable($info, $body)) {
			return ruralanas_dlocal_reply(['id' => $previous, 'redirect_url' => $info['redirect_url']]);
		}
	}

	// El primero va con el número del pedido; los siguientes, con sufijo. Si
	// dLocal Go ya conoce ese número, se prueba con el que sigue.
	$attempt = count($payments) + 1;
	for ($tries = 0; $tries < 5; $tries++, $attempt++) {
		$body['order_id'] = $attempt === 1 ? (string) $order->get_id() : $order->get_id() . '-' . $attempt;
		$response = wp_remote_post($url, ['body' => wp_json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)] + $args);
		[$code, $data] = ruralanas_dlocal_parse($response);
		if ((int) ($data['code'] ?? 0) !== 5009) {
			break;
		}
	}
	if ($code >= 200 && $code < 300 && !empty($data['id'])) {
		$payments[] = (string) $data['id'];
		$order->update_meta_data(RURALANAS_DLOCAL_PAYMENTS, array_values($payments));
		$order->save_meta_data();
	}
	return $response;
}

/** ¿Se puede seguir pagando con ese enlace, por lo mismo que hay que cobrar ahora? */
function ruralanas_dlocal_reusable(array $info, array $body): bool {
	$created = strtotime(($info['created_date'] ?? '') . ' UTC');
	return ($info['status'] ?? '') === 'PENDING'
		&& !empty($info['redirect_url'])
		&& $created && time() - $created < RURALANAS_DLOCAL_LINK_TTL
		&& abs((float) ($info['amount'] ?? 0) - (float) $body['amount']) < 0.005
		&& ($info['currency'] ?? '') === $body['currency']
		&& ($info['country'] ?? '') === $body['country'];
}

// 3. Lo que contesta dLocal Go sobre un pago, como lo entiende el plugin.
add_filter('http_response', function ($response, $args, $url) {
	$path = ruralanas_dlocal_path($url);
	if ($path === null || ruralanas_dlocal_raw() || ($args['method'] ?? '') !== 'GET') {
		return $response;
	}
	[$code, $info] = ruralanas_dlocal_parse($response);
	if ($code !== 200 || !preg_match('/^(\d+)(-\d+)?$/', (string) ($info['order_id'] ?? ''), $match)) {
		return $response;
	}
	$info['order_id'] = $match[1];

	if (strpos($path, 'payments/') === 0 && ($order = wc_get_order((int) $match[1]))) {
		$id = (string) ($info['id'] ?? '');
		$paid = ($info['status'] ?? '') === 'PAID';
		$old = $id !== '' && $id !== (string) $order->get_meta('_dlocal_go_payment_id')
			&& in_array($id, (array) $order->get_meta(RURALANAS_DLOCAL_PAYMENTS), true);
		// El vencimiento o el rechazo de un intento viejo no dice nada del pedido:
		// el plugin lo pasaría a «fallido» aunque ya esté pagado con otro.
		if ($old && !$paid) {
			$info['status'] = 'PENDING';
		}
		if ($paid && $order->is_paid() && $order->get_transaction_id() && $order->get_transaction_id() !== $id) {
			ruralanas_dlocal_flag_double($order, $id);
		}
	}
	$response['body'] = wp_json_encode($info);
	return $response;
}, 10, 3);

/** Dos pagos para un pedido: no se devuelve solo, se avisa una vez en el pedido. */
function ruralanas_dlocal_flag_double(WC_Order $order, string $id): void {
	$key = '_ruralanas_dlocal_doble_' . $id;
	if ($order->get_meta($key)) {
		return;
	}
	$order->update_meta_data($key, '1');
	$order->save_meta_data();
	$order->add_order_note(sprintf('ATENCIÓN: el pago %s de dLocal Go también figura cobrado, además de %s. Hay que devolver uno de los dos.', $id, $order->get_transaction_id()));
}

/**
 * Volver sin pagar de un reintento: el plugin sólo contempla pedidos pendientes
 * y a uno «fallido» lo manda a un carrito vacío. Se vuelve a la página para
 * pagarlo.
 */
add_action('woocommerce_api_dlocal_go_back', function () {
	$order = wc_get_order(absint($_GET['order_id'] ?? 0));
	$key = sanitize_text_field(wp_unslash($_GET['key'] ?? ''));
	if (!$order instanceof WC_Order || !hash_equals($order->get_order_key(), $key) || !$order->has_status('failed')) {
		return;
	}
	$gateway = WC()->payment_gateways()->payment_gateways()['dlocal_go'] ?? null;
	if ($gateway && method_exists($gateway, 'check_payment_status_on_return')) {
		$gateway->check_payment_status_on_return($order->get_id());
		$order = wc_get_order($order->get_id());
	}
	wp_safe_redirect($order->is_paid() ? $order->get_checkout_order_received_url() : $order->get_checkout_payment_url());
	exit;
}, 5);
