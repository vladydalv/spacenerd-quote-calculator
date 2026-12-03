<?php
/**
 * The look of Quote Calculator's own admin screens: a product bar with the plugin's sections on top of
 * every Quote Calculator screen, and one stylesheet for settings, requests and statistics.
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Which Quote Calculator screen is open ('' = not one of ours).
 *
 * @return string calcs|requests|stats|settings|''
 */
function snqc_admin_section() {
	$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
	if ( ! $screen ) {
		return '';
	}
	if ( ! empty( $GLOBALS['snqc_settings_hook'] ) && $GLOBALS['snqc_settings_hook'] === $screen->id ) {
		return 'settings';
	}
	if ( ! empty( $GLOBALS['snqc_stats_hook'] ) && $GLOBALS['snqc_stats_hook'] === $screen->id ) {
		return 'stats';
	}
	if ( 'snqc_entry' === $screen->post_type ) {
		return 'requests';
	}
	return 'snqc_calc' === $screen->post_type ? 'calcs' : '';
}

/**
 * Stylesheet and fonts.
 */
function snqc_admin_ui_assets() {
	if ( '' === snqc_admin_section() ) {
		return;
	}
	wp_enqueue_style( 'snqc-admin', SNQC_URL . 'assets/css/admin.css', array(), SNQC_VERSION );
	// The heading font ships with the plugin (SIL Open Font License); nothing is loaded from other sites.
	$base  = esc_url_raw( SNQC_URL . 'assets/fonts/' );
	$faces = '';
	foreach (
		array(
			'cyrillic-ext' => 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F',
			'cyrillic'     => 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
			'latin-ext'    => 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
			'latin'        => 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
		) as $subset => $range
	) {
		$faces .= '@font-face{font-family:"SNQC Display";font-style:normal;font-display:swap;font-weight:200 800;src:url(' . $base . 'manrope-' . $subset . '-wght-normal.woff2) format("woff2");unicode-range:' . $range . '}';
	}
	wp_add_inline_style( 'snqc-admin', $faces );
}
add_action( 'admin_enqueue_scripts', 'snqc_admin_ui_assets', 5 );

/**
 * Body class.
 *
 * @param string $classes Classes.
 * @return string
 */
function snqc_admin_body_class( $classes ) {
	$section = snqc_admin_section();
	return $section ? $classes . ' snqc-app snqc-app--' . $section : $classes;
}
add_filter( 'admin_body_class', 'snqc_admin_body_class' );

/**
 * The Quote Calculator mark: a slider above an equals sign — set a value, get the total.
 *
 * @param int $size Size in px.
 * @return string Inline SVG (static markup, safe to print).
 */
function snqc_logo_svg( $size = 28 ) {
	$size = (int) $size;
	return '<svg class="snqc-logo" width="' . $size . '" height="' . $size . '" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">'
		. '<rect width="32" height="32" rx="9" fill="#5b7cfa"/>'
		. '<path d="M8 11h16" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round"/>'
		. '<path d="M8 11h7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="15.5" cy="11" r="3.4" fill="#fff"/>'
		. '<path d="M10 19h12M10 23.5h12" stroke="#0b1026" stroke-width="2.6" stroke-linecap="round"/>'
		. '</svg>';
}

/**
 * The product bar.
 */
