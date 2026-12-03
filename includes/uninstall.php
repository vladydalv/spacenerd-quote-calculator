<?php
/**
 * Uninstall: removes everything only when "Keep data when the plugin is deleted" is off
 * (Quote Calculator → Settings). By default calculators, requests and settings are kept.
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Remove the plugin's data from the current site.
 */
function snqc_uninstall_site() {
	global $wpdb;
	wp_clear_scheduled_hook( 'snqc_retention' );
	$opt = get_option( 'snqc_integrations', array() );
	if ( ! is_array( $opt ) || ! isset( $opt['keepData'] ) || $opt['keepData'] ) {
		return;
	}
	// Posts and their meta, in batches.
	foreach ( array( 'snqc_entry', 'snqc_calc' ) as $type ) {
		do {
			$ids = $wpdb->get_col( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_type = %s LIMIT 200", $type ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
			foreach ( $ids as $id ) {
				wp_delete_post( (int) $id, true );
			}
		} while ( $ids );
	}
	// Uploaded files.
	$up  = wp_upload_dir( null, false );
	$dir = trailingslashit( $up['basedir'] ) . 'snqc-private';
	if ( is_dir( $dir ) ) {
		$it = new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $dir, FilesystemIterator::SKIP_DOTS ), RecursiveIteratorIterator::CHILD_FIRST );
		foreach ( $it as $f ) {
			$f->isDir() ? rmdir( $f->getPathname() ) : unlink( $f->getPathname() ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		}
		rmdir( $dir ); // phpcs:ignore WordPress.WP.AlternativeFunctions
	}
	$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}snqc_stats" ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.DirectDatabaseQuery.SchemaChange
	foreach ( array( 'snqc_defaults', 'snqc_integrations', 'snqc_db', 'snqc_email_index', 'snqc_caps', 'snqc_feed_key', 'snqc_review' ) as $o ) {
		delete_option( $o );
	}
	foreach ( wp_roles()->role_objects as $role ) {
		$role->remove_cap( 'snqc_requests' );
	}
	$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE '\\_transient\\_snqc\\_%' OR option_name LIKE '\\_transient\\_timeout\\_snqc\\_%'" ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
}

/**
 * Runs after Freemius reports the uninstall (hooked to after_uninstall), so both are kept in step.
 */
function snqc_uninstall() {
	if ( is_multisite() ) {
		foreach ( get_sites( array( 'fields' => 'ids', 'number' => 0 ) ) as $snqc_site_id ) {
			switch_to_blog( $snqc_site_id );
			snqc_uninstall_site();
			restore_current_blog();
		}
	} else {
		snqc_uninstall_site();
	}
}
