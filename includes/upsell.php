<?php
/**
 * What Pro adds, for sites without a Pro license: a box in the calculator screen's sidebar, a link in the
 * plugins list, a card under the templates and "Go Pro" as the name of the Freemius pricing menu item.
 * Nothing here locks or greys out a feature; it only links to the Pro description and pricing.
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Whether to show the Pro offer.
 *
 * @return bool
 */
function snqc_show_upsell() {
	return function_exists( 'snqc_fs' ) && ! snqc_fs()->can_use_premium_code();
}

/**
 * Free and Pro side by side on the plugin's site.
 *
 * @return string
 */
function snqc_pro_info_url() {
	return 'https://www.spacenerd.space/#compare';
}

/**
 * The pricing screen with checkout, inside WordPress.
 *
 * @return string
 */
function snqc_pro_upgrade_url() {
	return snqc_fs()->get_upgrade_url();
}

/**
 * "Go Pro" instead of "Upgrade" for the Freemius menu item and plugin link. Runs on init, after the
 * translations can load.
 */
function snqc_upsell_labels() {
	if ( function_exists( 'snqc_fs' ) ) {
		snqc_fs()->override_i18n( array( 'upgrade' => __( 'Go Pro', 'spacenerd-quote-calculator' ) ) );
	}
}
add_action( 'init', 'snqc_upsell_labels' );

/**
 * "Pro features" in the plugins list.
 *
 * @param array $links Links.
 * @return array
 */
function snqc_upsell_plugin_link( $links ) {
	if ( snqc_show_upsell() ) {
		$links['snqc-pro'] = sprintf(
			'<a href="%1$s" target="_blank" rel="noopener" style="font-weight:600">%2$s</a>',
			esc_url( snqc_pro_info_url() ),
			esc_html__( 'Pro features', 'spacenerd-quote-calculator' )
		);
	}
	return $links;
}
add_filter( 'plugin_action_links_' . plugin_basename( SNQC_FILE ), 'snqc_upsell_plugin_link' );

/**
 * The sidebar box on the calculator screen. Low in the sidebar, so it never sits above Publish or Embed;
 * it can be collapsed or hidden in Screen Options like any other box.
 */
function snqc_upsell_meta_box() {
	if ( snqc_show_upsell() ) {
		add_meta_box( 'snqc-pro', __( 'Quote Calculator Pro', 'spacenerd-quote-calculator' ), 'snqc_render_upsell_box', 'snqc_calc', 'side', 'low' );
	}
}
add_action( 'add_meta_boxes_snqc_calc', 'snqc_upsell_meta_box', 20 );

/**
 * The box.
 */
function snqc_render_upsell_box() {
	$items = array(
		__( 'Conditional logic for fields and steps', 'spacenerd-quote-calculator' ),
		__( 'Repeatable groups: rooms, guests, items', 'spacenerd-quote-calculator' ),
		__( 'Online payment or deposit: Stripe, PayPal, WooCommerce', 'spacenerd-quote-calculator' ),
		__( 'PDF estimates and replies with a price', 'spacenerd-quote-calculator' ),
		__( 'Date ranges, file uploads, promo codes', 'spacenerd-quote-calculator' ),
		__( 'Calendar sync, webhooks, statistics', 'spacenerd-quote-calculator' ),
		__( '25 templates, 16 languages', 'spacenerd-quote-calculator' ),
	);
	echo '<div class="snqc-pro-box"><p>' . esc_html__( 'Take payments and handle more complex prices.', 'spacenerd-quote-calculator' ) . '</p><ul>';
	foreach ( $items as $item ) {
		echo '<li>' . esc_html( $item ) . '</li>';
	}
	printf(
		'</ul><p class="snqc-pro-box__actions"><a class="button button-primary" href="%1$s">%2$s</a> <a href="%3$s" target="_blank" rel="noopener">%4$s</a></p></div>',
		esc_url( snqc_pro_upgrade_url() ),
		esc_html__( 'Go Pro', 'spacenerd-quote-calculator' ),
		esc_url( snqc_pro_info_url() ),
		esc_html__( 'Compare Free and Pro', 'spacenerd-quote-calculator' )
	);
}

/**
 * Styles for the box: native admin look, a check before each line.
 */
function snqc_upsell_styles() {
	$screen = get_current_screen();
	if ( ! $screen || 'snqc_calc' !== $screen->post_type || ! snqc_show_upsell() ) {
		return;
	}
	wp_add_inline_style(
		'common',
		'.snqc-pro-box p{margin:8px 0;text-wrap:pretty}.snqc-pro-box ul{margin:10px 0 14px}.snqc-pro-box li{position:relative;padding-left:22px;margin:0 0 7px;line-height:1.45;text-wrap:pretty}'
		. '.snqc-pro-box li:before{content:"\f147";font:normal 18px/1 dashicons;position:absolute;left:-2px;top:1px;color:var(--wp-admin-theme-color,#2271b1)}'
		. '.snqc-pro-box__actions{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}'
	);
}
add_action( 'admin_enqueue_scripts', 'snqc_upsell_styles' );

/**
 * Data for the card under the templates in the builder.
 *
 * @param array $data Builder data.
 * @return array
 */
function snqc_upsell_builder_data( $data ) {
	if ( snqc_show_upsell() ) {
		$data['upsell'] = array(
			'url'  => snqc_pro_info_url(),
			'more' => 16,
		);
	}
	return $data;
}
add_filter( 'snqc_builder_data', 'snqc_upsell_builder_data' );
