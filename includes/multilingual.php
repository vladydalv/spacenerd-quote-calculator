<?php
/**
 * Multilingual sites: Polylang, WPML and Polylang-compatible plugins (e.g. Translatera).
 *
 * Each language gets its own calculator (a translation of the original). Pages keep the
 * original calculator ID; the translation for the current language is shown automatically.
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Polylang: calculators are translatable, requests are not.
 *
 * @param array $types       Post types.
 * @param bool  $is_settings Listing on the settings screen.
 * @return array
 */
function snqc_pll_post_types( $types, $is_settings ) {
	$types['snqc_calc'] = 'snqc_calc';
	unset( $types['snqc_entry'] );
	return $types;
}
add_filter( 'pll_get_post_types', 'snqc_pll_post_types', 10, 2 );

/**
 * Polylang: copy the calculator to a new translation once (not kept in sync,
 * so texts can be translated).
 *
 * @param array $metas Meta keys.
 * @param bool  $sync  True when synchronizing existing translations.
 * @return array
 */
function snqc_pll_copy_metas( $metas, $sync ) {
	if ( ! $sync ) {
		$metas[] = SNQC_META;
	} else {
		$metas = array_diff( $metas, array( SNQC_META ) );
	}
	return $metas;
}
add_filter( 'pll_copy_post_metas', 'snqc_pll_copy_metas', 10, 2 );

/**
 * The calculator to show in the current language (falls back to the given one).
 *
 * @param int $id Calculator ID.
 * @return int
 */
function snqc_translated_id( $id ) {
	$t = 0;
	if ( function_exists( 'pll_get_post' ) ) {
		$t = (int) pll_get_post( $id );
	} elseif ( has_filter( 'wpml_object_id' ) ) {
		$t = (int) apply_filters( 'wpml_object_id', $id, 'snqc_calc', true );
	}
	/**
	 * Filter the calculator shown for the current language.
	 *
	 * @param int $t  Translated ID (0 = none).
	 * @param int $id Original ID.
	 */
	$t = (int) apply_filters( 'snqc_translated_id', $t, $id );
	return $t && 'publish' === get_post_status( $t ) && 'snqc_calc' === get_post_type( $t ) ? $t : $id;
}

/**
 * Language of a calculator (slug), or ''.
 *
 * @param int $id Calculator ID.
 * @return string
 */
function snqc_post_language( $id ) {
	if ( function_exists( 'pll_get_post_language' ) ) {
		return (string) pll_get_post_language( $id );
	}
	if ( has_filter( 'wpml_post_language_details' ) ) {
		$d = apply_filters( 'wpml_post_language_details', null, $id );
		return is_array( $d ) && ! empty( $d['language_code'] ) ? (string) $d['language_code'] : '';
	}
	return '';
}

/**
 * New translation (Polylang "+" button): start from the original's config if nothing was copied yet.
 *
 * @param array   $config Config.
 * @param WP_Post $post   New calculator.
 * @return array
 */
function snqc_config_from_source( $config, $post ) {
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended
	$from = isset( $_GET['from_post'] ) ? absint( $_GET['from_post'] ) : 0;
	if ( ! $from || $config['fields'] || get_post_meta( $post->ID, SNQC_META, true ) ) {
		return $config;
	}
	if ( 'snqc_calc' !== get_post_type( $from ) || ! current_user_can( 'edit_post', $from ) ) {
		return $config;
	}
	return snqc_get_config( $from, false );
}
add_filter( 'snqc_builder_config', 'snqc_config_from_source', 10, 2 );
