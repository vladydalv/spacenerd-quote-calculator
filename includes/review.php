<?php
/**
 * A one-line request for a review on WordPress.org, shown on Quote Calculator's own list and settings
 * screens to administrators, only after the plugin has been in use: once a request has arrived, or two
 * weeks after the first visit when a calculator is published. "Maybe later" hides it for 30 days and can
 * be used once; "Don't ask again" and "Leave a review" hide it for good.
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Stored state: first seen, hidden until, times postponed, done.
 *
 * @return array
 */
function snqc_review_state() {
	$s = get_option( 'snqc_review', array() );
	return wp_parse_args(
		is_array( $s ) ? $s : array(),
		array(
			'start' => 0,
			'until' => 0,
			'later' => 0,
			'done'  => false,
		)
	);
}

/**
 * Whether the plugin has been used enough to ask.
 *
 * @param array $s State.
 * @return bool
 */
function snqc_review_earned( $s ) {
	$entries = wp_count_posts( 'snqc_entry' );
	foreach ( (array) $entries as $n ) {
		if ( (int) $n > 0 ) {
			return true;
		}
	}
	$calcs = wp_count_posts( 'snqc_calc' );
	return $s['start'] && time() - $s['start'] >= 14 * DAY_IN_SECONDS && ! empty( $calcs->publish );
}

/**
 * Remembers the first visit and handles the notice's links.
 */
function snqc_review_admin_init() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$s = snqc_review_state();
	if ( ! $s['start'] ) {
		$s['start'] = time();
		update_option( 'snqc_review', $s, false );
	}
	if ( ! isset( $_GET['snqc_review'], $_GET['_wpnonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_GET['_wpnonce'] ) ), 'snqc_review' ) ) {
		return;
	}
	$act = sanitize_key( wp_unslash( $_GET['snqc_review'] ) );
	if ( 'later' === $act && $s['later'] < 1 ) {
		$s['later']++;
		$s['until'] = time() + 30 * DAY_IN_SECONDS;
	} else {
		$s['done'] = true;
	}
	update_option( 'snqc_review', $s, false );
	if ( 'rate' === $act ) {
		wp_redirect( 'https://wordpress.org/support/plugin/spacenerd-quote-calculator/reviews/#new-post' ); // phpcs:ignore WordPress.Security.SafeRedirect.wp_redirect_wp_redirect -- The review form on WordPress.org.
		exit;
	}
	wp_safe_redirect( remove_query_arg( array( 'snqc_review', '_wpnonce' ) ) );
	exit;
}
add_action( 'admin_init', 'snqc_review_admin_init' );

/**
 * The notice.
 */
function snqc_review_notice() {
	$screen = get_current_screen();
	if ( ! current_user_can( 'manage_options' ) || '' === snqc_admin_section() || ! $screen || 'post' === $screen->base ) {
		return;
	}
	$s = snqc_review_state();
	if ( $s['done'] || time() < $s['until'] || ! snqc_review_earned( $s ) ) {
		return;
	}
	$url = static function ( $act ) {
		return wp_nonce_url( add_query_arg( 'snqc_review', $act ), 'snqc_review' );
	};
	printf(
		'<div class="notice notice-info snqc-review"><p>%1$s</p><p><a class="button button-primary" href="%2$s" target="_blank" rel="noopener">%3$s</a> %4$s<a class="button-link" href="%5$s">%6$s</a></p></div>',
		esc_html__( 'Is Quote Calculator useful to you? A short review on WordPress.org helps other people find it. It takes a minute.', 'spacenerd-quote-calculator' ),
		esc_url( $url( 'rate' ) ),
		esc_html__( 'Leave a review', 'spacenerd-quote-calculator' ),
		$s['later'] < 1 ? '<a class="button" href="' . esc_url( $url( 'later' ) ) . '">' . esc_html__( 'Maybe later', 'spacenerd-quote-calculator' ) . '</a> ' : '',
		esc_url( $url( 'never' ) ),
		esc_html__( 'Don\'t ask again', 'spacenerd-quote-calculator' )
	);
}
add_action( 'admin_notices', 'snqc_review_notice' );
