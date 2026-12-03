/**
 * Shared admin controls: currency / number format / unit system, unit picker.
 * Used by the builder and the global settings page. No JSX, no build step.
 *
 * @package Spacenerd_Quote_Calculator
 */
( function ( wp, P ) {
	'use strict';

	var h = wp.element.createElement;
	var useState = wp.element.useState;
	var C = wp.components;
	var __ = wp.i18n.__;
	var E = window.SnqcEngine;
	var C40 = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };
	var NB = ' ';

	function props( extra ) { return Object.assign( {}, C40, extra ); }

	function currencyOptions() {
		return P.currencies.map( function ( c ) {
			return { value: c.code, label: c.code + ' — ' + c.name + ' (' + c.currency + ')' };
		} );
	}

	/**
	 * Currency, number format and unit system controls.
	 *
	 * @param {Object} p { value, onChange( patch ) }
	 */
	function FormatFields( p ) {
		var v = p.value;
		var sym = v.currency || '';
		function preset( code ) {
			var c = P.currencies.filter( function ( x ) { return x.code === code; } )[ 0 ];
			if ( ! c ) { p.onChange( { currencyCode: '' } ); return; }
			p.onChange( {
				currencyCode: c.code,
				currency: c.currency,
				currencyPosition: c.currencyPosition,
				thousandSep: c.thousandSep,
				decimalSep: c.decimalSep,
				decimals: c.decimals
			} );
		}
		return h( 'div', { className: 'cb-stack' },
			h( C.ComboboxControl, props( {
				label: __( 'Currency', 'spacenerd-quote-calculator' ),
				help: __( 'Picking a currency fills in its usual format. You can adjust it below.', 'spacenerd-quote-calculator' ),
				value: v.currencyCode || null,
				options: currencyOptions(),
				allowReset: false,
				onChange: preset
			} ) ),
			h( 'div', { className: 'cb-grid2' },
				h( C.TextControl, props( { label: __( 'Symbol', 'spacenerd-quote-calculator' ), value: sym, onChange: function ( x ) { p.onChange( { currency: x } ); } } ) ),
				h( C.SelectControl, props( { label: __( 'Symbol position', 'spacenerd-quote-calculator' ), value: v.currencyPosition, options: [
					{ value: 'before', label: sym + '99' },
					{ value: 'before_space', label: sym + ' 99' },
					{ value: 'after', label: '99' + sym },
					{ value: 'after_space', label: '99 ' + sym }
				], onChange: function ( x ) { p.onChange( { currencyPosition: x } ); } } ) ),
				h( C.SelectControl, props( { label: __( 'Thousands separator', 'spacenerd-quote-calculator' ), value: v.thousandSep, options: [
					{ value: ',', label: '1,000' },
					{ value: '.', label: '1.000' },
					{ value: NB, label: '1 000' },
					{ value: ' ', label: __( '1 000 (regular space)', 'spacenerd-quote-calculator' ) },
					{ value: '’', label: '1’000' },
					{ value: '', label: '1000' }
				], onChange: function ( x ) { p.onChange( { thousandSep: x } ); } } ) ),
				h( C.SelectControl, props( { label: __( 'Decimal separator', 'spacenerd-quote-calculator' ), value: v.decimalSep, options: [
					{ value: '.', label: '0.50' },
					{ value: ',', label: '0,50' }
				], onChange: function ( x ) { p.onChange( { decimalSep: x } ); } } ) )
			),
			h( C.RangeControl, props( { label: __( 'Decimals', 'spacenerd-quote-calculator' ), min: 0, max: 4, value: v.decimals, onChange: function ( x ) { p.onChange( { decimals: x || 0 } ); } } ) ),
			h( 'p', { className: 'cb-sample' }, __( 'Example:', 'spacenerd-quote-calculator' ), ' ', h( 'strong', null, E.formatMoney( 12345.5, v ) ) ),
			h( C.SelectControl, props( {
				label: __( 'Measurement system', 'spacenerd-quote-calculator' ),
				help: __( 'Sets which units are offered for fields and templates.', 'spacenerd-quote-calculator' ),
				value: v.unitSystem,
				options: [
					{ value: 'metric', label: __( 'Metric (m, m², kg, l)', 'spacenerd-quote-calculator' ) },
					{ value: 'imperial', label: __( 'Imperial (ft, ft², lb, gal)', 'spacenerd-quote-calculator' ) }
				],
				onChange: function ( x ) { p.onChange( { unitSystem: x } ); }
			} ) )
		);
	}

	/**
	 * Unit picker for the current measurement system with a custom fallback.
	 *
	 * @param {Object} p { label, value, system, onChange( unit ) }
	 */
	function UnitControl( p ) {
		var list = ( P.units && P.units[ p.system ] ) || [];
		var known = ! p.value || p.value === '¤' || list.some( function ( u ) { return u.value === p.value; } );
		var s = useState( ! known ), custom = s[ 0 ], setCustom = s[ 1 ];
		var options = [ { value: '', label: __( 'No unit', 'spacenerd-quote-calculator' ) }, { value: '¤', label: __( 'Amount of money (shown with currency)', 'spacenerd-quote-calculator' ) } ]
			.concat( list )
			.concat( [ { value: '__custom', label: __( 'Custom…', 'spacenerd-quote-calculator' ) } ] );
		return h( 'div', { className: 'cb-stack cb-unit' },
			h( C.SelectControl, props( {
				label: p.label || __( 'Unit', 'spacenerd-quote-calculator' ),
				value: custom ? '__custom' : ( p.value || '' ),
				options: options,
				onChange: function ( x ) {
					if ( x === '__custom' ) { setCustom( true ); return; }
					setCustom( false );
					p.onChange( x );
				}
			} ) ),
			custom ? h( C.TextControl, props( {
				label: __( 'Custom unit', 'spacenerd-quote-calculator' ),
				hideLabelFromVision: true,
				placeholder: __( 'e.g. rooms, pages, guests', 'spacenerd-quote-calculator' ),
				value: p.value || '',
				onChange: p.onChange
			} ) ) : null
		);
	}

	window.SnqcAdmin = {
		FormatFields: FormatFields,
		UnitControl: UnitControl,
		presets: P
	};
} )( window.wp, window.snqcPresets || { currencies: [], units: {}, global: {} } );
