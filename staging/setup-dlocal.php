<?php
/**
 * Deja dLocal Go activo y en modo prueba (sandbox) en la copia. No carga claves:
 * si ya hay alguna cargada en el panel, la conserva. Pasos en 01-web/dlocal-go.md.
 */
require '/var/www/html/wp-load.php';
while (ob_get_level()) {
	ob_end_clean();
}
if (wp_get_environment_type() !== 'staging') {
	exit("Esto es sólo para la copia de prueba.\n");
}
require_once ABSPATH . 'wp-admin/includes/plugin.php';

$error = activate_plugin('dlocal-go-payments-for-woocommerce/dlocal-go.php');
if (is_wp_error($error)) {
	exit($error->get_error_message() . "\n");
}

$current = (array) get_option('woocommerce_dlocal_go_settings', []);
update_option('woocommerce_dlocal_go_settings', array_merge(
	['api_key_sandbox' => '', 'api_secret_sandbox' => '', 'api_key' => '', 'api_secret' => ''],
	$current,
	[
		'enabled'                  => 'yes',
		'production'               => 'no',
		'title'                    => 'Tarjeta de crédito o débito',
		'description'              => 'Pagás en la página segura de dLocal Go y después volvés a la tienda.',
		'default_country'          => 'UY',
		'autocomplete_paid_orders' => 'no',
		'debug'                    => 'yes',
	]
));
echo "dLocal Go activo, en modo prueba.\n";
