<?php
/**
 * Post types: calculators and entries (requests).
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Register post types.
 */
function snqc_register_post_types() {
	register_post_type(
		'snqc_calc',
		array(
			'labels'              => array(
				'name'               => __( 'Calculators', 'spacenerd-quote-calculator' ),
				'singular_name'      => __( 'Calculator', 'spacenerd-quote-calculator' ),
				'menu_name'          => __( 'Quote Calculator', 'spacenerd-quote-calculator' ),
				'all_items'          => __( 'Calculators', 'spacenerd-quote-calculator' ),
				'add_new'            => __( 'Add New', 'spacenerd-quote-calculator' ),
				'add_new_item'       => __( 'Add New Calculator', 'spacenerd-quote-calculator' ),
				'edit_item'          => __( 'Edit Calculator', 'spacenerd-quote-calculator' ),
				'new_item'           => __( 'New Calculator', 'spacenerd-quote-calculator' ),
				'search_items'       => __( 'Search Calculators', 'spacenerd-quote-calculator' ),
				'not_found'          => __( 'No calculators found.', 'spacenerd-quote-calculator' ),
				'not_found_in_trash' => __( 'No calculators found in Trash.', 'spacenerd-quote-calculator' ),
			),
			'public'              => false,
			'show_ui'             => true,
			'show_in_menu'        => true,
			'show_in_rest'        => false,
			'menu_icon'           => snqc_menu_icon(),
			'menu_position'       => 58,
			'supports'            => array( 'title' ),
			'capability_type'     => 'page',
			'map_meta_cap'        => true,
			'exclude_from_search' => true,
		)
	);

	register_post_type(
		'snqc_entry',
		array(
			'labels'          => array(
				'name'          => __( 'Requests', 'spacenerd-quote-calculator' ),
				'singular_name' => __( 'Request', 'spacenerd-quote-calculator' ),
				'all_items'     => __( 'Requests', 'spacenerd-quote-calculator' ),
				'edit_item'     => __( 'Request', 'spacenerd-quote-calculator' ),
				'search_items'  => __( 'Search Requests', 'spacenerd-quote-calculator' ),
				'not_found'     => __( 'No requests yet.', 'spacenerd-quote-calculator' ),
			),
			'public'          => false,
			'show_ui'         => true,
			'show_in_menu'    => 'edit.php?post_type=snqc_calc',
			'show_in_rest'    => false,
			'supports'        => false,
			// Requests hold personal data: one dedicated capability, given to administrators and to the
			// roles chosen in Quote Calculator → Settings.
			'capability_type' => 'snqc_entry',
			'capabilities'    => array_merge(
				array_fill_keys(
					array( 'edit_posts', 'edit_others_posts', 'edit_private_posts', 'edit_published_posts', 'publish_posts', 'read_private_posts', 'delete_posts', 'delete_others_posts', 'delete_private_posts', 'delete_published_posts' ),
					'snqc_requests'
				),
				array( 'create_posts' => 'do_not_allow' )
			),
			'map_meta_cap'    => true,
		)
	);
}
add_action( 'init', 'snqc_register_post_types' );

/**
 * Give the "see requests" capability to administrators and the chosen roles, take it from the rest.
 */
function snqc_sync_caps() {
	$allowed = array_merge( array( 'administrator' ), snqc_integrations()['roles'] );
	foreach ( wp_roles()->role_objects as $slug => $role ) {
		if ( in_array( $slug, $allowed, true ) ) {
			$role->add_cap( 'snqc_requests' );
		} elseif ( $role->has_cap( 'snqc_requests' ) ) {
			$role->remove_cap( 'snqc_requests' );
		}
	}
	update_option( 'snqc_caps', '1' );
}
add_action( 'update_option_snqc_integrations', 'snqc_sync_caps', 20, 0 );
add_action( 'add_option_snqc_integrations', 'snqc_sync_caps', 20, 0 );
add_action(
	'init',
	static function () {
		if ( '1' !== get_option( 'snqc_caps' ) ) {
			snqc_sync_caps();
		}
	},
	6
);

/**
 * Number of requests per calculator (one query for the whole list).
 *
 * @return array Calculator ID => count.
 */
function snqc_entry_counts() {
	static $counts = null;
	if ( null === $counts ) {
		global $wpdb;
		$counts = array();
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery
		$rows = $wpdb->get_results( "SELECT m.meta_value AS calc, COUNT(*) AS n FROM {$wpdb->postmeta} m INNER JOIN {$wpdb->posts} p ON p.ID = m.post_id WHERE m.meta_key = '_snqc_calc_id' AND p.post_type = 'snqc_entry' AND p.post_status = 'publish' GROUP BY m.meta_value" );
		foreach ( (array) $rows as $r ) {
			$counts[ (int) $r->calc ] = (int) $r->n;
		}
	}
	return $counts;
}

/**
 * Calculator list columns.
 *
 * @param array $cols Columns.
 * @return array
 */
