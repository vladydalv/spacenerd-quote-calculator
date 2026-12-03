<?php
/**
 * Currency presets and unit lists.
 *
 * @package Spacenerd_Quote_Calculator
 */

defined( 'ABSPATH' ) || exit;

/**
 * Currency presets: code => [ name, symbol, position, thousands, decimal, decimals ].
 *
 * The format is a sensible starting point and stays editable per calculator.
 *
 * @return array
 */
function snqc_currencies() {
	$nb   = "\u{00a0}";
	$list = array(
		'EUR' => array( __( 'Euro', 'spacenerd-quote-calculator' ), '€', 'before_space', '.', ',', 2 ),
		'USD' => array( __( 'US dollar', 'spacenerd-quote-calculator' ), '$', 'before', ',', '.', 2 ),
		'GBP' => array( __( 'British pound', 'spacenerd-quote-calculator' ), '£', 'before', ',', '.', 2 ),
		'CHF' => array( __( 'Swiss franc', 'spacenerd-quote-calculator' ), 'CHF', 'before_space', '’', '.', 2 ),
		'UAH' => array( __( 'Ukrainian hryvnia', 'spacenerd-quote-calculator' ), '₴', 'after_space', $nb, ',', 2 ),
		'PLN' => array( __( 'Polish złoty', 'spacenerd-quote-calculator' ), 'zł', 'after_space', $nb, ',', 2 ),
		'CZK' => array( __( 'Czech koruna', 'spacenerd-quote-calculator' ), 'Kč', 'after_space', $nb, ',', 2 ),
		'HUF' => array( __( 'Hungarian forint', 'spacenerd-quote-calculator' ), 'Ft', 'after_space', $nb, ',', 0 ),
		'RON' => array( __( 'Romanian leu', 'spacenerd-quote-calculator' ), 'lei', 'after_space', '.', ',', 2 ),
		'SEK' => array( __( 'Swedish krona', 'spacenerd-quote-calculator' ), 'kr', 'after_space', $nb, ',', 2 ),
		'NOK' => array( __( 'Norwegian krone', 'spacenerd-quote-calculator' ), 'kr', 'before_space', $nb, ',', 2 ),
		'DKK' => array( __( 'Danish krone', 'spacenerd-quote-calculator' ), 'kr.', 'after_space', '.', ',', 2 ),
		'ISK' => array( __( 'Icelandic króna', 'spacenerd-quote-calculator' ), 'kr', 'after_space', '.', ',', 0 ),
		'MDL' => array( __( 'Moldovan leu', 'spacenerd-quote-calculator' ), 'L', 'after_space', $nb, ',', 2 ),
		'GEL' => array( __( 'Georgian lari', 'spacenerd-quote-calculator' ), '₾', 'after_space', $nb, ',', 2 ),
		'TRY' => array( __( 'Turkish lira', 'spacenerd-quote-calculator' ), '₺', 'before', '.', ',', 2 ),
		'CAD' => array( __( 'Canadian dollar', 'spacenerd-quote-calculator' ), '$', 'before', ',', '.', 2 ),
		'AUD' => array( __( 'Australian dollar', 'spacenerd-quote-calculator' ), '$', 'before', ',', '.', 2 ),
		'NZD' => array( __( 'New Zealand dollar', 'spacenerd-quote-calculator' ), '$', 'before', ',', '.', 2 ),
		'MXN' => array( __( 'Mexican peso', 'spacenerd-quote-calculator' ), '$', 'before', ',', '.', 2 ),
		'BRL' => array( __( 'Brazilian real', 'spacenerd-quote-calculator' ), 'R$', 'before_space', '.', ',', 2 ),
		'ARS' => array( __( 'Argentine peso', 'spacenerd-quote-calculator' ), '$', 'before_space', '.', ',', 2 ),
		'CLP' => array( __( 'Chilean peso', 'spacenerd-quote-calculator' ), '$', 'before', '.', ',', 0 ),
		'COP' => array( __( 'Colombian peso', 'spacenerd-quote-calculator' ), '$', 'before_space', '.', ',', 0 ),
		'JPY' => array( __( 'Japanese yen', 'spacenerd-quote-calculator' ), '¥', 'before', ',', '.', 0 ),
		'CNY' => array( __( 'Chinese yuan', 'spacenerd-quote-calculator' ), '¥', 'before', ',', '.', 2 ),
		'KRW' => array( __( 'South Korean won', 'spacenerd-quote-calculator' ), '₩', 'before', ',', '.', 0 ),
		'INR' => array( __( 'Indian rupee', 'spacenerd-quote-calculator' ), '₹', 'before', ',', '.', 2 ),
		'SGD' => array( __( 'Singapore dollar', 'spacenerd-quote-calculator' ), 'S$', 'before', ',', '.', 2 ),
		'HKD' => array( __( 'Hong Kong dollar', 'spacenerd-quote-calculator' ), 'HK$', 'before', ',', '.', 2 ),
		'THB' => array( __( 'Thai baht', 'spacenerd-quote-calculator' ), '฿', 'before', ',', '.', 2 ),
		'ILS' => array( __( 'Israeli shekel', 'spacenerd-quote-calculator' ), '₪', 'after_space', ',', '.', 2 ),
		'AED' => array( __( 'UAE dirham', 'spacenerd-quote-calculator' ), 'AED', 'before_space', ',', '.', 2 ),
		'SAR' => array( __( 'Saudi riyal', 'spacenerd-quote-calculator' ), 'SAR', 'before_space', ',', '.', 2 ),
		'ZAR' => array( __( 'South African rand', 'spacenerd-quote-calculator' ), 'R', 'before_space', $nb, ',', 2 ),
	);

	$out = array();
	foreach ( $list as $code => $c ) {
		$out[] = array(
			'code'             => $code,
			'name'             => $c[0],
			'currency'         => $c[1],
			'currencyPosition' => $c[2],
			'thousandSep'      => $c[3],
			'decimalSep'       => $c[4],
			'decimals'         => $c[5],
		);
	}
	return apply_filters( 'snqc_currencies', $out );
}

