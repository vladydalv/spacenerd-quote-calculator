<?php
/**
 * Frontend rendering: assets, shortcode, block.
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Register frontend assets (enqueued only when a calculator is rendered).
 */
function snqc_register_front_assets() {
	if ( wp_script_is( 'snqc-front', 'registered' ) ) {
		return;
	}
	wp_register_script( 'snqc-engine', SNQC_URL . 'assets/js/engine.js', array(), SNQC_VERSION, true );
	/**
	 * Filters the scripts the calculator front end depends on.
	 *
	 * @param string[] $deps Script handles.
	 */
	$deps = (array) apply_filters( 'snqc_front_deps', array( 'snqc-engine' ) );
	wp_register_script( 'snqc-front', SNQC_URL . 'assets/js/front.js', $deps, SNQC_VERSION, true );
	wp_localize_script( 'snqc-front', 'snqcFront', snqc_front_data() );
}
// Registered on demand (rendering, builder, block editor), not on every request: the data includes the CSS text.

/**
 * Frontend CSS text (minified lightly) for the shadow root.
 *
 * @return string
 */
function snqc_front_css() {
	static $css = null;
	if ( null === $css ) {
		$css = (string) file_get_contents( SNQC_DIR . 'assets/css/front.css' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
		$css = preg_replace( '#/\*.*?\*/#s', '', $css );
		$css = preg_replace( '/\s+/', ' ', $css );
	}
	return $css;
}

/**
 * Data for the frontend script.
 *
 * @return array
 */
function snqc_front_data() {
	$data = array(
		'restUrl'  => esc_url_raw( rest_url( 'snqc/v1/submit' ) ),
		// "3 nights" in every plural form of the site language, picked in the browser with Intl.PluralRules.
		'plural'       => array(
			'night'    => snqc_plural_forms( 'night' ),
			'day'      => snqc_plural_forms( 'day' ),
			'minItems' => snqc_plural_forms( 'minItems' ),
			'items'    => snqc_plural_forms( 'items' ),
		),
		// Styles are injected into each calculator's shadow root, isolated from the theme.
		/**
		 * CSS injected into every calculator (inside its shadow root).
		 *
		 * @param string $css The plugin stylesheet.
		 */
		'css'     => apply_filters( 'snqc_front_css', snqc_front_css() ),
		'locale'   => str_replace( '_', '-', get_locale() ),
		'weekStart' => (int) get_option( 'start_of_week', 1 ),
		'captcha'  => snqc_captcha_public(),
		'site'    => get_bloginfo( 'name' ),
		'i18n'    => array(
			'required'     => __( 'This field is required.', 'spacenerd-quote-calculator' ),
			'email'        => __( 'Please enter a valid email address.', 'spacenerd-quote-calculator' ),
			'range'        => __( 'Please select both dates.', 'spacenerd-quote-calculator' ),
			'sending'      => __( 'Sending…', 'spacenerd-quote-calculator' ),
			'error'        => __( 'Something went wrong. Please try again.', 'spacenerd-quote-calculator' ),
			'preview'      => __( 'Preview mode — requests are not sent.', 'spacenerd-quote-calculator' ),
			'from'         => __( 'From', 'spacenerd-quote-calculator' ),
			'addCalendar'  => __( 'Add to calendar', 'spacenerd-quote-calculator' ),
			'calGoogle'    => __( 'Google Calendar', 'spacenerd-quote-calculator' ),
			'calOutlook'   => __( 'Outlook.com', 'spacenerd-quote-calculator' ),
			'calIcs'       => __( 'Apple Calendar or other (.ics)', 'spacenerd-quote-calculator' ),
			'pickDate'     => __( 'Choose a date', 'spacenerd-quote-calculator' ),
			'pickStart'    => __( 'Choose the first day.', 'spacenerd-quote-calculator' ),
			'pickEnd'      => __( 'Now choose the last day.', 'spacenerd-quote-calculator' ),
			'prevMonth'    => __( 'Previous month', 'spacenerd-quote-calculator' ),
			'nextMonth'    => __( 'Next month', 'spacenerd-quote-calculator' ),
			'clear'        => __( 'Clear', 'spacenerd-quote-calculator' ),
			'to'           => __( 'To', 'spacenerd-quote-calculator' ),
			'yes'          => __( 'Yes', 'spacenerd-quote-calculator' ),
			'item'         => __( 'Item', 'spacenerd-quote-calculator' ),
			'details'      => __( 'Details', 'spacenerd-quote-calculator' ),
			'amount'       => __( 'Amount', 'spacenerd-quote-calculator' ),
			'date'         => __( 'Date', 'spacenerd-quote-calculator' ),
			'number'       => __( 'No.', 'spacenerd-quote-calculator' ),
			'customer'     => __( 'Customer', 'spacenerd-quote-calculator' ),
			'decrease'     => __( 'Decrease', 'spacenerd-quote-calculator' ),
			'increase'     => __( 'Increase', 'spacenerd-quote-calculator' ),
			'startOver'    => __( 'Start over', 'spacenerd-quote-calculator' ),
			'empty'        => __( 'Select options to see your estimate.', 'spacenerd-quote-calculator' ),
			'stepFallback' => __( 'Options', 'spacenerd-quote-calculator' ),
			/* translators: %s: tax name and rate, e.g. VAT 21%. */
			'inclTax'      => __( 'incl. %s', 'spacenerd-quote-calculator' ),
			'rounding'     => __( 'Rounding', 'spacenerd-quote-calculator' ),
			/* translators: %s: list of field names. */
			'incomplete'   => __( 'Complete %s to see the full price.', 'spacenerd-quote-calculator' ),
			/* translators: %s: request number. */
			'requestNo'    => __( 'Request number: %s', 'spacenerd-quote-calculator' ),
			/* translators: %s: percentage, e.g. 10. */
			'rangeLabel'   => __( 'Likely range ±%s%%', 'spacenerd-quote-calculator' ),
			/* translators: %s: tax name, e.g. VAT. */
			'exclTax'      => __( 'excl. %s', 'spacenerd-quote-calculator' ),
			/* translators: 1: minimum order amount, 2: amount still missing. */
			'belowMinimum' => __( 'The minimum order is %1$s. Add %2$s more to send a request.', 'spacenerd-quote-calculator' ),
			'moreInfo'     => __( 'More information', 'spacenerd-quote-calculator' ),
			'opening'      => __( 'Opening the payment page…', 'spacenerd-quote-calculator' ),
			'checking'     => __( 'Checking your payment…', 'spacenerd-quote-calculator' ),
			'payPending'   => __( 'Payment not completed', 'spacenerd-quote-calculator' ),
			'payPendingMsg' => __( 'Your request is saved. You can pay now, or we will contact you about the payment.', 'spacenerd-quote-calculator' ),
			/* translators: %s: amount. */
			'payNow'       => __( 'Pay %s now', 'spacenerd-quote-calculator' ),
			/* translators: 1: percentage, 2: amount. */
			'depositNote'  => __( 'To pay now (%1$s%% deposit): %2$s', 'spacenerd-quote-calculator' ),
			/* translators: %s: amount. */
			'paidAmount'   => __( 'Paid: %s', 'spacenerd-quote-calculator' ),
			'captcha'      => __( 'Please complete the spam check.', 'spacenerd-quote-calculator' ),
			'chooseFile'   => __( 'Choose a file or drop it here', 'spacenerd-quote-calculator' ),
			'chooseFiles'  => __( 'Choose files or drop them here', 'spacenerd-quote-calculator' ),
			/* translators: 1: file types, e.g. JPG, PNG, PDF. 2: size in MB. */
			'fileHint'     => __( '%1$s · up to %2$s MB each', 'spacenerd-quote-calculator' ),
			/* translators: %d: number of files. */
			'upTo'         => __( 'max. %d files', 'spacenerd-quote-calculator' ),
			'fileType'     => __( 'This file type is not allowed.', 'spacenerd-quote-calculator' ),
			/* translators: %s: size in MB. */
			'fileSize'     => __( 'Each file can be up to %s MB.', 'spacenerd-quote-calculator' ),
			'maxFile'      => __( 'You can add 1 file.', 'spacenerd-quote-calculator' ),
			/* translators: %d: number of files. */
			'maxFiles'     => __( 'You can add up to %d files.', 'spacenerd-quote-calculator' ),
			'removeFile'   => __( 'Remove', 'spacenerd-quote-calculator' ),
			'restored'     => __( 'We kept your previous answers.', 'spacenerd-quote-calculator' ),
			/* translators: %s: earliest available date. */
			'dateEarly'    => __( 'Please choose a date from %s.', 'spacenerd-quote-calculator' ),
			/* translators: %s: latest available date. */
			'dateLate'     => __( 'Please choose a date up to %s.', 'spacenerd-quote-calculator' ),
			'dateClosed'   => __( 'This day of the week is not available.', 'spacenerd-quote-calculator' ),
			'dateBlocked'  => __( 'This date is not available.', 'spacenerd-quote-calculator' ),
			'rangeBlocked' => __( 'Some of these dates are not available.', 'spacenerd-quote-calculator' ),
			/* translators: %s: length, e.g. 3 nights. */
			'rangeShort'   => __( 'The minimum is %s.', 'spacenerd-quote-calculator' ),
			/* translators: %s: length, e.g. 14 nights. */
			'rangeLong'    => __( 'The maximum is %s.', 'spacenerd-quote-calculator' ),
			/* translators: %s: minimum value with unit. */
			'belowMin'     => __( 'The minimum is %s.', 'spacenerd-quote-calculator' ),
			'timeClosed'   => __( 'This time is outside our opening hours.', 'spacenerd-quote-calculator' ),
			'closedDay'    => __( 'Closed on this day.', 'spacenerd-quote-calculator' ),
			/* translators: 1: opening time, 2: closing time. */
			'openHours'    => __( 'Open %1$s – %2$s', 'spacenerd-quote-calculator' ),
			'pickDateFirst' => __( 'Choose a date first.', 'spacenerd-quote-calculator' ),
			'noSlots'      => __( 'No times available on this day.', 'spacenerd-quote-calculator' ),
			/* translators: 1: option label, 2: minimum count. */
			'qtyMin'       => __( '%1$s: at least %2$d.', 'spacenerd-quote-calculator' ),
			/* translators: %d: minimum number. */
			'qtyMinTotal'  => __( 'At least %d in total.', 'spacenerd-quote-calculator' ),
			/* translators: %d: maximum number. */
			'qtyMaxTotal'  => __( 'At most %d in total.', 'spacenerd-quote-calculator' ),
			/* translators: %d: number chosen. */
			'qtyTotal'     => __( '%d in total', 'spacenerd-quote-calculator' ),
			/* translators: 1: number chosen, 2: maximum. */
			'qtyOfMax'     => __( '%1$d of %2$d in total', 'spacenerd-quote-calculator' ),
			/* translators: %s: item label, e.g. room. */
			'addItem'      => __( 'Add %s', 'spacenerd-quote-calculator' ),
			'removeItem'   => __( 'Remove', 'spacenerd-quote-calculator' ),
			'nameItem'     => __( 'Name (optional)', 'spacenerd-quote-calculator' ),
			/* translators: 1: number of items, 2: maximum. */
			'itemsOf'      => __( '%1$d of %2$d', 'spacenerd-quote-calculator' ),
			'weekend'      => __( 'weekend', 'spacenerd-quote-calculator' ),
			'rush'         => __( 'short notice', 'spacenerd-quote-calculator' ),
			/* translators: %s: amount. */
			'smallOrder'   => __( 'for orders under %s', 'spacenerd-quote-calculator' ),
		),
	);
	/**
	 * Data for the calculator script. The Pro modules add their endpoints and settings here.
	 *
	 * @param array $data Data.
	 */
	return apply_filters( 'snqc_front_data', $data );
}

/**
 * "%d night(s)" / "%d day(s)" in each plural category of the site language.
 *
 * @param string $kind night|day.
 * @return array CLDR category => text with %d.
 */
function snqc_plural_forms( $kind ) {
	$out = array();
	// One sample number per CLDR plural category.
	foreach ( array( 'zero' => 0, 'one' => 1, 'two' => 2, 'few' => 3, 'many' => 11, 'other' => 100 ) as $cat => $n ) {
		/* translators: %d: number of nights. */
		$nights = _n( '%d night', '%d nights', $n, 'spacenerd-quote-calculator' );
		/* translators: %d: number of days. */
		$days = _n( '%d day', '%d days', $n, 'spacenerd-quote-calculator' );
		/* translators: %d: minimum number of items. */
		$min_items = _n( 'Please add at least %d item.', 'Please add at least %d items.', $n, 'spacenerd-quote-calculator' );
		/* translators: %d: number of items. */
		$items       = _n( '%d item', '%d items', $n, 'spacenerd-quote-calculator' );
		$out[ $cat ] = array( 'day' => $days, 'night' => $nights, 'minItems' => $min_items, 'items' => $items )[ $kind ];
	}
	return $out;
}

/**
 * Inline CSS custom properties from design settings.
 *
 * @param array $d Design settings.
 * @return string
 */
function snqc_design_style( array $d ) {
	// Mirrors styleVars() in assets/js/front.js.
	$colors = array(
		'accent'      => '--crm-accent',
		'accentText'  => '--crm-accent-text',
		'background'  => '--crm-bg',
		'surface'     => '--crm-surface',
		'text'        => '--crm-text',
		'muted'       => '--crm-muted',
		'border'      => '--crm-border',
		'danger'      => '--crm-danger',
		'btnBg'       => '--crm-btn-bg',
		'btnText'     => '--crm-btn-text',
		'btnHover'    => '--crm-btn-hover',
		'fieldBg'     => '--crm-field-bg',
		'fieldText'   => '--crm-field-text',
		'fieldBorder' => '--crm-field-border',
		'selectedBg'  => '--crm-selected-bg',
		'summaryBg'   => '--crm-summary-bg',
		'summaryText' => '--crm-summary-text',
		'totalColor'  => '--crm-total',
	);
	$px     = array(
		'columnGap'   => '--crm-col-gap',
		'fontSize'    => '--crm-font-size',
		'btnRadius'   => '--crm-btn-radius',
		'btnHeight'   => '--crm-btn-height',
		'fieldRadius' => '--crm-field-radius',
		'fieldHeight' => '--crm-field-height',
	);
	$style  = '';
	foreach ( $colors as $k => $var ) {
		if ( ! empty( $d[ $k ] ) ) {
			$style .= $var . ':' . $d[ $k ] . ';';
		}
	}
	foreach ( $px as $k => $var ) {
		if ( isset( $d[ $k ] ) && '' !== $d[ $k ] ) {
			$style .= $var . ':' . (int) $d[ $k ] . 'px;';
		}
	}
	if ( ! empty( $d['headingWeight'] ) ) {
		$style .= '--crm-heading-weight:' . (int) $d['headingWeight'] . ';';
	}
	if ( ! empty( $d['fontFamily'] ) ) {
		$style .= '--crm-font:' . $d['fontFamily'] . ';';
	}
	// A calculator with its own background needs room around the content.
	if ( '' !== snqc_color( $d['background'] ) ) {
		$style .= '--crm-pad:28px;--crm-pad-radius:' . (int) $d['radius'] . 'px;';
	}
	$style .= '--crm-radius:' . (int) $d['radius'] . 'px;--crm-gap:' . (int) $d['gap'] . 'px;';
	return $style;
}

/**
 * Render a calculator.
 *
 * @param int    $id         Calculator ID.
 * @param string $wrapper    Extra wrapper attributes (already escaped).
 * @return string
 */
function snqc_render( $id, $wrapper = '' ) {
	$id   = $id ? snqc_translated_id( absint( $id ) ) : 0;
	$post = $id ? get_post( $id ) : null;
	if ( ! $post || 'snqc_calc' !== $post->post_type || 'publish' !== $post->post_status ) {
		return current_user_can( 'edit_posts' ) ? '<p><em>' . esc_html__( 'Quote Calculator: calculator not found or not published.', 'spacenerd-quote-calculator' ) . '</em></p>' : '';
	}
	// Remembered for the "Edit calculator" shortcut in the toolbar.
	if ( current_user_can( 'edit_post', $id ) ) {
		$GLOBALS['snqc_on_page'][ $id ] = get_the_title( $id );
	}
	$config = snqc_get_config( $id );
	if ( ! $config['fields'] ) {
		return '';
	}

	snqc_register_front_assets();
	wp_enqueue_script( 'snqc-front' );

	$data = array(
		'id'     => $id,
		'rev'    => snqc_config_rev( $id ),
		'title'  => get_the_title( $id ),
		'config' => snqc_public_config( $config ),
	);

	$html  = '<div ' . ( $wrapper ? $wrapper : 'class="snqc-wrap"' ) . '>';
	$html .= '<div class="snqc" data-snqc style="' . esc_attr( snqc_design_style( $config['design'] ) ) . '">';
	$html .= '<script type="application/json" class="snqc-data">' . wp_json_encode( $data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE ) . '</script>';
	$html .= '<noscript>' . esc_html__( 'Please enable JavaScript to use this calculator.', 'spacenerd-quote-calculator' ) . '</noscript>';
	$html .= '</div></div>';
	return $html;
}

/**
 * Shortcode: [snqc id="1"].
 *
 * @param array $atts Attributes.
 * @return string
 */
function snqc_shortcode( $atts ) {
	$atts = shortcode_atts( array( 'id' => 0 ), $atts );
	return snqc_render( $atts['id'] );
}
add_shortcode( 'snqc', 'snqc_shortcode' );

/**
 * Register the block from block.json.
 */
function snqc_register_block() {
	register_block_type( SNQC_DIR . 'blocks/calculator' );
}
add_action( 'init', 'snqc_register_block', 20 );

/**
 * Make front script/style available inside the block editor for live preview.
 */
function snqc_block_editor_data() {
	snqc_register_front_assets();
	wp_localize_script(
		'snqc-calculator-editor-script',
		'snqcBlock',
		array(
			'newUrl'  => admin_url( 'post-new.php?post_type=snqc_calc' ),
			'editUrl' => admin_url( 'post.php?action=edit&post=' ),
		)
	);
}
add_action( 'enqueue_block_editor_assets', 'snqc_block_editor_data' );