function snqc_calc_columns( $cols ) {
	$date = $cols['date'];
	unset( $cols['date'] );
	$cols['snqc_shortcode'] = __( 'Shortcode', 'spacenerd-quote-calculator' );
	$cols['snqc_fields']    = __( 'Fields', 'spacenerd-quote-calculator' );
	$cols['snqc_entries']   = __( 'Requests', 'spacenerd-quote-calculator' );
	$cols['date']                = $date;
	return $cols;
}
add_filter( 'manage_snqc_calc_posts_columns', 'snqc_calc_columns' );

/**
 * Render calculator list columns.
 *
 * @param string $col     Column.
 * @param int    $post_id Post ID.
 */
function snqc_calc_column( $col, $post_id ) {
	if ( 'snqc_shortcode' === $col ) {
		printf( '<code class="snqc-copy" title="%s">[snqc id="%d"]</code>', esc_attr__( 'Click to copy', 'spacenerd-quote-calculator' ), (int) $post_id );
	} elseif ( 'snqc_fields' === $col ) {
		$c = snqc_get_config( $post_id, false );
		echo (int) count( $c['fields'] );
	} elseif ( 'snqc_entries' === $col ) {
		$counts = snqc_entry_counts();
		$n      = isset( $counts[ $post_id ] ) ? $counts[ $post_id ] : 0;
		if ( ! current_user_can( 'snqc_requests' ) ) {
			echo (int) $n;
			return;
		}
		$url = add_query_arg(
			array(
				'post_type'      => 'snqc_entry',
				'snqc_calc' => $post_id,
			),
			admin_url( 'edit.php' )
		);
		printf( '<a href="%s">%d</a>', esc_url( $url ), (int) $n );
	}
}
add_action( 'manage_snqc_calc_posts_custom_column', 'snqc_calc_column', 10, 2 );

/**
 * Duplicate row action.
 *
 * @param array   $actions Actions.
 * @param WP_Post $post    Post.
 * @return array
 */
function snqc_row_actions( $actions, $post ) {
	if ( 'snqc_calc' === $post->post_type && current_user_can( 'edit_post', $post->ID ) ) {
		$url                  = wp_nonce_url( admin_url( 'admin-post.php?action=snqc_duplicate&post=' . $post->ID ), 'snqc_duplicate_' . $post->ID );
		$actions['duplicate'] = '<a href="' . esc_url( $url ) . '">' . esc_html__( 'Duplicate', 'spacenerd-quote-calculator' ) . '</a>';
	}
	return $actions;
}
add_filter( 'post_row_actions', 'snqc_row_actions', 10, 2 );

/**
 * Handle duplicate.
 */
function snqc_handle_duplicate() {
	$id = isset( $_GET['post'] ) ? absint( $_GET['post'] ) : 0;
	check_admin_referer( 'snqc_duplicate_' . $id );
	if ( ! $id || 'snqc_calc' !== get_post_type( $id ) || ! current_user_can( 'edit_post', $id ) ) {
		wp_die( esc_html__( 'Not allowed.', 'spacenerd-quote-calculator' ) );
	}
	$new = wp_insert_post(
		array(
			'post_type'   => 'snqc_calc',
			'post_status' => 'draft',
			/* translators: %s: calculator title. */
			'post_title'  => sprintf( __( '%s (copy)', 'spacenerd-quote-calculator' ), get_post_field( 'post_title', $id ) ),
		)
	);
	if ( $new && ! is_wp_error( $new ) ) {
		update_post_meta( $new, SNQC_META, wp_slash( wp_json_encode( snqc_get_config( $id, false ) ) ) );
		wp_safe_redirect( get_edit_post_link( $new, 'raw' ) );
		exit;
	}
	wp_safe_redirect( admin_url( 'edit.php?post_type=snqc_calc' ) );
	exit;
}
add_action( 'admin_post_snqc_duplicate', 'snqc_handle_duplicate' );

/**
 * Admin list helper script (click to copy shortcode).
 */
function snqc_list_assets() {
	$screen = get_current_screen();
	if ( ! $screen || 'edit-snqc_calc' !== $screen->id ) {
		return;
	}
	wp_add_inline_script(
		'common',
		"document.addEventListener('click',function(e){var c=e.target.closest('.snqc-copy');if(!c||!navigator.clipboard)return;navigator.clipboard.writeText(c.textContent);c.style.background='#d1fae5';setTimeout(function(){c.style.background=''},800);});"
	);
}
add_action( 'admin_enqueue_scripts', 'snqc_list_assets' );

/**
 * The one-colour Quote Calculator mark for the admin menu (WordPress recolours it to match the admin colour scheme).
 *
 * @return string Data URI, or a Dashicon name when the file is missing.
 */
function snqc_menu_icon() {
	$file = SNQC_DIR . 'assets/img/snqc-mono.svg';
	if ( ! is_readable( $file ) ) {
		return 'dashicons-calculator';
	}
	// phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode, WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- A local image for the menu icon, the format WordPress documents for register_post_type().
	return 'data:image/svg+xml;base64,' . base64_encode( file_get_contents( $file ) );
}
