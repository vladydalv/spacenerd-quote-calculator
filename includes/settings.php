<?php
/**
 * Global settings: default currency, number format and unit system.
 *
 * Stored in the `snqc_defaults` option and saved through the core
 * /wp/v2/settings REST endpoint.
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Register the option with a REST schema.
 */
function snqc_register_settings() {
	register_setting(
		'snqc',
		'snqc_defaults',
		array(
			'type'              => 'object',
			'default'           => snqc_format_defaults(),
			'sanitize_callback' => static function ( $v ) {
				return snqc_sanitize_format( $v, snqc_format_defaults() );
			},
			'show_in_rest'      => array(
				'schema' => array(
					'type'       => 'object',
					'properties' => array(
						'currencyCode'     => array( 'type' => 'string' ),
						'currency'         => array( 'type' => 'string' ),
						'currencyPosition' => array(
							'type' => 'string',
							'enum' => array( 'before', 'after', 'before_space', 'after_space' ),
						),
						'decimals'         => array(
							'type'    => 'integer',
							'minimum' => 0,
							'maximum' => 4,
						),
						'thousandSep'      => array( 'type' => 'string' ),
						'decimalSep'       => array( 'type' => 'string' ),
						'unitSystem'       => array(
							'type' => 'string',
							'enum' => array( 'metric', 'imperial' ),
						),
					),
				),
			),
		)
	);
}
add_action( 'init', 'snqc_register_settings' );

/**
 * Settings submenu.
 */
function snqc_settings_menu() {
	$GLOBALS['snqc_settings_hook'] = add_submenu_page(
		'edit.php?post_type=snqc_calc',
		__( 'Quote Calculator settings', 'spacenerd-quote-calculator' ),
		__( 'Settings', 'spacenerd-quote-calculator' ),
		'manage_options',
		'snqc-settings',
		static function () {
			// The visible heading is part of the app; WordPress places admin notices at the wp-header-end marker.
			echo '<div class="wrap snqc-settings-wrap"><h1 class="screen-reader-text">' . esc_html__( 'Quote Calculator settings', 'spacenerd-quote-calculator' ) . '</h1><hr class="wp-header-end"><div id="snqc-settings-root"></div></div>';
		}
	);
}
add_action( 'admin_menu', 'snqc_settings_menu' );

/**
 * Shared admin script (currency/unit controls) + presets data.
 */
function snqc_register_admin_shared() {
	wp_register_script(
		'snqc-admin-shared',
		SNQC_URL . 'assets/js/admin-shared.js',
		array( 'wp-element', 'wp-components', 'wp-i18n', 'snqc-engine' ),
		SNQC_VERSION,
		true
	);
	wp_set_script_translations( 'snqc-admin-shared', 'spacenerd-quote-calculator', SNQC_DIR . 'languages' );
	wp_localize_script(
		'snqc-admin-shared',
		'snqcPresets',
		array(
			'currencies'  => snqc_currencies(),
			'units'       => snqc_units(),
			'global'      => snqc_global_settings(),
			'settingsUrl' => current_user_can( 'manage_options' ) ? admin_url( 'edit.php?post_type=snqc_calc&page=snqc-settings' ) : '',
		)
	);
}

/**
 * Settings page assets.
 *
 * @param string $hook Hook suffix.
 */
function snqc_settings_assets( $hook ) {
	if ( empty( $GLOBALS['snqc_settings_hook'] ) || $GLOBALS['snqc_settings_hook'] !== $hook ) {
		return;
	}
	snqc_register_front_assets();
	snqc_register_admin_shared();
	wp_enqueue_style( 'snqc-builder', SNQC_URL . 'assets/css/builder.css', array( 'wp-components' ), SNQC_VERSION );
	wp_enqueue_script( 'snqc-settings', SNQC_URL . 'assets/js/settings.js', array( 'snqc-admin-shared', 'wp-api-fetch' ), SNQC_VERSION, true );
	wp_set_script_translations( 'snqc-settings', 'spacenerd-quote-calculator', SNQC_DIR . 'languages' );
	$roles = array();
	foreach ( wp_roles()->get_names() as $slug => $name ) {
		if ( 'administrator' !== $slug ) {
			$roles[] = array(
				'slug' => $slug,
				'name' => translate_user_role( $name ),
			);
		}
	}
	wp_localize_script(
		'snqc-settings',
		'snqcSettings',
		/**
		 * Data for the settings screen. The Pro modules add theirs here.
		 *
		 * @param array $data Data.
		 */
		apply_filters(
			'snqc_settings_data',
			array(
				'integrations'  => snqc_integrations(),
				'roles'         => $roles,
				'ipHeaders'     => array_keys( snqc_ip_headers() ),
				'logos'         => snqc_service_logos(),
				'ip'            => snqc_ip(),
			)
		)
	);
}
add_action( 'admin_enqueue_scripts', 'snqc_settings_assets' );

/**
 * Logos of the connected services, when their files are present in assets/img/services/.
 * The files are the companies' own artwork and are added by the site's developer.
 *
 * @return array Service => URL.
 */
function snqc_service_logos() {
	$out = array();
	/**
	 * Filters the services whose logo files are looked up: key => file name without extension.
	 *
	 * @param array $files Files.
	 */
	$files = (array) apply_filters(
		'snqc_service_logo_files',
		array(
			'turnstile' => 'turnstile',
			'hcaptcha'  => 'hcaptcha',
		)
	);
	foreach ( $files as $key => $file ) {
		foreach ( array( 'svg', 'png' ) as $ext ) {
			if ( file_exists( SNQC_DIR . 'assets/img/services/' . $file . '.' . $ext ) ) {
				$out[ $key ] = esc_url_raw( SNQC_URL . 'assets/img/services/' . $file . '.' . $ext );
				break;
			}
		}
	}
	return $out;
}
