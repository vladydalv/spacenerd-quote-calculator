<?php
/**
 * Site-wide settings and integrations: spam protection (Cloudflare Turnstile / hCaptcha),
 * payments keys, visitor IP source, who may see requests, and webhooks.
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Defaults of the site-wide integration settings.
 *
 * @return array
 */
function snqc_integration_defaults() {
	$defaults = array(
		'captcha'   => 'none',
		'siteKey'   => '',
		'secretKey' => '',
		'stats'     => true,
		'analytics' => true,
		'retention' => 0,
		'keepData'  => true,
		'maskContacts' => false,
		'ipHeader'  => '',
		'roles'     => array(),
	);
	/**
	 * Filters the default integration settings.
	 *
	 * @param array $defaults Defaults.
	 */
	return (array) apply_filters( 'snqc_integration_defaults', $defaults );
}

/**
 * Request headers that may carry the visitor's IP when the site is behind a proxy or CDN.
 *
 * @return array Header name => $_SERVER key.
 */
function snqc_ip_headers() {
	return array(
		'CF-Connecting-IP' => 'HTTP_CF_CONNECTING_IP',
		'X-Forwarded-For'  => 'HTTP_X_FORWARDED_FOR',
		'X-Real-IP'        => 'HTTP_X_REAL_IP',
	);
}

/**
 * Sanitize integration settings.
 *
 * @param mixed $v Raw.
 * @return array
 */
function snqc_sanitize_integrations( $v ) {
	$v   = is_array( $v ) ? $v : array();
	$key = static function ( $k ) use ( $v ) {
		return isset( $v[ $k ] ) && is_scalar( $v[ $k ] ) ? substr( preg_replace( '/[^A-Za-z0-9_\-.]/', '', (string) $v[ $k ] ), 0, 200 ) : '';
	};
	$out = array(
		'captcha'   => isset( $v['captcha'] ) && in_array( $v['captcha'], array( 'turnstile', 'hcaptcha' ), true ) ? $v['captcha'] : 'none',
		'siteKey'   => $key( 'siteKey' ),
		'secretKey' => $key( 'secretKey' ),
		'stats'     => ! isset( $v['stats'] ) || ! empty( $v['stats'] ),
		// Funnel events for Google Analytics / Tag Manager when they are on the page.
		'analytics' => ! isset( $v['analytics'] ) || ! empty( $v['analytics'] ),
		// Months to keep requests (0 = until deleted by hand).
		'retention' => isset( $v['retention'] ) && in_array( (int) $v['retention'], array( 0, 3, 6, 12, 24, 36 ), true ) ? (int) $v['retention'] : 0,
		// Keep calculators, requests and settings when the plugin is deleted.
		'keepData'  => ! isset( $v['keepData'] ) || ! empty( $v['keepData'] ),
		// Show emails and phone numbers only partly in the list of requests.
		'maskContacts' => ! empty( $v['maskContacts'] ),
		// Where the visitor's IP comes from ('' = the connection itself).
		'ipHeader'  => isset( $v['ipHeader'] ) && is_string( $v['ipHeader'] ) && isset( snqc_ip_headers()[ $v['ipHeader'] ] ) ? $v['ipHeader'] : '',
		// Roles (besides administrators) that may see and export requests.
		'roles'     => array_values( array_diff( array_filter( array_map( 'sanitize_key', isset( $v['roles'] ) && is_array( $v['roles'] ) ? $v['roles'] : array() ) ), array( 'administrator' ) ) ),
	);
	/**
	 * Filters the sanitized integration settings.
	 *
	 * @param array $out Sanitized settings.
	 * @param array $v   Raw settings.
	 */
	return (array) apply_filters( 'snqc_sanitize_integrations', $out, $v );
}

/**
 * Register the option (saved through /wp/v2/settings by administrators only).
 */
function snqc_register_integration_settings() {
	register_setting(
		'snqc',
		'snqc_integrations',
		array(
			'type'              => 'object',
			'default'           => snqc_integration_defaults(),
			'sanitize_callback' => 'snqc_sanitize_integrations',
			'show_in_rest'      => array(
				'schema' => array(
					'type'       => 'object',
					/**
					 * Filters the REST schema of the integration settings.
					 *
					 * @param array $properties Properties.
					 */
					'properties' => (array) apply_filters(
						'snqc_integration_schema',
						array(
							'captcha'   => array(
								'type' => 'string',
								'enum' => array( 'none', 'turnstile', 'hcaptcha' ),
							),
							'siteKey'   => array( 'type' => 'string' ),
							'secretKey' => array( 'type' => 'string' ),
							'stats'     => array( 'type' => 'boolean' ),
							'analytics' => array( 'type' => 'boolean' ),
							'retention' => array(
								'type' => 'integer',
								'enum' => array( 0, 3, 6, 12, 24, 36 ),
							),
							'keepData'  => array( 'type' => 'boolean' ),
							'maskContacts' => array( 'type' => 'boolean' ),
							'ipHeader'  => array( 'type' => 'string' ),
							'roles'     => array(
								'type'  => 'array',
								'items' => array( 'type' => 'string' ),
							),
						)
					),
				),
			),
		)
	);
}
add_action( 'init', 'snqc_register_integration_settings' );