/**
 * Units offered in the builder, per system.
 *
 * @return array
 */
function snqc_units() {
	$common = array(
		array( 'h', __( 'hours', 'spacenerd-quote-calculator' ) ),
		array( 'min', __( 'minutes', 'spacenerd-quote-calculator' ) ),
		array( __( 'pcs', 'spacenerd-quote-calculator' ), __( 'pieces', 'spacenerd-quote-calculator' ) ),
		array( '%', __( 'percent', 'spacenerd-quote-calculator' ) ),
	);
	$units  = array(
		'metric'   => array_merge(
			array(
				array( 'm²', __( 'square meters', 'spacenerd-quote-calculator' ) ),
				array( 'm', __( 'meters', 'spacenerd-quote-calculator' ) ),
				array( 'm³', __( 'cubic meters', 'spacenerd-quote-calculator' ) ),
				array( 'cm', __( 'centimeters', 'spacenerd-quote-calculator' ) ),
				array( 'mm', __( 'millimeters', 'spacenerd-quote-calculator' ) ),
				array( 'km', __( 'kilometers', 'spacenerd-quote-calculator' ) ),
				array( 'ha', __( 'hectares', 'spacenerd-quote-calculator' ) ),
				array( 'kg', __( 'kilograms', 'spacenerd-quote-calculator' ) ),
				array( 'g', __( 'grams', 'spacenerd-quote-calculator' ) ),
				array( 't', __( 'metric tons', 'spacenerd-quote-calculator' ) ),
				array( 'l', __( 'liters', 'spacenerd-quote-calculator' ) ),
				array( 'ml', __( 'milliliters', 'spacenerd-quote-calculator' ) ),
			),
			$common
		),
		'imperial' => array_merge(
			array(
				array( 'ft²', __( 'square feet', 'spacenerd-quote-calculator' ) ),
				array( 'ft', __( 'feet', 'spacenerd-quote-calculator' ) ),
				array( 'ft³', __( 'cubic feet', 'spacenerd-quote-calculator' ) ),
				array( 'in', __( 'inches', 'spacenerd-quote-calculator' ) ),
				array( 'yd', __( 'yards', 'spacenerd-quote-calculator' ) ),
				array( 'yd²', __( 'square yards', 'spacenerd-quote-calculator' ) ),
				array( 'mi', __( 'miles', 'spacenerd-quote-calculator' ) ),
				array( 'ac', __( 'acres', 'spacenerd-quote-calculator' ) ),
				array( 'lb', __( 'pounds', 'spacenerd-quote-calculator' ) ),
				array( 'oz', __( 'ounces', 'spacenerd-quote-calculator' ) ),
				array( 'gal', __( 'gallons', 'spacenerd-quote-calculator' ) ),
				array( 'fl oz', __( 'fluid ounces', 'spacenerd-quote-calculator' ) ),
			),
			$common
		),
	);
	$out    = array();
	foreach ( $units as $sys => $list ) {
		foreach ( $list as $u ) {
			$out[ $sys ][] = array(
				'value' => $u[0],
				'label' => $u[0] . ' — ' . $u[1],
			);
		}
	}
	return apply_filters( 'snqc_units', $out );
}