function snqc_admin_bar() {
	$section = snqc_admin_section();
	if ( '' === $section ) {
		return;
	}
	$items = array();
	if ( current_user_can( 'edit_posts' ) ) {
		$items['calcs'] = array( __( 'Calculators', 'spacenerd-quote-calculator' ), admin_url( 'edit.php?post_type=snqc_calc' ), 0 );
	}
	if ( current_user_can( 'snqc_requests' ) ) {
		$items['requests'] = array( __( 'Requests', 'spacenerd-quote-calculator' ), admin_url( 'edit.php?post_type=snqc_entry' ), function_exists( 'snqc_new_count' ) ? (int) snqc_new_count() : 0 );
	}
	if ( current_user_can( 'edit_pages' ) && function_exists( 'snqc_stats_menu' ) ) {
		$items['stats'] = array( __( 'Statistics', 'spacenerd-quote-calculator' ), admin_url( 'edit.php?post_type=snqc_calc&page=snqc-stats' ), 0 );
	}
	if ( current_user_can( 'manage_options' ) ) {
		$items['settings'] = array( __( 'Settings', 'spacenerd-quote-calculator' ), admin_url( 'edit.php?post_type=snqc_calc&page=snqc-settings' ), 0 );
	}
	// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- static SVG markup built in snqc_logo_svg().
	echo '<div class="snqc-bar"><span class="snqc-bar__brand">' . snqc_logo_svg() . 'Quote Calculator</span><nav class="snqc-bar__nav" aria-label="' . esc_attr__( 'Quote Calculator sections', 'spacenerd-quote-calculator' ) . '">';
	foreach ( $items as $key => $item ) {
		printf(
			'<a href="%1$s" class="snqc-bar__link%2$s"%3$s>%4$s%5$s</a>',
			esc_url( $item[1] ),
			$key === $section ? ' is-current' : '',
			$key === $section ? ' aria-current="page"' : '',
			esc_html( $item[0] ),
			$item[2] ? '<span class="snqc-bar__count">' . (int) $item[2] . '</span>' : ''
		);
	}
	echo '</nav>';
	if ( current_user_can( 'manage_options' ) && function_exists( 'snqc_show_upsell' ) && snqc_show_upsell() ) {
		echo '<a class="snqc-bar__pro" href="' . esc_url( snqc_pro_upgrade_url() ) . '"><span class="dashicons dashicons-star-filled" aria-hidden="true"></span>' . esc_html__( 'Go Pro', 'spacenerd-quote-calculator' ) . '</a>';
	}
	if ( current_user_can( 'edit_posts' ) ) {
		echo '<a class="snqc-bar__new" href="' . esc_url( admin_url( 'post-new.php?post_type=snqc_calc' ) ) . '">' . esc_html__( 'New calculator', 'spacenerd-quote-calculator' ) . '</a>';
	}
	echo '</div>';
}
add_action( 'in_admin_header', 'snqc_admin_bar' );

/**
 * Requests list: tabs by status (New, In progress…) instead of WordPress's All / Mine / Published.
 *
 * @param array $views Views.
 * @return array
 */
function snqc_entry_views( $views ) {
	global $wpdb;
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- one grouped count for the tabs.
	$rows   = $wpdb->get_results( "SELECT m.meta_value AS st, COUNT(*) AS n FROM {$wpdb->postmeta} m INNER JOIN {$wpdb->posts} p ON p.ID = m.post_id WHERE m.meta_key = '_snqc_status' AND p.post_type = 'snqc_entry' AND p.post_status = 'publish' GROUP BY m.meta_value" );
	$counts = array();
	foreach ( (array) $rows as $r ) {
		$counts[ $r->st ] = (int) $r->n;
	}
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- reading a list filter.
	$cur  = isset( $_GET['snqc_status'] ) ? sanitize_key( wp_unslash( $_GET['snqc_status'] ) ) : '';
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended
	$main = '' === $cur && empty( $_GET['post_status'] );
	$base = admin_url( 'edit.php?post_type=snqc_entry' );
	$out  = array(
		'all' => sprintf( '<a href="%s"%s>%s <span class="count">(%d)</span></a>', esc_url( $base ), $main ? ' class="current" aria-current="page"' : '', esc_html__( 'All', 'spacenerd-quote-calculator' ), array_sum( $counts ) ),
	);
	foreach ( snqc_statuses() as $key => $label ) {
		if ( empty( $counts[ $key ] ) && $cur !== $key ) {
			continue;
		}
		$out[ 'st-' . $key ] = sprintf( '<a href="%s"%s>%s <span class="count">(%d)</span></a>', esc_url( add_query_arg( 'snqc_status', $key, $base ) ), $cur === $key ? ' class="current" aria-current="page"' : '', esc_html( $label ), isset( $counts[ $key ] ) ? $counts[ $key ] : 0 );
	}
	if ( isset( $views['trash'] ) ) {
		$out['trash'] = $views['trash'];
	}
	return $out;
}
add_filter( 'views_edit-snqc_entry', 'snqc_entry_views' );

/**
 * Requests list: the date without the word "Published".
 *
 * @param string  $status Status text.
 * @param WP_Post $post   Post.
 * @return string
 */
function snqc_entry_date_status( $status, $post ) {
	return 'snqc_entry' === $post->post_type ? '' : $status;
}
add_filter( 'post_date_column_status', 'snqc_entry_date_status', 10, 2 );

/* ---------- "Edit calculator" in the toolbar of the site ---------- */

/**
 * The mark takes the colours of the other toolbar icons: grey, blue on hover and focus.
 */