/**
 * Current integration settings.
 *
 * @return array
 */
function snqc_integrations() {
	return snqc_sanitize_integrations( get_option( 'snqc_integrations', array() ) );
}

/**
 * Spam check settings safe for the frontend (provider + site key), or null when off.
 *
 * @return array|null
 */
function snqc_captcha_public() {
	$i = snqc_integrations();
	if ( 'none' === $i['captcha'] || '' === $i['siteKey'] || '' === $i['secretKey'] ) {
		return null;
	}
	return array(
		'provider' => $i['captcha'],
		'siteKey'  => $i['siteKey'],
		'script'   => 'turnstile' === $i['captcha']
			? 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit' // phpcs:ignore PluginCheck.CodeAnalysis.Offloading.OffloadedContent -- the spam check service's own script; listed under External services.
			: 'https://js.hcaptcha.com/1/api.js?render=explicit',
	);
}

/**
 * Verify a spam check token.
 *
 * Invalid or missing tokens fail. If the provider cannot be reached at all, the request is
 * let through (the honeypot and rate limit still apply) instead of losing a real customer.
 *
 * @param mixed $token Token from the widget.
 * @return bool
 */
function snqc_verify_captcha( $token ) {
	$i = snqc_integrations();
	if ( ! snqc_captcha_public() ) {
		return true;
	}
	if ( ! is_string( $token ) || '' === $token || strlen( $token ) > 4096 ) {
		return false;
	}
	$url = 'turnstile' === $i['captcha']
		? 'https://challenges.cloudflare.com/turnstile/v0/siteverify' // phpcs:ignore PluginCheck.CodeAnalysis.Offloading.OffloadedContent -- server-side check of the answer, not a script.
		: 'https://api.hcaptcha.com/siteverify';
	$res = wp_remote_post(
		$url,
		array(
			'timeout' => 5,
			'body'    => array(
				'secret'   => $i['secretKey'],
				'response' => $token,
				'remoteip' => snqc_ip(),
			),
		)
	);
	if ( is_wp_error( $res ) || wp_remote_retrieve_response_code( $res ) >= 500 ) {
		return true;
	}
	$body = json_decode( wp_remote_retrieve_body( $res ), true );
	return is_array( $body ) && ! empty( $body['success'] );
}

/* ---------- webhooks ---------- */

/**
 * Signing secret: printable ASCII only, kept otherwise verbatim.
 *
 * @param mixed $v Secret.
 * @return string
 */
function snqc_webhook_secret( $v ) {
	return is_scalar( $v ) ? substr( preg_replace( '/[^\x21-\x7E]/', '', (string) $v ), 0, 200 ) : '';
}

/**
 * A well-formed http(s) URL or ''.
 *
 * @param mixed $url URL.
 * @return string
 */
function snqc_webhook_url( $url ) {
	$url = trim( is_scalar( $url ) ? (string) $url : '' );
	if ( ! filter_var( $url, FILTER_VALIDATE_URL ) || ! in_array( strtolower( (string) wp_parse_url( $url, PHP_URL_SCHEME ) ), array( 'http', 'https' ), true ) ) {
		return '';
	}
	return esc_url_raw( $url, array( 'http', 'https' ) );
}

/**
 * Partly hidden email address or phone number, for lists that may end up on a screenshot or a shared
 * screen: "anna.k@example.com" → "a•••@example.com", "+00 612 345 678" → "+00 ••• ••• •78".
 * The start and the end stay visible, so repeated requests are still easy to spot.
 *
 * @param string $value Email or phone.
 * @return string
 */
function snqc_mask( $value ) {
	$value = (string) $value;
	$at    = strrpos( $value, '@' );
	if ( false !== $at ) {
		return mb_substr( $value, 0, 1 ) . '•••' . substr( $value, $at );
	}
	// A phone number: keep the first three and the last two digits.
	$total = preg_match_all( '/\d/', $value );
	if ( $total < 6 ) {
		return $value;
	}
	$seen = 0;
	return (string) preg_replace_callback(
		'/\d/',
		static function ( $m ) use ( &$seen, $total ) {
			++$seen;
			return $seen <= 3 || $seen > $total - 2 ? $m[0] : '•';
		},
		$value
	);
}
