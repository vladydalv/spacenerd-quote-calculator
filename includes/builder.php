<?php
/**
 * Admin builder (React via wp.element / wp.components, no build step).
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Meta boxes on the calculator edit screen.
 */
function snqc_builder_meta_boxes() {
	add_meta_box( 'snqc-builder', __( 'Calculator builder', 'spacenerd-quote-calculator' ), 'snqc_render_builder_box', 'snqc_calc', 'normal', 'high' );
	add_meta_box( 'snqc-embed', __( 'Embed', 'spacenerd-quote-calculator' ), 'snqc_render_embed_box', 'snqc_calc', 'side', 'default' );
}
add_action( 'add_meta_boxes_snqc_calc', 'snqc_builder_meta_boxes' );

/**
 * Builder mount point + hidden field with config JSON.
 *
 * @param WP_Post $post Post.
 */
function snqc_render_builder_box( $post ) {
	wp_nonce_field( 'snqc_save', 'snqc_nonce' );
	/**
	 * Filter the config loaded into the builder.
	 *
	 * @param array   $config Config.
	 * @param WP_Post $post   Calculator.
	 */
	$config = apply_filters( 'snqc_builder_config', snqc_get_config( $post->ID, false ), $post );
	printf(
		'<input type="hidden" name="snqc_config" id="snqc-config-input" value="%s" />',
		esc_attr( wp_json_encode( $config ) )
	);
	echo '<div id="snqc-builder-root"><p class="snqc-loading">' . esc_html__( 'Loading builder…', 'spacenerd-quote-calculator' ) . '</p></div>';
}

/**
 * Embed instructions.
 *
 * @param WP_Post $post Post.
 */
function snqc_render_embed_box( $post ) {
	echo '<p>' . esc_html__( 'Block editor: add the “Quote Calculator” block and pick this calculator.', 'spacenerd-quote-calculator' ) . '</p>';
	echo '<p>' . esc_html__( 'Shortcode:', 'spacenerd-quote-calculator' ) . '</p>';
	printf( '<input type="text" readonly class="widefat code" onfocus="this.select()" value="%s" />', esc_attr( '[snqc id="' . $post->ID . '"]' ) );
}

/**
 * Save config.
 *
 * @param int $post_id Post ID.
 */
function snqc_save_builder( $post_id ) {
	if ( ! isset( $_POST['snqc_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['snqc_nonce'] ) ), 'snqc_save' ) ) {
		return;
	}
	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
		return;
	}
	if ( ! current_user_can( 'edit_post', $post_id ) || ! isset( $_POST['snqc_config'] ) ) {
		return;
	}
	// Sanitized field by field in snqc_sanitize_config().
	$raw = wp_unslash( $_POST['snqc_config'] ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
	// A cut-off or broken value (e.g. a request size limit) must not replace the calculator with an empty one.
	$decoded = json_decode( (string) $raw, true );
	if ( ! is_array( $decoded ) || ! isset( $decoded['fields'] ) || ! is_array( $decoded['fields'] ) ) {
		snqc_flash( 'error', __( 'The calculator could not be saved: the data arrived incomplete. Your previous version was kept. Please try again.', 'spacenerd-quote-calculator' ) );
		return;
	}
	$config = snqc_sanitize_config( $decoded );
	update_post_meta( $post_id, SNQC_META, wp_slash( wp_json_encode( $config ) ) );
}
add_action( 'save_post_snqc_calc', 'snqc_save_builder' );

/**
 * Theme color palette grouped by origin, for ColorPalette.
 *
 * @return array
 */
function snqc_palette() {
	$out     = array();
	$palette = function_exists( 'wp_get_global_settings' ) ? wp_get_global_settings( array( 'color', 'palette' ) ) : array();
	$names   = array(
		'theme'   => __( 'Theme', 'spacenerd-quote-calculator' ),
		'custom'  => __( 'Custom', 'spacenerd-quote-calculator' ),
		'default' => __( 'Default', 'spacenerd-quote-calculator' ),
	);
	foreach ( $names as $origin => $label ) {
		if ( ! empty( $palette[ $origin ] ) ) {
			$colors = array();
			foreach ( $palette[ $origin ] as $c ) {
				$colors[] = array(
					'name'  => $c['name'],
					'color' => $c['color'],
				);
			}
			$out[] = array(
				'name'   => $label,
				'colors' => $colors,
			);
		}
	}
	return $out;
}

/**
 * Theme font families as CSS variable references (resolved inside the shadow root).
 *
 * @return array
 */
function snqc_font_families() {
	$out = array();
	$all = function_exists( 'wp_get_global_settings' ) ? wp_get_global_settings( array( 'typography', 'fontFamilies' ) ) : array();
	foreach ( array( 'theme', 'custom', 'default' ) as $origin ) {
		if ( empty( $all[ $origin ] ) ) {
			continue;
		}
		foreach ( $all[ $origin ] as $f ) {
			if ( empty( $f['slug'] ) ) {
				continue;
			}
			$out[] = array(
				'value' => 'var(--wp--preset--font-family--' . sanitize_key( $f['slug'] ) . ')',
				'label' => isset( $f['name'] ) ? $f['name'] : $f['slug'],
			);
		}
	}
	return $out;
}

/**
 * Enqueue builder assets.
 *
 * @param string $hook Hook suffix.
 */
function snqc_builder_assets( $hook ) {
	$screen = get_current_screen();
	if ( ! $screen || 'snqc_calc' !== $screen->post_type || ! in_array( $hook, array( 'post.php', 'post-new.php' ), true ) ) {
		return;
	}
	wp_enqueue_media();
	snqc_register_front_assets();
	snqc_register_admin_shared();

	wp_enqueue_style( 'snqc-builder', SNQC_URL . 'assets/css/builder.css', array( 'wp-components' ), SNQC_VERSION );
	wp_register_script( 'snqc-templates', SNQC_URL . 'assets/js/templates.js', array( 'wp-i18n' ), SNQC_VERSION, true );
	wp_set_script_translations( 'snqc-templates', 'spacenerd-quote-calculator', SNQC_DIR . 'languages' );
	wp_enqueue_script(
		'snqc-builder',
		SNQC_URL . 'assets/js/builder.js',
		array( 'wp-element', 'wp-components', 'wp-i18n', 'wp-media-utils', 'wp-primitives', 'snqc-engine', 'snqc-front', 'snqc-admin-shared', 'snqc-templates' ),
		SNQC_VERSION,
		true
	);
	wp_set_script_translations( 'snqc-builder', 'spacenerd-quote-calculator', SNQC_DIR . 'languages' );
	wp_localize_script(
		'snqc-builder',
		'snqcBuilder',
		/**
		 * Data for the builder. The Pro modules add theirs here.
		 *
		 * @param array $data Data.
		 */
		apply_filters(
			'snqc_builder_data',
			array(
				'defaults'      => snqc_default_config(),
				'fieldDefaults' => snqc_field_defaults(),
				'palette'       => snqc_palette(),
				'fonts'         => snqc_font_families(),
				'adminEmail'    => get_option( 'admin_email' ),
				'privacyUrl'    => (string) get_privacy_policy_url(),
				'postId'        => isset( $GLOBALS['post'] ) && $GLOBALS['post'] instanceof WP_Post ? (int) $GLOBALS['post']->ID : 0,
				'siteName'      => wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES ),
				'siteDomain'    => preg_replace( '/^www\./', '', (string) wp_parse_url( home_url(), PHP_URL_HOST ) ),
				'front'         => snqc_front_data(),
			)
		)
	);
}
add_action( 'admin_enqueue_scripts', 'snqc_builder_assets' );