function snqc_toolbar_icon_colors() {
	if ( ! is_admin_bar_showing() ) {
		return;
	}
	wp_add_inline_style(
		'admin-bar',
		'#wpadminbar #wp-admin-bar-snqc-edit .ab-icon{background-color:rgba(240,246,252,.6)}'
		. '#wpadminbar #wp-admin-bar-snqc-edit:hover .ab-icon,#wpadminbar #wp-admin-bar-snqc-edit .ab-item:focus .ab-icon{background-color:#72aee6}'
	);
}
add_action( 'wp_enqueue_scripts', 'snqc_toolbar_icon_colors' );

/**
 * Inline style that draws the Quote Calculator mark as a mask filled with the current text colour.
 *
 * @return string
 */
function snqc_toolbar_icon_style() {
	$icon = snqc_menu_icon();
	if ( 0 !== strpos( $icon, 'data:' ) ) {
		return '';
	}
	$mask = 'url(' . $icon . ') center / 18px 18px no-repeat';
	return 'width:20px;height:20px;margin:6px 6px 0 0;padding:0;top:0;-webkit-mask:' . $mask . ';mask:' . $mask . ';';
}

/**
 * A place in the toolbar for the shortcut. It stays hidden until the page is known to show a
 * calculator: the toolbar is printed before the page content, so the links are filled in at the
 * end of the page.
 *
 * @param WP_Admin_Bar $bar Toolbar.
 */
function snqc_toolbar_node( $bar ) {
	if ( is_admin() || ! current_user_can( 'edit_posts' ) ) {
		return;
	}
	$bar->add_node(
		array(
			'id'    => 'snqc-edit',
			// The Quote Calculator mark, painted in the toolbar's own text colour (it changes on hover like the other icons).
			'title' => '<span class="ab-icon" style="' . esc_attr( snqc_toolbar_icon_style() ) . '" aria-hidden="true"></span><span class="ab-label">' . esc_html__( 'Edit calculator', 'spacenerd-quote-calculator' ) . '</span>',
			'href'  => admin_url( 'edit.php?post_type=snqc_calc' ),
			'meta'  => array( 'class' => 'hidden' ),
		)
	);
}
add_action( 'admin_bar_menu', 'snqc_toolbar_node', 81 );

/**
 * The site has no ".hidden" rule of its own: hide the empty shortcut.
 */
function snqc_toolbar_style() {
	if ( is_admin_bar_showing() ) {
		wp_add_inline_style( 'admin-bar', '#wpadminbar #wp-admin-bar-snqc-edit.hidden{display:none}' );
	}
}
add_action( 'wp_enqueue_scripts', 'snqc_toolbar_style', 20 );

/**
 * Fill the shortcut with the calculators shown on this page: one calculator opens straight in
 * the builder, several are listed by name.
 */
function snqc_toolbar_fill() {
	if ( empty( $GLOBALS['snqc_on_page'] ) || ! is_admin_bar_showing() ) {
		return;
	}
	$items = array();
	foreach ( (array) $GLOBALS['snqc_on_page'] as $id => $title ) {
		$items[] = array(
			'title'    => '' !== $title ? $title : '#' . $id,
			'edit'     => get_edit_post_link( $id, 'raw' ),
			'requests' => current_user_can( 'snqc_requests' ) ? admin_url( 'edit.php?post_type=snqc_entry&snqc_calc=' . (int) $id ) : '',
		);
	}
	$data = array(
		'items'    => $items,
		'many'     => __( 'Edit calculators', 'spacenerd-quote-calculator' ),
		'requests' => __( 'Requests', 'spacenerd-quote-calculator' ),
	);
	$js = '(function(d){var n=document.getElementById("wp-admin-bar-snqc-edit");if(!n||!d.items.length){return;}'
		. 'var top=n.querySelector("a.ab-item"),list=[];'
		. 'function row(t,h){var li=document.createElement("li"),a=document.createElement("a");a.className="ab-item";a.href=h;a.textContent=t;li.appendChild(a);return li;}'
		. 'if(d.items.length===1){top.href=d.items[0].edit;if(d.items[0].requests){list.push(row(d.requests,d.items[0].requests));}}'
		. 'else{var l=n.querySelector(".ab-label");if(l){l.textContent=d.many;}d.items.forEach(function(x){list.push(row(x.title,x.edit));});}'
		. 'if(list.length){var w=document.createElement("div"),u=document.createElement("ul");w.className="ab-sub-wrapper";u.className="ab-submenu";list.forEach(function(x){u.appendChild(x);});w.appendChild(u);n.appendChild(w);n.classList.add("menupop");top.setAttribute("aria-haspopup","true");}'
		. 'n.classList.remove("hidden");})(' . wp_json_encode( $data ) . ');';
	wp_print_inline_script_tag( $js );
}
add_action( 'wp_footer', 'snqc_toolbar_fill', 5 );
