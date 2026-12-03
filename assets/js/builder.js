/**
 * Quote Calculator builder — wp.element + wp.components, no JSX, no build step.
 *
 * @package Spacenerd_Quote_Calculator
 */
( function ( wp, B ) {
	'use strict';

	var h = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var useState = wp.element.useState;
	var useEffect = wp.element.useEffect;
	var useRef = wp.element.useRef;
	var useMemo = wp.element.useMemo;
	var C = wp.components;
	var __ = wp.i18n.__;
	var _n = wp.i18n._n;
	var sprintf = wp.i18n.sprintf;
	var MediaUpload = wp.mediaUtils && wp.mediaUtils.MediaUpload;
	var E = window.SnqcEngine;
	var A = window.SnqcAdmin;
	var Presets = A.presets;
	var GLOBAL = Presets.global;

	/** Settings actually in effect (global when the calculator uses them). */
	function effective( settings ) {
		return settings.useGlobal ? Object.assign( {}, GLOBAL, { useGlobal: true } ) : settings;
	}

	E.setMessages( {
		number: __( 'Invalid number', 'spacenerd-quote-calculator' ),
		/* translators: %s: a character. */
		character: __( 'Unexpected character "%s"', 'spacenerd-quote-calculator' ),
		/* translators: %s: a symbol, e.g. ). */
		expected: __( 'Expected "%s"', 'spacenerd-quote-calculator' ),
		end: __( 'Unexpected end of formula', 'spacenerd-quote-calculator' ),
		/* translators: %s: function name. */
		func: __( 'Unknown function "%s"', 'spacenerd-quote-calculator' ),
		/* translators: %s: a symbol or word. */
		unexpected: __( 'Unexpected "%s"', 'spacenerd-quote-calculator' ),
		/* translators: %s: list of names. */
		variable: __( 'Unknown variable: %s', 'spacenerd-quote-calculator' )
	} );

	var ROOT = document.getElementById( 'snqc-builder-root' );
	var INPUT = document.getElementById( 'snqc-config-input' );
	if ( ! ROOT || ! INPUT ) { return; }

	/* ---------- constants ---------- */

	/* Fields of a type this builder does not edit are kept aside and saved back unchanged. */
	function keepAside( f ) { return ! TYPE[ f.type ]; }
	

	/* Field type icons: drawn with wp.primitives (24×24, stroke-based). */
	var Pr = wp.primitives;
	function svg() {
		return h.apply( null, [ Pr.SVG, { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', width: 24, height: 24, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', className: 'cb-ticon' } ].concat( [].slice.call( arguments ) ) );
	}
	function P( d, extra ) { return h( Pr.Path, Object.assign( { d: d }, extra ) ); }
	function R( x, y, w, hh, rx, extra ) { return h( Pr.Rect, Object.assign( { x: x, y: y, width: w, height: hh, rx: rx }, extra ) ); }
	function O( cx, cy, r, extra ) { return h( Pr.Circle, Object.assign( { cx: cx, cy: cy, r: r }, extra ) ); }
	var FILL = { fill: 'currentColor', stroke: 'none' };
	var ICONS = {
		slider: svg( P( 'M3 12h18' ), O( 9, 12, 3.2, { fill: '#fff' } ) ),
		number: svg( R( 2.5, 6.5, 19, 11, 2.5 ), P( 'M9 6.5v11M15 6.5v11M4.8 12h2M17.2 12h2M18.2 11v2' ) ),
		radio: svg( O( 12, 12, 8.5 ), O( 12, 12, 4, FILL ) ),
		checkbox: svg( R( 3.5, 3.5, 17, 17, 3.5 ), P( 'M8 12.2l2.8 2.8L16.2 9' ) ),
		select: svg( R( 2.5, 6.5, 19, 11, 2.5 ), P( 'M6 12h6M15 11l2 2 2-2' ) ),
		imagechoice: svg( R( 3, 4.5, 18, 15, 2.5 ), O( 8.5, 9.5, 1.6 ), P( 'M3.5 17l5-5 4 4 2.5-2.5 5.5 5' ) ),
		toggle: svg( R( 2, 6.5, 20, 11, 5.5 ), O( 16.5, 12, 3.2, FILL ) ),
		daterange: svg( R( 3, 5, 18, 15.5, 2.5 ), P( 'M3 10h18M8 3v4M16 3v4M7.5 15h9' ), O( 7.5, 15, 1.4, FILL ), O( 16.5, 15, 1.4, FILL ) ),
		date: svg( R( 3, 5, 18, 15.5, 2.5 ), P( 'M3 10h18M8 3v4M16 3v4' ), R( 7, 13, 4, 4, 1, FILL ) ),
		formula: svg( P( 'M12.5 4.5c-1.6-.4-2.9.4-3.2 2.2L7.6 17.3c-.3 1.8-1.6 2.6-3.1 2.2M6 10h6M14 11.5l6 6.5M20 11.5l-6 6.5' ) ),
		constant: svg( P( 'M12.6 3H5a2 2 0 0 0-2 2v7.6l8.7 8.7a1.5 1.5 0 0 0 2.1 0l6.5-6.5a1.5 1.5 0 0 0 0-2.1z' ), O( 7.8, 7.8, 1.4, FILL ) ),
		text: svg( R( 2.5, 6.5, 19, 11, 2.5 ), P( 'M7.5 9.5v5M6.3 9.5h2.4M6.3 14.5h2.4' ) ),
		textarea: svg( R( 3, 4, 18, 16, 2.5 ), P( 'M7 9h10M7 12h10M7 15h6' ) ),
		file: svg( P( 'M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15' ) ),
		heading: svg( P( 'M6 5v14M18 5v14M6 12h12' ) ),
		quantity: svg( R( 2.5, 4, 19, 7, 2 ), R( 2.5, 13, 19, 7, 2 ), P( 'M15.5 7.5h3M17 6v3M15.5 16.5h3' ) ),
		time: svg( O( 12, 12, 8.5 ), P( 'M12 7.5V12l3 2' ) ),
		address: svg( P( 'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z' ), O( 12, 10, 2.3 ) ),
		group: svg( R( 3, 3.5, 18, 7, 2 ), R( 3, 13.5, 18, 7, 2, { strokeDasharray: '2.5 2' } ), P( 'M12 15v4M10 17h4' ) )
	};

	var TYPES = [
		{ type: 'slider', label: __( 'Slider', 'spacenerd-quote-calculator' ) },
		{ type: 'number', label: __( 'Number', 'spacenerd-quote-calculator' ) },
		{ type: 'radio', label: __( 'Single choice', 'spacenerd-quote-calculator' ) },
		{ type: 'checkbox', label: __( 'Multiple choice', 'spacenerd-quote-calculator' ) },
		{ type: 'select', label: __( 'Dropdown', 'spacenerd-quote-calculator' ) },
		{ type: 'imagechoice', label: __( 'Image choice', 'spacenerd-quote-calculator' ) },
		{ type: 'toggle', label: __( 'On/off switch', 'spacenerd-quote-calculator' ) },
		
		{ type: 'formula', label: __( 'Calculated value', 'spacenerd-quote-calculator' ) },
		{ type: 'constant', label: __( 'Fixed amount', 'spacenerd-quote-calculator' ) },
		{ type: 'date', label: __( 'Date', 'spacenerd-quote-calculator' ) },
		{ type: 'text', label: __( 'Text', 'spacenerd-quote-calculator' ) },
		{ type: 'textarea', label: __( 'Long text', 'spacenerd-quote-calculator' ) },
		
		{ type: 'heading', label: __( 'Heading & text', 'spacenerd-quote-calculator' ) },
		{ type: 'quantity', label: __( 'Options with quantity', 'spacenerd-quote-calculator' ) },
		{ type: 'time', label: __( 'Time of day', 'spacenerd-quote-calculator' ) },
		{ type: 'address', label: __( 'Address', 'spacenerd-quote-calculator' ) },
		
	];
	/* Field types that cannot sit inside a repeatable group. */
	var NOT_IN_GROUP = [ 'group', 'file' ];
	TYPES.forEach( function ( t ) { t.icon = ICONS[ t.type ]; } );
	var TYPE = {};
	TYPES.forEach( function ( t ) { TYPE[ t.type ] = t; } );

	var NUMERIC = [ 'number', 'slider', 'daterange' ];
	var CHOICE = [ 'radio', 'checkbox', 'select', 'imagechoice' ];

	var C40 = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };

	/* ---------- helpers ---------- */

	function uid( p ) { return p + '_' + Math.random().toString( 36 ).slice( 2, 8 ); }
	function clone( o ) { return JSON.parse( JSON.stringify( o ) ); }
	function props( extra ) { return Object.assign( {}, C40, extra ); }
	function num( v ) { return v === '' || v === null || v === undefined ? '' : v; }
	function toNum( v ) { return v === '' ? '' : ( isFinite( parseFloat( v ) ) ? parseFloat( v ) : '' ); }

	function slug( label, taken ) {
		var s = String( label || '' ).toLowerCase().normalize( 'NFKD' ).replace( /[̀-ͯ]/g, '' )
			.replace( /[^a-z0-9]+/g, '_' ).replace( /^_+|_+$/g, '' ).slice( 0, 30 );
		if ( ! s || ! /^[a-z_]/.test( s ) ) { s = 'field' + ( s ? '_' + s : '' ); }
		if ( E.RESERVED.indexOf( s ) > -1 ) { s += '_1'; }
		var base = s, n = 2;
		while ( taken.indexOf( s ) > -1 ) { s = base + '_' + n++; }
		return s;
	}

	function newField( type, step, config ) {
		var f = clone( B.fieldDefaults );
		var keys = config.fields.map( function ( x ) { return x.key; } );
		f.id = uid( 'f' );
		f.type = type;
		f.step = step;
		f.label = TYPE[ type ].label;
		f.key = slug( f.label, keys );
		switch ( type ) {
			case 'slider': f.min = 0; f.max = 100; f.default = 50; f.priceMode = 'unit'; f.price = 1; break;
			case 'number': f.min = 1; f.max = 100; f.default = 1; f.priceMode = 'unit'; f.price = 10; break;
			
			case 'toggle': f.price = 10; f.role = 'add'; break;
			case 'constant': f.price = 50; f.label = __( 'Service fee', 'spacenerd-quote-calculator' ); f.key = slug( f.label, keys ); break;
			case 'imagechoice': f.columns = 3; // falls through
			case 'radio': case 'checkbox': case 'select':
				f.options = [
					{ id: uid( 'o' ), label: __( 'Option 1', 'spacenerd-quote-calculator' ), description: '', price: 0, imageId: 0, imageUrl: '' },
					{ id: uid( 'o' ), label: __( 'Option 2', 'spacenerd-quote-calculator' ), description: '', price: 10, imageId: 0, imageUrl: '' }
				];
				break;
			case 'heading': f.label = __( 'Section title', 'spacenerd-quote-calculator' ); f.addToTotal = false; break;
			case 'text': case 'textarea': case 'date': f.addToTotal = false; break;
			
			case 'address': f.addToTotal = false; break;
			case 'time':
				f.addToTotal = false;
				// Mon–Fri 9–17 to start from; the owner adjusts.
				f.hours = [ null, [ '09:00', '17:00' ], [ '09:00', '17:00' ], [ '09:00', '17:00' ], [ '09:00', '17:00' ], [ '09:00', '17:00' ], null ];
				break;
			case 'quantity':
				f.options = [
					{ id: uid( 'o' ), label: __( 'Option 1', 'spacenerd-quote-calculator' ), description: '', price: 10, imageId: 0, imageUrl: '', priceKind: 'fixed', min: '', max: '' },
					{ id: uid( 'o' ), label: __( 'Option 2', 'spacenerd-quote-calculator' ), description: '', price: 20, imageId: 0, imageUrl: '', priceKind: 'fixed', min: '', max: '' }
				];
				break;
			
		}
		return f;
	}
	/** Formula names a field provides besides its own key: counts, totals, per-item sums, date factors. */
	function derivedVars( f ) {
		var out = [];
		if ( f.type === 'quantity' ) {
			out.push( [ f.key + '_total', __( 'Price of the chosen quantities', 'spacenerd-quote-calculator' ) ] );
			( f.options || [] ).forEach( function ( o ) { out.push( [ f.key + '_' + o.id, ( o.label || o.id ) + ' — ' + __( 'quantity', 'spacenerd-quote-calculator' ) ] ); } );
		}
		
		if ( f.type === 'date' || f.type === 'daterange' ) {
			out.push( [ f.key + '_factor', ( f.label || f.key ) + ' — ' + __( 'price factor of the chosen date(s)', 'spacenerd-quote-calculator' ) ] );
		}
		return out;
	}

	function fieldLabels( config ) {
		var out = { subtotal: __( 'Sum of all priced fields', 'spacenerd-quote-calculator' ) };
		var add = function ( f ) { out[ f.key ] = f.label || f.key; derivedVars( f ).forEach( function ( d ) { out[ d[ 0 ] ] = d[ 1 ]; } ); };
		config.fields.forEach( add );
		if ( config.outer ) { config.outer.fields.forEach( add ); }
		return out;
	}

	/* Names usable in a formula of this scope: own fields, their derived names, and (inside a group) the calculator's fields. */
	function fieldVars( config, exceptId ) {
		var out = [];
		var add = function ( f ) {
			if ( f.id === exceptId ) { return; }
			if ( E.hasVar( f ) ) { out.push( f.key ); }
			derivedVars( f ).forEach( function ( d ) { out.push( d[ 0 ] ); } );
		};
		config.fields.forEach( add );
		if ( config.outer ) { config.outer.fields.forEach( function ( f ) { if ( f !== config.parent ) { add( f ); } } ); }
		return out;
	}
	/* The editing scope of a group's children: its fields, with the calculator around it. */
	function scopeFor( config, group ) {
		return Object.assign( {}, config, { fields: group.fields || [], parent: group, outer: config } );
	}

	/* ---------- small building blocks ---------- */

	function Row( p ) { return h( 'div', { className: 'cb-row' + ( p.className ? ' ' + p.className : '' ) }, p.children ); }

	function NumberInput( p ) {
		return h( C.TextControl, props( {
			label: p.label, help: p.help, type: 'number', step: p.step || 'any', min: p.min,
			value: num( p.value ),
			onChange: function ( v ) { p.onChange( p.allowBlank ? toNum( v ) : ( toNum( v ) === '' ? 0 : toNum( v ) ) ); }
		} ) );
	}

	function Confirm( p ) {
		var s = useState( false ), armed = s[ 0 ], setArmed = s[ 1 ];
		useEffect( function () {
			if ( ! armed ) { return; }
			var t = setTimeout( function () { setArmed( false ); }, 3000 );
			return function () { clearTimeout( t ); };
		}, [ armed ] );
		return h( C.Button, {
			variant: p.variant || 'tertiary', isDestructive: p.destructive !== false, size: p.size || 'small', icon: armed ? null : p.icon,
			label: p.label, showTooltip: ! armed && !! p.icon,
			onClick: function ( e ) { e.stopPropagation(); if ( armed ) { setArmed( false ); p.onConfirm(); } else { setArmed( true ); } }
		}, armed ? __( 'Click to confirm', 'spacenerd-quote-calculator' ) : p.text );
	}

	function ImagePicker( p ) {
		if ( ! MediaUpload ) { return null; }
		return h( MediaUpload, {
			allowedTypes: [ 'image' ], value: p.id || undefined,
			onSelect: function ( m ) {
				var url = ( m.sizes && m.sizes.medium && m.sizes.medium.url ) || m.url;
				p.onChange( m.id, url );
			},
			render: function ( r ) {
				return h( 'div', { className: 'cb-image' + ( p.url ? ' has-image' : '' ) },
					p.url
						? h( 'button', { type: 'button', className: 'cb-image__thumb', onClick: r.open, 'aria-label': __( 'Replace image', 'spacenerd-quote-calculator' ) }, h( 'img', { src: p.url, alt: '' } ) )
						: h( C.Button, { variant: 'secondary', size: 'small', icon: 'format-image', onClick: r.open }, p.small ? null : __( 'Select image', 'spacenerd-quote-calculator' ) ),
					p.url ? h( C.Button, { size: 'small', isDestructive: true, variant: 'tertiary', onClick: function () { p.onChange( 0, '' ); } }, __( 'Remove', 'spacenerd-quote-calculator' ) ) : null
				);
			}
		} );
	}

	function ColorField( p ) {
		return h( C.Dropdown, {
			className: 'cb-colorrow',
			contentClassName: 'cb-colorpop',
			popoverProps: { placement: 'left-start', offset: 36, shift: true },
			renderToggle: function ( t ) {
				return h( C.Button, { className: 'cb-colorbtn', onClick: t.onToggle, 'aria-expanded': t.isOpen },
					h( C.ColorIndicator, { colorValue: p.value || undefined, className: p.value ? '' : 'is-empty' } ),
					h( 'span', null, p.label )
				);
			},
			renderContent: function () {
				return h( 'div', { className: 'cb-colorpop__inner' },
					h( C.ColorPalette, {
						colors: B.palette && B.palette.length ? B.palette : undefined,
						value: p.value || undefined,
						enableAlpha: true,
						clearable: true,
						onChange: function ( v ) { p.onChange( v || '' ); }
					} )
				);
			}
		} );
	}

	/* ---------- formula editor ---------- */

	function FormulaEditor( p ) {
		var ref = useRef();
		var error = p.value && p.value.trim() ? E.validate( p.value, p.vars ) : '';
		function insert( token ) {
			var ta = ref.current && ref.current.querySelector( 'textarea' );
			var v = p.value || '';
			var at = ta ? ta.selectionStart : v.length;
			var end = ta ? ta.selectionEnd : v.length;
			var next = v.slice( 0, at ) + token + v.slice( end );
			p.onChange( next );
			setTimeout( function () { if ( ta ) { ta.focus(); ta.selectionStart = ta.selectionEnd = at + token.length; } }, 0 );
		}
		return h( 'div', { className: 'cb-formula', ref: ref },
			h( C.TextareaControl, {
				__nextHasNoMarginBottom: true, label: p.label, help: p.help, rows: 3, value: p.value || '',
				className: 'cb-formula__input' + ( error ? ' has-error' : '' ),
				placeholder: p.placeholder,
				onChange: p.onChange
			} ),
			error ? h( 'p', { className: 'cb-formula__error' }, error ) : ( p.value && p.value.trim() ? h( 'p', { className: 'cb-formula__ok' }, __( 'Formula is valid', 'spacenerd-quote-calculator' ) ) : null ),
			h( 'div', { className: 'cb-chips', 'aria-label': __( 'Insert variable', 'spacenerd-quote-calculator' ) },
				p.vars.map( function ( v ) {
					return h( 'button', { type: 'button', key: v, className: 'cb-chip', title: ( p.labels && p.labels[ v ] ) || v, onClick: function () { insert( v ); } }, v );
				} )
			),
			h( 'details', { className: 'cb-help' },
				h( 'summary', null, __( 'Formula reference', 'spacenerd-quote-calculator' ) ),
				h( 'ul', null,
					h( 'li', null, h( 'code', null, '+ - * / % ^ ( )' ), ' ', __( 'arithmetic', 'spacenerd-quote-calculator' ) ),
					h( 'li', null, h( 'code', null, '> >= < <= == != && || !' ), ' ', __( 'comparisons and logic (true = 1, false = 0)', 'spacenerd-quote-calculator' ) ),
					h( 'li', null, h( 'code', null, 'area > 50 ? 100 : 0' ), ' ', __( 'condition ? then : else', 'spacenerd-quote-calculator' ) ),
					h( 'li', null, h( 'code', null, 'min() max() round(x, 2) ceil() floor() abs() sqrt() if(c, a, b)' ) ),
					h( 'li', null, __( 'Number and slider fields give their value, choices give the price of the selected option(s), switches give 1 or 0, date ranges give the number of days or nights.', 'spacenerd-quote-calculator' ) )
				)
			)
		);
	}

	/* ---------- options / tiers ---------- */

	/* ---------- roles ---------- */

	function roleOptions() {
		return [
			{ value: 'add', label: __( 'Add the price to the total', 'spacenerd-quote-calculator' ) },
			{ value: 'multiply', label: __( 'Multiply the total (e.g. ×1.5 for express)', 'spacenerd-quote-calculator' ) },
			{ value: 'formula', label: __( 'Only use the number in formulas', 'spacenerd-quote-calculator' ) }
		];
	}

	/** Labels of formulas that reference a variable. */
	function usedIn( config, key ) {
		var re = new RegExp( '(^|[^A-Za-z0-9_])' + key.replace( /[^A-Za-z0-9_]/g, '' ) + '($|[^A-Za-z0-9_(])' );
		var out = config.fields.filter( function ( x ) { return x.type === 'formula' && re.test( x.formula ); } ).map( function ( x ) { return x.label || x.key; } );
		if ( re.test( config.calc.totalFormula || '' ) ) { out.push( __( 'Total formula', 'spacenerd-quote-calculator' ) ); }
		return out;
	}

	/** Labels of fields whose conditions depend on a field. */
	function controls( config, id ) {
		return config.fields.filter( function ( x ) {
			return x.conditions.enabled && x.conditions.rules.some( function ( r ) { return r.field === id; } );
		} ).map( function ( x ) { return x.label || x.key; } );
	}

	function RoleHint( p ) {
		if ( p.role !== 'formula' ) { return null; }
		var list = usedIn( p.config, p.field.key );
		var ctl = controls( p.config, p.field.id );
		if ( ! list.length && ctl.length ) {
			return h( 'p', { className: 'cb-hint' }, __( 'Shows or hides:', 'spacenerd-quote-calculator' ), ' ', h( 'strong', null, ctl.join( ', ' ) ), '.' );
		}
		return list.length
			? h( 'p', { className: 'cb-hint' }, __( 'Used in:', 'spacenerd-quote-calculator' ), ' ', h( 'strong', null, list.join( ', ' ) ), '. ', __( 'Visitors do not see these numbers.', 'spacenerd-quote-calculator' ) )
			: h( C.Notice, { status: 'warning', isDismissible: false }, __( 'No formula uses this field yet, so it does not affect the price. Add', 'spacenerd-quote-calculator' ), ' ', h( 'code', null, p.field.key ), ' ', __( 'to a calculated value or the total formula.', 'spacenerd-quote-calculator' ) );
	}

	/* "Fixed", "from" (the price can rise) or "to be confirmed" (no price yet). */
	function kindOptions() {
		return [
			{ value: 'fixed', label: __( 'Fixed price', 'spacenerd-quote-calculator' ) },
			{ value: 'from', label: __( '“From” price', 'spacenerd-quote-calculator' ) },
			{ value: 'tbd', label: __( 'To be confirmed', 'spacenerd-quote-calculator' ) }
		];
	}
	function KindSelect( p ) {
		var short = [ { value: 'fixed', label: __( 'Fixed', 'spacenerd-quote-calculator' ) }, { value: 'from', label: __( '“From”', 'spacenerd-quote-calculator' ) }, { value: 'tbd', label: __( 'To confirm', 'spacenerd-quote-calculator' ) } ];
		return h( C.SelectControl, props( { label: p.label || __( 'Price type', 'spacenerd-quote-calculator' ), hideLabelFromVision: p.compact, value: p.value || 'fixed', options: p.compact ? short : kindOptions(), onChange: p.onChange,
			help: p.compact ? null : ( p.value === 'from' ? __( 'The summary shows “from …” and the total becomes “from …”.', 'spacenerd-quote-calculator' ) : p.value === 'tbd' ? __( 'No amount is added; the summary lists it as “to be confirmed”.', 'spacenerd-quote-calculator' ) : null ) } ) );
	}

	function OptionsEditor( p ) {
		var f = p.field;
		var role = E.roleOf( f );
		var sym = effective( p.config.settings ).currency;
		function set( list ) { p.onChange( { options: list } ); }
		function upd( i, patch ) { var l = f.options.slice(); l[ i ] = Object.assign( {}, l[ i ], patch ); set( l ); }
		function move( i, d ) { var l = f.options.slice(); var x = l.splice( i, 1 )[ 0 ]; l.splice( i + d, 0, x ); set( l ); }
		var col = role === 'multiply' ? __( 'Multiplier ×', 'spacenerd-quote-calculator' ) : ( role === 'formula' ? __( 'Number for formulas', 'spacenerd-quote-calculator' ) : __( 'Price', 'spacenerd-quote-calculator' ) + ( sym ? ', ' + sym : '' ) );
		return h( 'div', { className: 'cb-options' + ( role === 'add' ? ' cb-options--kinds' : '' ) + ( f.type === 'imagechoice' ? ' cb-options--img' : '' ) },
			h( C.SelectControl, props( {
				label: __( 'What the numbers do', 'spacenerd-quote-calculator' ),
				value: role,
				options: roleOptions(),
				onChange: function ( v ) {
					var patch = { role: v, addToTotal: v === 'add' };
					// A fresh switch to multipliers starts from neutral ×1 instead of prices.
					if ( v === 'multiply' && f.options.every( function ( o ) { return ! o.price || o.price > 5; } ) ) {
						patch.options = f.options.map( function ( o ) { return Object.assign( {}, o, { price: 1 } ); } );
					}
					p.onChange( patch );
				}
			} ) ),
			h( RoleHint, { role: role, field: f, config: p.config } ),
			role === 'formula' ? h( C.TextControl, props( {
				label: __( 'Show these numbers to visitors as prices', 'spacenerd-quote-calculator' ),
				help: __( 'Optional suffix, e.g. “/ night” → “€95 / night”. Leave empty to hide the numbers.', 'spacenerd-quote-calculator' ),
				placeholder: __( '/ night', 'spacenerd-quote-calculator' ),
				value: f.priceSuffix || '',
				onChange: function ( v ) { p.onChange( { priceSuffix: v } ); }
			} ) ) : null,
			h( 'div', { className: 'cb-options__head' },
				f.type === 'imagechoice' ? h( 'span', { className: 'cb-options__img' } ) : null,
				h( 'span', null, __( 'Option', 'spacenerd-quote-calculator' ) ),
				h( 'span', { className: 'cb-options__price' }, col ),
				role === 'add' ? h( 'span', { className: 'cb-options__kind' }, __( 'Type', 'spacenerd-quote-calculator' ) ) : null,
				h( 'span', { className: 'cb-options__act' } )
			),
			f.options.map( function ( o, i ) {
				return h( 'div', { className: 'cb-option', key: o.id },
					f.type === 'imagechoice' ? h( 'div', { className: 'cb-options__img' }, h( ImagePicker, { id: o.imageId, url: o.imageUrl, small: true, onChange: function ( id, url ) { upd( i, { imageId: id, imageUrl: url } ); } } ) ) : null,
					h( 'div', { className: 'cb-option__main' },
						h( C.TextControl, props( { label: __( 'Option', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, value: o.label, onChange: function ( v ) { upd( i, { label: v } ); } } ) ),
						f.type !== 'select' ? h( C.TextControl, props( { label: __( 'Description', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, placeholder: __( 'Description (optional)', 'spacenerd-quote-calculator' ), value: o.description, onChange: function ( v ) { upd( i, { description: v } ); } } ) ) : null
					),
					h( 'div', { className: 'cb-options__price' },
						h( C.TextControl, props( { label: col, hideLabelFromVision: true, type: 'number', step: 'any', value: num( o.price ), disabled: o.priceKind === 'tbd' && role === 'add', onChange: function ( v ) { upd( i, { price: toNum( v ) === '' ? 0 : toNum( v ) } ); } } ) )
					),
					role === 'add' ? h( 'div', { className: 'cb-options__kind' }, h( KindSelect, { compact: true, value: o.priceKind, onChange: function ( v ) { upd( i, { priceKind: v } ); } } ) ) : null,
					h( 'div', { className: 'cb-options__act' },
						h( C.Button, { icon: 'arrow-up-alt2', size: 'small', label: __( 'Move up', 'spacenerd-quote-calculator' ), disabled: i === 0, onClick: function () { move( i, -1 ); } } ),
						h( C.Button, { icon: 'arrow-down-alt2', size: 'small', label: __( 'Move down', 'spacenerd-quote-calculator' ), disabled: i === f.options.length - 1, onClick: function () { move( i, 1 ); } } ),
						h( C.Button, { icon: 'trash', size: 'small', isDestructive: true, label: __( 'Remove option', 'spacenerd-quote-calculator' ), onClick: function () { var l = f.options.slice(); l.splice( i, 1 ); set( l ); } } )
					)
				);
			} ),
			h( C.Button, { variant: 'secondary', icon: 'plus', onClick: function () {
				set( f.options.concat( [ { id: uid( 'o' ), label: __( 'Option', 'spacenerd-quote-calculator' ) + ' ' + ( f.options.length + 1 ), description: '', price: role === 'multiply' ? 1 : 0, imageId: 0, imageUrl: '', priceKind: 'fixed', min: '', max: '' } ] ) );
			} }, __( 'Add option', 'spacenerd-quote-calculator' ) ),
			role === 'multiply' ? h( 'p', { className: 'cb-hint' }, __( 'The whole total is multiplied by the selected option: 1 = no change, 1.5 = +50%, 0.9 = −10%.', 'spacenerd-quote-calculator' ) ) : null,
			role === 'add' && f.options.some( function ( o ) { return o.priceKind === 'from' || o.priceKind === 'tbd'; } ) ? h( 'p', { className: 'cb-hint' }, __( '“From” prices make the total “from …”; “to be confirmed” options add nothing and are listed for you to price later.', 'spacenerd-quote-calculator' ) ) : null
		);
	}

	/* Options a visitor picks a number of (tickets, windows, people). */
	function QuantityOptions( p ) {
		var f = p.field;
		var sym = effective( p.config.settings ).currency;
		function set( list ) { p.onChange( { options: list } ); }
		function upd( i, patch ) { var l = f.options.slice(); l[ i ] = Object.assign( {}, l[ i ], patch ); set( l ); }
		function move( i, d ) { var l = f.options.slice(); var x = l.splice( i, 1 )[ 0 ]; l.splice( i + d, 0, x ); set( l ); }
		var role = E.roleOf( f );
		return h( 'div', { className: 'cb-options cb-options--qty' },
			h( C.SelectControl, props( { label: __( 'What the prices do', 'spacenerd-quote-calculator' ), value: role === 'formula' ? 'formula' : 'add', options: [
				{ value: 'add', label: __( 'Add quantity × price to the total', 'spacenerd-quote-calculator' ) },
				{ value: 'formula', label: __( 'Only use the numbers in formulas', 'spacenerd-quote-calculator' ) }
			], onChange: function ( v ) { p.onChange( { role: v, addToTotal: v === 'add' } ); } } ) ),
			role === 'formula' ? h( RoleHint, { role: 'formula', field: f, config: p.config } ) : null,
			h( 'div', { className: 'cb-options__head' },
				h( 'span', null, __( 'Option', 'spacenerd-quote-calculator' ) ),
				h( 'span', { className: 'cb-options__price' }, __( 'Price', 'spacenerd-quote-calculator' ) + ( sym ? ', ' + sym : '' ) ),
				h( 'span', { className: 'cb-options__kind' }, __( 'Type', 'spacenerd-quote-calculator' ) ),
				h( 'span', { className: 'cb-options__lim' }, __( 'Min', 'spacenerd-quote-calculator' ) ),
				h( 'span', { className: 'cb-options__lim' }, __( 'Max', 'spacenerd-quote-calculator' ) ),
				h( 'span', { className: 'cb-options__act' } )
			),
			f.options.map( function ( o, i ) {
				return h( 'div', { className: 'cb-option', key: o.id },
					h( 'div', { className: 'cb-option__main' },
						h( C.TextControl, props( { label: __( 'Option', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, value: o.label, onChange: function ( v ) { upd( i, { label: v } ); } } ) ),
						h( C.TextControl, props( { label: __( 'Description', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, placeholder: __( 'Description (optional)', 'spacenerd-quote-calculator' ), value: o.description, onChange: function ( v ) { upd( i, { description: v } ); } } ) )
					),
					h( 'div', { className: 'cb-options__price' }, h( C.TextControl, props( { label: __( 'Price', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, type: 'number', step: 'any', value: num( o.price ), disabled: o.priceKind === 'tbd', onChange: function ( v ) { upd( i, { price: toNum( v ) === '' ? 0 : toNum( v ) } ); } } ) ) ),
					h( 'div', { className: 'cb-options__kind' }, h( KindSelect, { compact: true, value: o.priceKind, onChange: function ( v ) { upd( i, { priceKind: v } ); } } ) ),
					h( 'div', { className: 'cb-options__lim cb-options__lim--min' }, h( C.TextControl, props( { label: __( 'Min', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, type: 'number', step: 1, min: 0, placeholder: '–', value: num( o.min ), onChange: function ( v ) { upd( i, { min: toNum( v ) === '' ? '' : Math.max( 0, Math.round( toNum( v ) ) ) } ); } } ) ) ),
					h( 'div', { className: 'cb-options__lim cb-options__lim--max' }, h( C.TextControl, props( { label: __( 'Max', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, type: 'number', step: 1, min: 0, placeholder: '∞', value: num( o.max ), onChange: function ( v ) { upd( i, { max: toNum( v ) === '' ? '' : Math.max( 0, Math.round( toNum( v ) ) ) } ); } } ) ) ),
					h( 'div', { className: 'cb-options__act' },
						h( C.Button, { icon: 'arrow-up-alt2', size: 'small', label: __( 'Move up', 'spacenerd-quote-calculator' ), disabled: i === 0, onClick: function () { move( i, -1 ); } } ),
						h( C.Button, { icon: 'arrow-down-alt2', size: 'small', label: __( 'Move down', 'spacenerd-quote-calculator' ), disabled: i === f.options.length - 1, onClick: function () { move( i, 1 ); } } ),
						h( C.Button, { icon: 'trash', size: 'small', isDestructive: true, label: __( 'Remove option', 'spacenerd-quote-calculator' ), onClick: function () { var l = f.options.slice(); l.splice( i, 1 ); set( l ); } } )
					)
				);
			} ),
			h( C.Button, { variant: 'secondary', icon: 'plus', onClick: function () {
				set( f.options.concat( [ { id: uid( 'o' ), label: __( 'Option', 'spacenerd-quote-calculator' ) + ' ' + ( f.options.length + 1 ), description: '', price: 0, imageId: 0, imageUrl: '', priceKind: 'fixed', min: '', max: '' } ] ) );
			} }, __( 'Add option', 'spacenerd-quote-calculator' ) ),
			h( 'p', { className: 'cb-hint' }, __( '“Min” is the smallest count once the option is chosen (e.g. at least 2 doors); “Max” caps it.', 'spacenerd-quote-calculator' ) ),
			h( 'div', { className: 'cb-grid3' },
				h( C.TextControl, props( { label: __( 'Unit label', 'spacenerd-quote-calculator' ), help: __( 'Shown after the price, e.g. “pc” → “€45 / pc”.', 'spacenerd-quote-calculator' ), value: f.unitLabel || '', onChange: function ( v ) { p.onChange( { unitLabel: v } ); } } ) ),
				h( NumberInput, { label: __( 'Minimum in total', 'spacenerd-quote-calculator' ), min: 0, step: 1, allowBlank: true, value: f.minTotal, onChange: function ( v ) { p.onChange( { minTotal: v === '' ? '' : Math.max( 0, Math.round( v ) ) } ); } } ),
				h( NumberInput, { label: __( 'Maximum in total', 'spacenerd-quote-calculator' ), min: 0, step: 1, allowBlank: true, value: f.maxTotal, onChange: function ( v ) { p.onChange( { maxTotal: v === '' ? '' : Math.max( 0, Math.round( v ) ) } ); } } )
			)
		);
	}

	function TiersEditor( p ) {
		var tiers = p.field.tiers || [];
		function set( l ) { p.onChange( { tiers: l } ); }
		function upd( i, patch ) { var l = tiers.slice(); l[ i ] = Object.assign( {}, l[ i ], patch ); set( l ); }
		return h( 'div', { className: 'cb-tiers' },
			tiers.length ? h( 'div', { className: 'cb-tier cb-tier--head' },
				h( 'span', null, __( 'From', 'spacenerd-quote-calculator' ) ), h( 'span', null, __( 'To', 'spacenerd-quote-calculator' ) ), h( 'span', null, __( 'Price', 'spacenerd-quote-calculator' ) ), h( 'span', null, __( 'Type', 'spacenerd-quote-calculator' ) ), h( 'span' )
			) : null,
			tiers.map( function ( t, i ) {
				return h( 'div', { className: 'cb-tier', key: i },
					h( C.TextControl, props( { label: __( 'From', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, type: 'number', step: 'any', placeholder: '−∞', value: num( t.from ), onChange: function ( v ) { upd( i, { from: toNum( v ) } ); } } ) ),
					h( C.TextControl, props( { label: __( 'To', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, type: 'number', step: 'any', placeholder: '∞', value: num( t.to ), onChange: function ( v ) { upd( i, { to: toNum( v ) } ); } } ) ),
					h( C.TextControl, props( { label: __( 'Price', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, type: 'number', step: 'any', value: num( t.price ), onChange: function ( v ) { upd( i, { price: toNum( v ) === '' ? 0 : toNum( v ) } ); } } ) ),
					h( C.SelectControl, props( { label: __( 'Type', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, value: t.flat ? 'flat' : 'unit', options: [
						{ value: 'unit', label: __( 'per unit', 'spacenerd-quote-calculator' ) },
						{ value: 'flat', label: __( 'flat', 'spacenerd-quote-calculator' ) }
					], onChange: function ( v ) { upd( i, { flat: v === 'flat' } ); } } ) ),
					h( C.Button, { icon: 'trash', size: 'small', isDestructive: true, label: __( 'Remove tier', 'spacenerd-quote-calculator' ), onClick: function () { var l = tiers.slice(); l.splice( i, 1 ); set( l ); } } )
				);
			} ),
			h( C.Button, { variant: 'secondary', icon: 'plus', onClick: function () {
				var last = tiers[ tiers.length - 1 ];
				set( tiers.concat( [ { from: last && last.to !== '' ? last.to : '', to: '', price: 0, flat: false } ] ) );
			} }, __( 'Add tier', 'spacenerd-quote-calculator' ) ),
			h( 'p', { className: 'cb-hint' }, __( 'The first tier whose range contains the value is used. “Per unit” multiplies the value by the price, “flat” charges the price once.', 'spacenerd-quote-calculator' ) )
		);
	}

	

	/* ---------- inspectors ---------- */

	function FieldInspector( p ) {
		var f = p.field, config = p.config;
		function set( patch ) { p.onChange( f.id, patch ); }
		var isNum = NUMERIC.indexOf( f.type ) > -1;
		var isChoice = CHOICE.indexOf( f.type ) > -1;
		var hasVar = E.hasVar( f );
		var keyTaken = config.fields.some( function ( x ) { return x.id !== f.id && x.key === f.key; } );
		var keyBad = ! /^[A-Za-z_][A-Za-z0-9_]*$/.test( f.key ) || E.RESERVED.indexOf( f.key.toLowerCase() ) > -1;

		return h( 'div', { className: 'cb-inspector__inner' },
			h( 'div', { className: 'cb-inspector__head' },
				h( 'span', { className: 'cb-ticon-wrap' }, TYPE[ f.type ].icon ),
				h( 'strong', null, TYPE[ f.type ].label ),
				h( 'span', { className: 'cb-inspector__actions' },
					h( C.Button, { icon: 'admin-page', size: 'small', label: __( 'Duplicate', 'spacenerd-quote-calculator' ), onClick: function () { p.onDuplicate( f.id ); } } ),
					h( Confirm, { icon: 'trash', label: __( 'Delete field', 'spacenerd-quote-calculator' ), onConfirm: function () { p.onDelete( f.id ); } } )
				)
			),
			h( C.PanelBody, { title: __( 'General', 'spacenerd-quote-calculator' ), initialOpen: true },
				h( C.TextControl, props( { label: f.type === 'heading' ? __( 'Title', 'spacenerd-quote-calculator' ) : __( 'Label', 'spacenerd-quote-calculator' ), value: f.label, onChange: function ( v ) { set( { label: v } ); } } ) ),
				hasVar ? h( C.TextControl, props( {
					label: __( 'Name in formulas', 'spacenerd-quote-calculator' ),
					help: keyTaken ? __( 'This name is already used by another field.', 'spacenerd-quote-calculator' ) : ( keyBad ? __( 'Use Latin letters, digits and _; start with a letter.', 'spacenerd-quote-calculator' ) : __( 'A short name to use this field in calculations, e.g. hours * rate. Visitors never see it.', 'spacenerd-quote-calculator' ) ),
					className: keyTaken || keyBad ? 'has-error' : '',
					value: f.key,
					onChange: function ( v ) { set( { key: v.replace( /[^A-Za-z0-9_]/g, '_' ) } ); }
				} ) ) : null,
				[ 'heading', 'constant' ].indexOf( f.type ) < 0 ? h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Description', 'spacenerd-quote-calculator' ), help: __( 'Always visible under the label.', 'spacenerd-quote-calculator' ), rows: 2, value: f.description, onChange: function ( v ) { set( { description: v } ); } } ) : null,
				[ 'heading', 'constant' ].indexOf( f.type ) < 0 ? h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Tooltip', 'spacenerd-quote-calculator' ), help: __( 'Optional. Opens when visitors click the “?” next to the label — good for longer explanations, e.g. how to measure.', 'spacenerd-quote-calculator' ), rows: 2, value: f.help || '', onChange: function ( v ) { set( { help: v } ); } } ) : null,
				f.type === 'heading' ? h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Text', 'spacenerd-quote-calculator' ), help: __( 'Basic HTML allowed.', 'spacenerd-quote-calculator' ), rows: 4, value: f.content, onChange: function ( v ) { set( { content: v } ); } } ) : null,
				[ 'select', 'text', 'textarea', 'address', 'toggle' ].indexOf( f.type ) > -1 ? h( C.TextControl, props( {
					label: f.type === 'toggle' ? __( 'Switch caption', 'spacenerd-quote-calculator' ) : __( 'Placeholder', 'spacenerd-quote-calculator' ),
					help: f.type === 'toggle' ? __( 'Shown next to the switch. If empty, the label is used.', 'spacenerd-quote-calculator' ) : null,
					value: f.placeholder, onChange: function ( v ) { set( { placeholder: v } ); }
				} ) ) : null,
				h( 'div', { className: 'cb-grid2' },
					f.type === 'constant' ? null : h( C.SelectControl, props( { label: __( 'Field width', 'spacenerd-quote-calculator' ), help: __( 'Two half-width fields sit side by side. On phones every field is full width.', 'spacenerd-quote-calculator' ), value: f.width, options: [ { value: 'full', label: __( 'Full row', 'spacenerd-quote-calculator' ) }, { value: 'half', label: __( 'Half row', 'spacenerd-quote-calculator' ) } ], onChange: function ( v ) { set( { width: v } ); } } ) ),
					config.steps.length > 1 && f.type !== 'constant' && ! config.parent ? h( C.SelectControl, props( { label: __( 'Show on step', 'spacenerd-quote-calculator' ), help: __( 'Which screen of the step-by-step form this field appears on.', 'spacenerd-quote-calculator' ), value: f.step, options: config.steps.map( function ( s, i ) { return { value: s.id, label: ( i + 1 ) + '. ' + ( s.title || '' ) }; } ), onChange: function ( v ) { set( { step: v } ); } } ) ) : null
				),
				[ 'heading', 'formula', 'constant', 'slider', 'toggle', 'group' ].indexOf( f.type ) < 0 ? h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Required', 'spacenerd-quote-calculator' ), checked: f.required, onChange: function ( v ) { set( { required: v } ); } } ) : null
			),

			

			f.type === 'quantity' ? h( C.PanelBody, { title: __( 'Options', 'spacenerd-quote-calculator' ) },
				h( QuantityOptions, { field: f, config: config, onChange: set } )
			) : null,

			f.type === 'time' ? h( C.PanelBody, { title: __( 'Time', 'spacenerd-quote-calculator' ) },
				h( TimeSettings, { field: f, config: config, onChange: set } )
			) : null,

			f.type === 'number' || f.type === 'slider' ? h( C.PanelBody, { title: __( 'Values', 'spacenerd-quote-calculator' ) },
				h( 'div', { className: 'cb-grid2' },
					h( NumberInput, { label: __( 'Minimum', 'spacenerd-quote-calculator' ), value: f.min, allowBlank: f.type === 'number', onChange: function ( v ) { set( { min: v } ); } } ),
					h( NumberInput, { label: __( 'Maximum', 'spacenerd-quote-calculator' ), value: f.max, allowBlank: f.type === 'number', onChange: function ( v ) { set( { max: v } ); } } ),
					h( NumberInput, { label: __( 'Increment', 'spacenerd-quote-calculator' ), help: __( 'How much the value changes per click or slider move.', 'spacenerd-quote-calculator' ), value: f.stepSize, onChange: function ( v ) { set( { stepSize: v > 0 ? v : 1 } ); } } ),
					h( NumberInput, { label: __( 'Default', 'spacenerd-quote-calculator' ), value: f.default, onChange: function ( v ) { set( { default: v } ); } } )
				),
				h( A.UnitControl, { value: f.unit, system: effective( config.settings ).unitSystem, onChange: function ( v ) { set( { unit: v } ); } } ),
				f.type === 'number' && f.min !== '' && f.min > 0 ? h( C.SelectControl, props( { label: __( 'Below the minimum', 'spacenerd-quote-calculator' ), value: f.minMode === 'block' ? 'block' : 'clamp', options: [
					{ value: 'clamp', label: __( 'Count the minimum (the price never drops below it)', 'spacenerd-quote-calculator' ) },
					{ value: 'block', label: __( 'Show a message and do not accept the request', 'spacenerd-quote-calculator' ) }
				], help: f.minMode === 'block' ? __( 'E.g. “We paint from 5 m²”: a smaller number is refused instead of billed as 5.', 'spacenerd-quote-calculator' ) : null, onChange: function ( v ) { set( { minMode: v } ); } } ) ) : null
			) : null,

			

			f.type === 'date' || f.type === 'daterange' ? h( C.PanelBody, { title: __( 'Available dates', 'spacenerd-quote-calculator' ) + ( dateLimited( f ) ? ' · ' + __( 'on', 'spacenerd-quote-calculator' ) : '' ), initialOpen: false },
				h( DateLimits, { field: f, onChange: set } )
			) : null,

			f.type === 'date' || f.type === 'daterange' ? h( C.PanelBody, { title: __( 'Prices by date', 'spacenerd-quote-calculator' ) + ( datePriced( f ) ? ' · ' + __( 'on', 'spacenerd-quote-calculator' ) : '' ), initialOpen: false },
				h( DatePricing, { field: f, onChange: set } )
			) : null,

			isChoice ? h( C.PanelBody, { title: __( 'Options', 'spacenerd-quote-calculator' ) },
				h( OptionsEditor, { field: f, config: config, onChange: set } ),
				f.type === 'imagechoice' ? h( 'div', { className: 'cb-stack' },
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Allow multiple selection', 'spacenerd-quote-calculator' ), checked: f.multiple, onChange: function ( v ) { set( { multiple: v, defaultOption: '' } ); } } ),
					h( C.RangeControl, props( { label: __( 'Columns', 'spacenerd-quote-calculator' ), min: 1, max: 6, value: f.columns, onChange: function ( v ) { set( { columns: v || 3 } ); } } ) )
				) : null,
				f.type === 'radio' || f.type === 'checkbox' ? h( 'div', { className: 'cb-grid2' },
					h( C.SelectControl, props( {
						label: __( 'Layout', 'spacenerd-quote-calculator' ), value: f.choiceStyle || 'list',
						options: [ { value: 'list', label: __( 'List', 'spacenerd-quote-calculator' ) }, { value: 'buttons', label: __( 'Buttons', 'spacenerd-quote-calculator' ) } ],
						help: f.choiceStyle === 'buttons' ? __( 'Price under the label, the selected option is filled.', 'spacenerd-quote-calculator' ) : __( 'A round or square mark, the price on the right.', 'spacenerd-quote-calculator' ),
						onChange: function ( v ) { set( { choiceStyle: v } ); }
					} ) ),
					h( C.RangeControl, props( { label: __( 'Columns', 'spacenerd-quote-calculator' ), min: 1, max: 6, value: f.columns || 2, onChange: function ( v ) { set( { columns: v || 2 } ); } } ) )
				) : null,
				h( C.SelectControl, props( {
					label: __( 'Preselected option', 'spacenerd-quote-calculator' ), value: f.defaultOption,
					options: [ { value: '', label: __( 'None', 'spacenerd-quote-calculator' ) } ].concat( f.options.map( function ( o ) { return { value: o.id, label: o.label }; } ) ),
					onChange: function ( v ) { set( { defaultOption: v } ); }
				} ) )
			) : null,

			f.type === 'formula' ? h( C.PanelBody, { title: __( 'Formula', 'spacenerd-quote-calculator' ) },
				h( FormulaEditor, { label: __( 'Formula', 'spacenerd-quote-calculator' ), placeholder: 'length * width', labels: fieldLabels( config ), value: f.formula, vars: fieldVars( config, f.id ), onChange: function ( v ) { set( { formula: v } ); } } ),
				h( 'div', { className: 'cb-grid2' },
					h( C.SelectControl, props( { label: __( 'Display as', 'spacenerd-quote-calculator' ), value: f.format, options: [ { value: 'currency', label: __( 'Price', 'spacenerd-quote-calculator' ) }, { value: 'number', label: __( 'Number', 'spacenerd-quote-calculator' ) } ], onChange: function ( v ) { set( { format: v } ); } } ) ),
					h( 'span' )
				),
				f.format === 'number' ? h( A.UnitControl, { value: f.unit, system: effective( config.settings ).unitSystem, onChange: function ( v ) { set( { unit: v } ); } } ) : null,
				f.format === 'number' ? h( C.RangeControl, props( { label: __( 'Decimals', 'spacenerd-quote-calculator' ), min: 0, max: 4, value: f.decimals, onChange: function ( v ) { set( { decimals: v || 0 } ); } } ) ) : null
			) : null,

			isNum ? h( C.PanelBody, { title: __( 'Pricing', 'spacenerd-quote-calculator' ) },
				h( C.SelectControl, props( { label: __( 'Price model', 'spacenerd-quote-calculator' ), value: f.priceMode, options: [
					{ value: 'unit', label: __( 'Price per unit', 'spacenerd-quote-calculator' ) },
					{ value: 'fixed', label: __( 'Fixed price when value > 0', 'spacenerd-quote-calculator' ) },
					{ value: 'tiers', label: __( 'Price tiers (e.g. volume discounts)', 'spacenerd-quote-calculator' ) },
					{ value: 'none', label: __( 'No price — only used in formulas', 'spacenerd-quote-calculator' ) }
				], onChange: function ( v ) { set( { priceMode: v } ); } } ) ),
				( f.priceMode === 'unit' || f.priceMode === 'fixed' ) ? h( NumberInput, {
					label: ( f.priceMode === 'unit' ? __( 'Price per unit', 'spacenerd-quote-calculator' ) + ( f.unit ? ' (' + f.unit + ')' : '' ) : __( 'Price', 'spacenerd-quote-calculator' ) ) + ', ' + effective( config.settings ).currency,
					value: f.price, onChange: function ( v ) { set( { price: v } ); }
				} ) : null,
				f.priceMode === 'tiers' ? h( TiersEditor, { field: f, onChange: set } ) : null,
				f.priceMode === 'none' ? h( RoleHint, { role: 'formula', field: f, config: config } ) : null
			) : null,

			f.type === 'toggle' ? h( C.PanelBody, { title: __( 'Pricing', 'spacenerd-quote-calculator' ) },
				h( C.SelectControl, props( { label: __( 'When switched on', 'spacenerd-quote-calculator' ), value: E.roleOf( f ), options: [
					{ value: 'add', label: __( 'Add a price to the total', 'spacenerd-quote-calculator' ) },
					{ value: 'multiply', label: __( 'Multiply the total (e.g. ×1.3 for rush)', 'spacenerd-quote-calculator' ) },
					{ value: 'formula', label: __( 'Nothing — only used in formulas (1 = on, 0 = off)', 'spacenerd-quote-calculator' ) }
				], onChange: function ( v ) { set( { role: v, addToTotal: v === 'add', price: v === 'multiply' && ( ! f.price || f.price > 5 ) ? 1.2 : f.price } ); } } ) ),
				E.roleOf( f ) !== 'formula' ? h( NumberInput, {
					label: E.roleOf( f ) === 'multiply' ? __( 'Multiplier ×', 'spacenerd-quote-calculator' ) : __( 'Price', 'spacenerd-quote-calculator' ) + ', ' + effective( config.settings ).currency,
					value: f.price, onChange: function ( v ) { set( { price: v } ); }
				} ) : h( RoleHint, { role: 'formula', field: f, config: config } ),
				E.roleOf( f ) === 'add' ? h( KindSelect, { value: f.priceKind, onChange: function ( v ) { set( { priceKind: v } ); } } ) : null
			) : null,

			f.type === 'constant' ? h( C.PanelBody, { title: __( 'Amount', 'spacenerd-quote-calculator' ) },
				h( NumberInput, { label: __( 'Amount', 'spacenerd-quote-calculator' ) + ', ' + effective( config.settings ).currency, value: f.price, onChange: function ( v ) { set( { price: v } ); } } ),
				h( C.SelectControl, props( { label: __( 'Use it as', 'spacenerd-quote-calculator' ), value: f.addToTotal ? 'add' : 'formula', options: [
					{ value: 'add', label: __( 'A fee added to the total (shown in the summary)', 'spacenerd-quote-calculator' ) },
					{ value: 'formula', label: __( 'A price used in formulas (hidden)', 'spacenerd-quote-calculator' ) }
				], onChange: function ( v ) { set( { addToTotal: v === 'add', role: v } ); } } ) ),
				h( 'p', { className: 'cb-hint' }, __( 'Visitors never edit this. Use conditional logic to add it only in some cases — e.g. a setup fee for offset printing.', 'spacenerd-quote-calculator' ) ),
				! f.addToTotal ? h( RoleHint, { role: 'formula', field: f, config: config } ) : null
			) : null,

			hasVar && f.type !== 'time' ? h( C.PanelBody, { title: __( 'Total & summary', 'spacenerd-quote-calculator' ), initialOpen: false },
				f.type === 'formula' ? h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Add to total', 'spacenerd-quote-calculator' ),
					help: f.addToTotal ? __( 'Turn off for helper values such as an area that other formulas use.', 'spacenerd-quote-calculator' )
						: f.format === 'currency' ? __( 'Not a charge: shown apart, under the total — e.g. “Savings per year”.', 'spacenerd-quote-calculator' )
						: __( 'Not a charge: only its value is shown in the summary.', 'spacenerd-quote-calculator' ),
					checked: f.addToTotal, onChange: function ( v ) { set( { addToTotal: v, role: v ? 'add' : 'formula' } ); } } ) : null,
				// A switch that only feeds formulas is never listed: the formula's own line shows what it did.
				f.type === 'toggle' && E.roleOf( f ) === 'formula'
					? h( C.ToggleControl, { __nextHasNoMarginBottom: true, disabled: true, label: __( 'Show in summary', 'spacenerd-quote-calculator' ), help: __( 'A switch used only in formulas is not listed: the formula’s line shows the result.', 'spacenerd-quote-calculator' ), checked: false, onChange: function () {} } )
					: h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Show in summary', 'spacenerd-quote-calculator' ), checked: f.showInSummary, onChange: function ( v ) { set( { showInSummary: v } ); } } )
			) : null,

			
			null
		);
	}

	function StepInspector( p ) {
		var s = p.step;
		var cond = s.conditions || clone( B.fieldDefaults.conditions );
		return h( 'div', { className: 'cb-inspector__inner' },
			h( 'div', { className: 'cb-inspector__head' }, h( C.Dashicon, { icon: 'editor-ol' } ), h( 'strong', null, __( 'Step', 'spacenerd-quote-calculator' ) ) ),
			h( C.PanelBody, { title: __( 'Step settings', 'spacenerd-quote-calculator' ) },
				h( C.TextControl, props( { label: __( 'Title', 'spacenerd-quote-calculator' ), value: s.title, onChange: function ( v ) { p.onChange( s.id, { title: v } ); } } ) ),
				h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Description', 'spacenerd-quote-calculator' ), rows: 2, value: s.description, onChange: function ( v ) { p.onChange( s.id, { description: v } ); } } ),
				h( 'p', { className: 'cb-hint' }, __( 'With more than one step the calculator becomes a step-by-step form. Steps without visible fields are skipped automatically.', 'spacenerd-quote-calculator' ) )
			),
			
			null
		);
	}

	

	/* ---------- time of day ---------- */

	function TimeSettings( p ) {
		var f = p.field, set = p.onChange, config = p.config;
		var hours = f.hours && f.hours.length === 7 ? f.hours : [ null, null, null, null, null, null, null ];
		var days = [ [ 1, __( 'Monday', 'spacenerd-quote-calculator' ) ], [ 2, __( 'Tuesday', 'spacenerd-quote-calculator' ) ], [ 3, __( 'Wednesday', 'spacenerd-quote-calculator' ) ], [ 4, __( 'Thursday', 'spacenerd-quote-calculator' ) ], [ 5, __( 'Friday', 'spacenerd-quote-calculator' ) ], [ 6, __( 'Saturday', 'spacenerd-quote-calculator' ) ], [ 0, __( 'Sunday', 'spacenerd-quote-calculator' ) ] ];
		function setDay( d, v ) { var hh = hours.slice(); hh[ d ] = v; set( { hours: hh } ); }
		var dates = config.fields.filter( function ( x ) { return x.type === 'date' && x.id !== f.id; } );
		var nums = config.fields.filter( function ( x ) { return x.id !== f.id && ( [ 'number', 'slider', 'formula' ].indexOf( x.type ) > -1 || ( CHOICE.indexOf( x.type ) > -1 && E.roleOf( x ) === 'formula' ) ); } );
		var any = hours.some( Boolean );
		return h( 'div', { className: 'cb-stack' },
			h( C.SelectControl, props( { label: __( 'How visitors choose', 'spacenerd-quote-calculator' ), value: f.timeMode === 'slot' ? 'slot' : 'start', options: [
				{ value: 'start', label: __( 'Type a start time', 'spacenerd-quote-calculator' ) },
				{ value: 'slot', label: __( 'Pick a time slot (buttons)', 'spacenerd-quote-calculator' ) }
			], onChange: function ( v ) { set( { timeMode: v } ); } } ) ),
			h( C.SelectControl, props( { label: f.timeMode === 'slot' ? __( 'Slot length', 'spacenerd-quote-calculator' ) : __( 'Minutes step', 'spacenerd-quote-calculator' ), value: String( f.timeStep || 30 ), options: [ 5, 10, 15, 20, 30, 60, 90, 120 ].map( function ( m ) { return { value: String( m ), label: m < 60 ? m + ' ' + __( 'min', 'spacenerd-quote-calculator' ) : ( m / 60 ) + ' ' + __( 'h', 'spacenerd-quote-calculator' ) }; } ), onChange: function ( v ) { set( { timeStep: parseInt( v, 10 ) } ); } } ) ),
			h( C.BaseControl, { __nextHasNoMarginBottom: true, id: 'cb-hours-' + f.id, label: __( 'Opening hours', 'spacenerd-quote-calculator' ), help: any ? null : __( 'No hours set: any time can be chosen.', 'spacenerd-quote-calculator' ) },
				h( 'div', { className: 'cb-hours' }, days.map( function ( d ) {
					var w = hours[ d[ 0 ] ];
					return h( 'div', { className: 'cb-hours__row' + ( w ? ' is-open' : '' ), key: d[ 0 ] },
						h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: d[ 1 ], checked: !! w, onChange: function ( v ) { setDay( d[ 0 ], v ? [ '09:00', '17:00' ] : null ); } } ),
						w ? h( 'div', { className: 'cb-hours__times' },
							h( 'input', { type: 'time', className: 'components-text-control__input', value: w[ 0 ], 'aria-label': d[ 1 ] + ': ' + __( 'opens', 'spacenerd-quote-calculator' ), onChange: function ( e ) { setDay( d[ 0 ], [ e.target.value || w[ 0 ], w[ 1 ] ] ); } } ),
							h( 'span', null, '–' ),
							h( 'input', { type: 'time', className: 'components-text-control__input', value: w[ 1 ], 'aria-label': d[ 1 ] + ': ' + __( 'closes', 'spacenerd-quote-calculator' ), onChange: function ( e ) { setDay( d[ 0 ], [ w[ 0 ], e.target.value || w[ 1 ] ] ); } } )
						) : h( 'span', { className: 'cb-hours__closed' }, __( 'Closed', 'spacenerd-quote-calculator' ) )
					);
				} ) )
			),
			h( 'div', { className: 'cb-grid2' },
				h( C.SelectControl, props( { label: __( 'Date field', 'spacenerd-quote-calculator' ), help: __( 'The hours of that day apply.', 'spacenerd-quote-calculator' ), value: f.dateField || '', options: [ { value: '', label: __( 'None', 'spacenerd-quote-calculator' ) } ].concat( dates.map( function ( x ) { return { value: x.key, label: x.label || x.key }; } ) ), onChange: function ( v ) { set( { dateField: v } ); } } ) ),
				h( C.SelectControl, props( { label: __( 'Duration field (hours)', 'spacenerd-quote-calculator' ), help: __( 'Start + duration must fit before closing time.', 'spacenerd-quote-calculator' ), value: f.durationField || '', options: [ { value: '', label: __( 'None', 'spacenerd-quote-calculator' ) } ].concat( nums.map( function ( x ) { return { value: x.key, label: x.label || x.key }; } ) ), onChange: function ( v ) { set( { durationField: v } ); } } ) )
			),
			h( 'p', { className: 'cb-hint' }, __( 'The time is listed with the request; it does not change the price. In formulas the field gives minutes since midnight.', 'spacenerd-quote-calculator' ) )
		);
	}

	/* ---------- prices by date ---------- */

	function datePriced( f ) {
		return ( f.periods || [] ).length > 0 || ( f.weekendFactor !== '' && f.weekendFactor !== undefined && f.weekendFactor !== null ) || ( f.rushDays !== '' && f.rushDays !== undefined && f.rushDays !== null );
	}

	function DatePricing( p ) {
		var f = p.field, set = p.onChange;
		var periods = f.periods || [];
		var wd = f.weekendDays || [ 0, 6 ];
		var days = [ [ 1, __( 'Mon', 'spacenerd-quote-calculator' ) ], [ 2, __( 'Tue', 'spacenerd-quote-calculator' ) ], [ 3, __( 'Wed', 'spacenerd-quote-calculator' ) ], [ 4, __( 'Thu', 'spacenerd-quote-calculator' ) ], [ 5, __( 'Fri', 'spacenerd-quote-calculator' ) ], [ 6, __( 'Sat', 'spacenerd-quote-calculator' ) ], [ 0, __( 'Sun', 'spacenerd-quote-calculator' ) ] ];
		function updP( i, patch ) { var l = periods.slice(); l[ i ] = Object.assign( {}, l[ i ], patch ); set( { periods: l } ); }
		var md = function ( v ) { return String( v || '' ).replace( /[^0-9-]/g, '' ).slice( 0, 5 ); };
		return h( 'div', { className: 'cb-stack' },
			h( 'p', { className: 'cb-hint' }, f.type === 'daterange' ? __( 'Each day of the stay is priced with its own factor (seasons, weekends); the summary shows the average.', 'spacenerd-quote-calculator' ) : __( 'The whole total is multiplied by the factor of the chosen date: 1.2 = +20%, 0.9 = −10%.', 'spacenerd-quote-calculator' ) ),
			periods.length ? h( 'div', { className: 'cb-tier cb-tier--head cb-period' },
				h( 'span', null, __( 'From (MM-DD)', 'spacenerd-quote-calculator' ) ), h( 'span', null, __( 'To (MM-DD)', 'spacenerd-quote-calculator' ) ), h( 'span', null, '×' ), h( 'span', null, __( 'Name', 'spacenerd-quote-calculator' ) ), h( 'span' )
			) : null,
			periods.map( function ( pr, i ) {
				return h( 'div', { className: 'cb-tier cb-period', key: i },
					h( C.TextControl, props( { label: __( 'From', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, placeholder: '06-15', value: pr.from || '', onChange: function ( v ) { updP( i, { from: md( v ) } ); } } ) ),
					h( C.TextControl, props( { label: __( 'To', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, placeholder: '09-15', value: pr.to || '', onChange: function ( v ) { updP( i, { to: md( v ) } ); } } ) ),
					h( C.TextControl, props( { label: __( 'Factor', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, type: 'number', step: 'any', min: 0, value: num( pr.factor ), onChange: function ( v ) { updP( i, { factor: toNum( v ) === '' ? 1 : toNum( v ) } ); } } ) ),
					h( C.TextControl, props( { label: __( 'Name', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, placeholder: __( 'High season', 'spacenerd-quote-calculator' ), value: pr.label || '', onChange: function ( v ) { updP( i, { label: v } ); } } ) ),
					h( C.Button, { icon: 'trash', size: 'small', isDestructive: true, label: __( 'Remove period', 'spacenerd-quote-calculator' ), onClick: function () { var l = periods.slice(); l.splice( i, 1 ); set( { periods: l } ); } } )
				);
			} ),
			periods.length < 12 ? h( C.Button, { variant: 'secondary', icon: 'plus', onClick: function () { set( { periods: periods.concat( [ { from: '', to: '', factor: 1.2, label: '' } ] ) } ); } }, __( 'Add season', 'spacenerd-quote-calculator' ) ) : null,
			h( 'p', { className: 'cb-hint' }, __( 'Seasons repeat every year; a period may cross New Year (12-20 to 01-06). The name appears in the summary.', 'spacenerd-quote-calculator' ) ),
			h( 'div', { className: 'cb-grid2' },
				h( NumberInput, { label: __( 'Weekend factor ×', 'spacenerd-quote-calculator' ), help: __( 'Empty = no change.', 'spacenerd-quote-calculator' ), min: 0, allowBlank: true, value: f.weekendFactor, onChange: function ( v ) { set( { weekendFactor: v } ); } } ),
				h( C.BaseControl, { __nextHasNoMarginBottom: true, id: 'cb-wd-' + f.id, label: __( 'Weekend days', 'spacenerd-quote-calculator' ) },
					h( 'div', { className: 'cb-weekdays' }, days.map( function ( d ) {
						var on = wd.indexOf( d[ 0 ] ) > -1;
						return h( C.Button, { key: d[ 0 ], size: 'compact', variant: on ? 'primary' : 'secondary', isPressed: on, onClick: function () {
							set( { weekendDays: on ? wd.filter( function ( x ) { return x !== d[ 0 ]; } ) : wd.concat( [ d[ 0 ] ] ).sort() } );
						} }, d[ 1 ] );
					} ) )
				)
			),
			h( 'div', { className: 'cb-grid2' },
				h( NumberInput, { label: __( 'Short notice: fewer than … days ahead', 'spacenerd-quote-calculator' ), help: __( 'Empty = off.', 'spacenerd-quote-calculator' ), min: 1, step: 1, allowBlank: true, value: f.rushDays, onChange: function ( v ) { set( { rushDays: v === '' ? '' : Math.max( 1, Math.round( v ) ) } ); } } ),
				h( NumberInput, { label: __( 'Short notice factor ×', 'spacenerd-quote-calculator' ), min: 0, allowBlank: true, value: f.rushFactor, onChange: function ( v ) { set( { rushFactor: v } ); } } )
			)
		);
	}

	

	/* ---------- date limits ---------- */

	function dateLimited( f ) {
		return f.minAhead !== '' || f.maxAhead !== '' || ( f.closedDays || [] ).length > 0 || !! String( f.blockedDates || '' ).trim() || !! f.icalUrl || f.minLength !== '' || f.maxLength !== '';
	}

	

	function DateLimits( p ) {
		var f = p.field, set = p.onChange;
		var range = false;
		
		var unit = f.countMode === 'days' ? __( 'days', 'spacenerd-quote-calculator' ) : __( 'nights', 'spacenerd-quote-calculator' );
		var closed = f.closedDays || [];
		// Monday first; values follow JavaScript getDay(): 0 = Sunday.
		var days = [ [ 1, __( 'Mon', 'spacenerd-quote-calculator' ) ], [ 2, __( 'Tue', 'spacenerd-quote-calculator' ) ], [ 3, __( 'Wed', 'spacenerd-quote-calculator' ) ], [ 4, __( 'Thu', 'spacenerd-quote-calculator' ) ], [ 5, __( 'Fri', 'spacenerd-quote-calculator' ) ], [ 6, __( 'Sat', 'spacenerd-quote-calculator' ) ], [ 0, __( 'Sun', 'spacenerd-quote-calculator' ) ] ];
		return h( 'div', { className: 'cb-stack' },
			h( 'div', { className: 'cb-grid2' },
				h( NumberInput, { label: __( 'Earliest: days from today', 'spacenerd-quote-calculator' ), help: __( '0 = today, 1 = tomorrow. Empty = from today.', 'spacenerd-quote-calculator' ), min: 0, step: 1, allowBlank: true, value: f.minAhead, onChange: function ( v ) { set( { minAhead: v === '' ? '' : Math.max( 0, Math.round( v ) ) } ); } } ),
				h( NumberInput, { label: __( 'Latest: days from today', 'spacenerd-quote-calculator' ), help: __( 'How far ahead visitors can book. Empty = no limit.', 'spacenerd-quote-calculator' ), min: 0, step: 1, allowBlank: true, value: f.maxAhead, onChange: function ( v ) { set( { maxAhead: v === '' ? '' : Math.max( 0, Math.round( v ) ) } ); } } )
			),
			h( C.BaseControl, { __nextHasNoMarginBottom: true, id: 'cb-closed-' + f.id, label: range ? __( 'No arrival or departure on', 'spacenerd-quote-calculator' ) : __( 'Closed on', 'spacenerd-quote-calculator' ) },
				h( 'div', { className: 'cb-weekdays' }, days.map( function ( d ) {
					var on = closed.indexOf( d[ 0 ] ) > -1;
					return h( C.Button, { key: d[ 0 ], size: 'compact', variant: on ? 'primary' : 'secondary', isPressed: on, onClick: function () {
						set( { closedDays: on ? closed.filter( function ( x ) { return x !== d[ 0 ]; } ) : closed.concat( [ d[ 0 ] ] ).sort() } );
					} }, d[ 1 ] );
				} ) )
			),
			h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Unavailable dates', 'spacenerd-quote-calculator' ), help: range ? __( 'One per line: 2026-12-25, or a period 2026-12-24..2026-12-26. A booking cannot include these dates.', 'spacenerd-quote-calculator' ) : __( 'One per line: 2026-12-25, or a period 2026-12-24..2026-12-26.', 'spacenerd-quote-calculator' ), rows: 3, placeholder: '2026-12-25', value: f.blockedDates || '', onChange: function ( v ) { set( { blockedDates: v } ); } } ),
			
			range ? h( 'div', { className: 'cb-grid2' },
				h( NumberInput, { label: __( 'Minimum length', 'spacenerd-quote-calculator' ) + ', ' + unit, min: 0, step: 1, allowBlank: true, value: f.minLength, onChange: function ( v ) { set( { minLength: v === '' ? '' : Math.max( 0, Math.round( v ) ) } ); } } ),
				h( NumberInput, { label: __( 'Maximum length', 'spacenerd-quote-calculator' ) + ', ' + unit, min: 0, step: 1, allowBlank: true, value: f.maxLength, onChange: function ( v ) { set( { maxLength: v === '' ? '' : Math.max( 0, Math.round( v ) ) } ); } } )
			) : null,
			h( 'p', { className: 'cb-hint' }, __( 'Visitors see a message when they pick a date that is not available, and the request cannot be sent with it.', 'spacenerd-quote-calculator' ) )
		);
	}

	/* ---------- type picker ---------- */

	function AddField( p ) {
		return h( C.Dropdown, {
			className: 'cb-add',
			popoverProps: { placement: 'bottom-start' },
			renderToggle: function ( t ) {
				return h( C.Button, { variant: p.primary ? 'primary' : 'tertiary', icon: 'plus', onClick: t.onToggle, 'aria-expanded': t.isOpen }, p.text || __( 'Add field', 'spacenerd-quote-calculator' ) );
			},
			renderContent: function ( t ) {
				return h( 'div', { className: 'cb-types' }, TYPES.filter( function ( ty ) { return ! keepAside( ty ) && ( ! p.inGroup || NOT_IN_GROUP.indexOf( ty.type ) < 0 ); } ).map( function ( ty ) {
					return h( 'button', { type: 'button', key: ty.type, className: 'cb-type', onClick: function () { p.onAdd( ty.type ); t.onClose(); } },
						h( 'span', { className: 'cb-ticon-wrap' }, ty.icon ), h( 'span', null, ty.label ) );
				} ) );
			}
		} );
	}

	

	/* ---------- fields tab ---------- */

	function FieldsTab( p ) {
		var config = p.config;
		var drag = useRef( null );
		var ov = useState( null ), over = ov[ 0 ], setOver = ov[ 1 ];

		function onDrop( stepId, beforeId ) {
			var id = drag.current;
			drag.current = null;
			setOver( null );
			if ( ! id || id === beforeId ) { return; }
			p.moveField( id, stepId, beforeId );
		}

		if ( ! config.fields.length ) {
			return h( 'div', { className: 'cb-empty' },
				h( 'h3', null, __( 'Build your calculator', 'spacenerd-quote-calculator' ) ),
				h( 'p', null, __( 'Start from a ready-made example or add your first field.', 'spacenerd-quote-calculator' ) ),
				h( TemplateGallery, { active: p.config.template, onApply: p.applyTemplate } ),
				h( AddField, { primary: true, text: __( 'Add first field', 'spacenerd-quote-calculator' ), onAdd: function ( type ) { p.addField( type, config.steps[ 0 ].id ); } } )
			);
		}

		var multi = config.steps.length > 1;
		return h( 'div', { className: 'cb-fields' },
			h( 'div', { className: 'cb-structure' },
				config.steps.map( function ( s, si ) {
					var list = config.fields.filter( function ( f ) { return f.step === s.id; } );
					return h( 'div', {
						key: s.id,
						className: 'cb-step' + ( p.selected === s.id ? ' is-selected' : '' ) + ( over === s.id + ':end' ? ' is-over' : '' ),
						onDragOver: function ( e ) { e.preventDefault(); if ( over === null || over.indexOf( s.id ) !== 0 ) { setOver( s.id + ':end' ); } },
						onDrop: function ( e ) { e.preventDefault(); onDrop( s.id, null ); }
					},
						multi ? h( 'div', { className: 'cb-step__head', onClick: function () { p.select( s.id ); } },
							h( 'span', { className: 'cb-step__num' }, si + 1 ),
							h( 'span', { className: 'cb-step__title' }, s.title || __( 'Untitled step', 'spacenerd-quote-calculator' ) ),
							h( 'span', { className: 'cb-step__actions' },
								h( C.Button, { icon: 'arrow-up-alt2', size: 'small', label: __( 'Move step up', 'spacenerd-quote-calculator' ), disabled: si === 0, onClick: function ( e ) { e.stopPropagation(); p.moveStep( si, -1 ); } } ),
								h( C.Button, { icon: 'arrow-down-alt2', size: 'small', label: __( 'Move step down', 'spacenerd-quote-calculator' ), disabled: si === config.steps.length - 1, onClick: function ( e ) { e.stopPropagation(); p.moveStep( si, 1 ); } } ),
								h( C.Button, { icon: 'admin-page', size: 'small', label: __( 'Duplicate step with its fields', 'spacenerd-quote-calculator' ), onClick: function ( e ) { e.stopPropagation(); p.duplicateStep( s.id ); } } ),
								h( Confirm, { icon: 'trash', label: __( 'Delete step and its fields', 'spacenerd-quote-calculator' ), onConfirm: function () { p.deleteStep( s.id ); } } )
							)
						) : null,
						h( 'ul', { className: 'cb-list' }, list.map( function ( f ) {
							var siblings = list;
							var pos = siblings.indexOf( f );
							return h( 'li', {
								key: f.id,
								className: 'cb-item' + ( p.selected === f.id ? ' is-selected' : '' ) + ( over === s.id + ':' + f.id ? ' is-over' : '' ) + ( f.conditions.enabled ? ' has-cond' : '' ),
								draggable: true,
								onDragStart: function ( e ) { drag.current = f.id; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData( 'text/plain', f.id ); } catch ( x ) {} },
								onDragEnd: function () { drag.current = null; setOver( null ); },
								onDragOver: function ( e ) { e.preventDefault(); e.stopPropagation(); setOver( s.id + ':' + f.id ); },
								onDrop: function ( e ) { e.preventDefault(); e.stopPropagation(); onDrop( s.id, f.id ); },
								onClick: function () { p.select( f.id ); }
							},
								h( 'span', { className: 'cb-item__grip', 'aria-hidden': 'true' }, h( C.Dashicon, { icon: 'menu' } ) ),
								h( 'span', { className: 'cb-ticon-wrap cb-item__icon' }, TYPE[ f.type ].icon ),
								h( 'button', { type: 'button', className: 'cb-item__label', onClick: function ( e ) { e.stopPropagation(); p.select( f.id ); } },
									h( 'span', null, f.label || TYPE[ f.type ].label ),
									f.required ? h( 'span', { className: 'cb-item__req' }, '*' ) : null
								),
								
								E.hasVar( f ) && p.usesFormulas ? h( 'code', { className: 'cb-item__key', title: __( 'Name in formulas', 'spacenerd-quote-calculator' ) }, f.key ) : null,
								h( 'span', { className: 'cb-item__move' },
									h( C.Button, { icon: 'arrow-up-alt2', size: 'small', label: __( 'Move up', 'spacenerd-quote-calculator' ), disabled: pos === 0, onClick: function ( e ) { e.stopPropagation(); p.moveField( f.id, s.id, siblings[ pos - 1 ].id ); } } ),
									h( C.Button, { icon: 'arrow-down-alt2', size: 'small', label: __( 'Move down', 'spacenerd-quote-calculator' ), disabled: pos === siblings.length - 1, onClick: function ( e ) { e.stopPropagation(); p.moveField( f.id, s.id, siblings[ pos + 2 ] ? siblings[ pos + 2 ].id : null ); } } )
								),
								
								null
							);
						} ) ),
						! list.length ? h( 'p', { className: 'cb-step__empty' }, __( 'Drop fields here or add a new one.', 'spacenerd-quote-calculator' ) ) : null,
						h( AddField, { onAdd: function ( type ) { p.addField( type, s.id ); } } )
					);
				} ),
				h( C.Button, { variant: 'secondary', icon: 'editor-ol', className: 'cb-addstep', onClick: p.addStep }, multi ? __( 'Add step', 'spacenerd-quote-calculator' ) : __( 'Split into steps', 'spacenerd-quote-calculator' ) )
			),
			h( 'div', { className: 'cb-inspector' },
				p.selectedChild ? h( FieldInspector, { key: p.selectedChild.field.id, field: p.selectedChild.field, config: scopeFor( config, p.selectedChild.group ), onChange: function ( id, patch ) { p.updateChild( p.selectedChild.group.id, id, patch ); }, onDelete: function ( id ) { p.deleteChild( p.selectedChild.group.id, id ); }, onDuplicate: function ( id ) { p.duplicateChild( p.selectedChild.group.id, id ); } } )
					: p.selectedField ? h( FieldInspector, { key: p.selectedField.id, field: p.selectedField, config: config, onChange: p.updateField, onDelete: p.deleteField, onDuplicate: p.duplicateField } )
					: p.selectedStep ? h( StepInspector, { step: p.selectedStep, config: config, onChange: p.updateStep } )
						: h( 'div', { className: 'cb-inspector__empty' }, h( C.Dashicon, { icon: 'admin-generic' } ), h( 'p', null, __( 'Select a field to edit its settings.', 'spacenerd-quote-calculator' ) ) )
			)
		);
	}

	/* ---------- other tabs ---------- */

	function Panel( p ) { return h( 'div', { className: 'cb-panel' }, p.title ? h( 'h3', { className: 'cb-panel__title' }, p.title ) : null, p.desc ? h( 'p', { className: 'cb-hint' }, p.desc ) : null, h( 'div', { className: 'cb-stack' }, p.children ) ); }

	

	function CalcTab( p ) {
		var c = p.config.calc, s = p.config.settings;
		var sells = false;
		
		function setC( patch ) { p.setGroup( 'calc', patch ); }
		function setS( patch ) { p.setGroup( 'settings', patch ); }
		var vars = fieldVars( p.config ).concat( [ 'subtotal' ] );
		return h( 'div', { className: 'cb-cols' },
			h( 'div', null,
				h( Panel, { title: __( 'Total', 'spacenerd-quote-calculator' ), desc: __( 'The total is the sum of all priced fields. Fields set to “Multiply the total” are applied automatically afterwards — don’t add them to a formula. Use a total formula only for something custom, e.g. a discount; “subtotal” holds the sum.', 'spacenerd-quote-calculator' ) },
					h( FormulaEditor, { label: __( 'Total formula (optional)', 'spacenerd-quote-calculator' ), placeholder: 'subtotal - discount', labels: fieldLabels( p.config ), value: c.totalFormula, vars: vars, onChange: function ( v ) { setC( { totalFormula: v } ); } } ),
					h( 'div', { className: 'cb-grid2' },
						h( NumberInput, { label: __( 'Minimum order amount', 'spacenerd-quote-calculator' ), help: c.taxMode === 'add' && c.taxRate > 0 ? __( 'Before tax. 0 = none', 'spacenerd-quote-calculator' ) : __( '0 = none', 'spacenerd-quote-calculator' ), value: c.minimum, onChange: function ( v ) { setC( { minimum: Math.max( 0, v ) } ); } } ),
						h( NumberInput, { label: __( 'Round total to', 'spacenerd-quote-calculator' ), help: __( 'e.g. 1, 5, 10. Rounds the amount before tax; the summary shows a “Rounding” line with the difference. 0 = off', 'spacenerd-quote-calculator' ), value: c.roundTo, onChange: function ( v ) { setC( { roundTo: Math.max( 0, v ) } ); } } )
					),
					c.minimum > 0 ? h( C.SelectControl, props( {
						label: __( 'When the total is below the minimum', 'spacenerd-quote-calculator' ),
						value: c.minimumMode || 'topup',
						options: [
							{ value: 'topup', label: __( 'Charge the minimum (adds a top-up line)', 'spacenerd-quote-calculator' ) },
							{ value: 'block', label: __( 'Do not accept the request until the minimum is reached', 'spacenerd-quote-calculator' ) }
						],
						help: ( c.minimumMode === 'block' )
							? __( 'Typical for shops and food delivery: the visitor can add more items.', 'spacenerd-quote-calculator' )
							: __( 'Typical for services: a call-out or a small job still costs at least the minimum.', 'spacenerd-quote-calculator' ),
						onChange: function ( v ) { setC( { minimumMode: v } ); }
					} ) ) : null,
					h( 'div', { className: 'cb-grid2' },
						h( NumberInput, { label: __( 'Small order fee', 'spacenerd-quote-calculator' ), help: __( 'Added when the total is below the amount on the right. 0 = none', 'spacenerd-quote-calculator' ), value: c.smallOrderFee, onChange: function ( v ) { setC( { smallOrderFee: Math.max( 0, v ) } ); } } ),
						h( NumberInput, { label: __( 'For totals under', 'spacenerd-quote-calculator' ), value: c.smallOrderBelow, onChange: function ( v ) { setC( { smallOrderBelow: Math.max( 0, v ) } ); } } )
					),
					c.smallOrderFee > 0 && c.smallOrderBelow > 0 ? h( C.TextControl, props( { label: __( 'Small order line', 'spacenerd-quote-calculator' ), value: c.smallOrderLabel || '', onChange: function ( v ) { setC( { smallOrderLabel: v } ); } } ) ) : null,
					sells
						? h( C.RangeControl, props( { label: __( 'Also show a likely price range ± %', 'spacenerd-quote-calculator' ), disabled: true, help: __( 'Off while online payment is on (Payment tab): a sale shows the exact price.', 'spacenerd-quote-calculator' ), min: 0, max: 50, value: 0, onChange: function () {} } ) )
						: h( C.RangeControl, props( { label: __( 'Also show a likely price range ± %', 'spacenerd-quote-calculator' ), help: __( 'Shown as a separate line under the exact total, e.g. “Likely range ±10%: €980 – €1,200”. 0 = off.', 'spacenerd-quote-calculator' ), min: 0, max: 50, value: c.rangePercent, onChange: function ( v ) { setC( { rangePercent: v || 0 } ); } } ) ),
					! sells && c.rangePercent > 0 ? h( C.TextControl, props( { label: __( 'Note under the range', 'spacenerd-quote-calculator' ), help: __( 'Leave empty to show no note.', 'spacenerd-quote-calculator' ), value: c.estimateNote || '', onChange: function ( v ) { setC( { estimateNote: v } ); } } ) ) : null
				),
				h( Panel, { title: __( 'Tax', 'spacenerd-quote-calculator' ) },
					h( C.SelectControl, props( { label: __( 'Tax', 'spacenerd-quote-calculator' ), value: c.taxMode, options: [
						{ value: 'none', label: __( 'No tax', 'spacenerd-quote-calculator' ) },
						{ value: 'add', label: __( 'Add tax on top', 'spacenerd-quote-calculator' ) },
						{ value: 'included', label: __( 'Prices include tax', 'spacenerd-quote-calculator' ) }
					], onChange: function ( v ) { setC( { taxMode: v } ); } } ) ),
					c.taxMode !== 'none' ? h( 'div', { className: 'cb-grid2' },
						h( C.TextControl, props( { label: __( 'Tax name', 'spacenerd-quote-calculator' ), value: c.taxLabel, onChange: function ( v ) { setC( { taxLabel: v } ); } } ) ),
						h( NumberInput, { label: __( 'Rate, %', 'spacenerd-quote-calculator' ), value: c.taxRate, onChange: function ( v ) { setC( { taxRate: Math.max( 0, v ) } ); } } )
					) : null
				),
				
				null
			),
			h( 'div', null,
				h( Panel, { title: __( 'Currency & units', 'spacenerd-quote-calculator' ) },
					h( C.ToggleControl, {
						__nextHasNoMarginBottom: true,
						label: __( 'Use global settings', 'spacenerd-quote-calculator' ),
						checked: s.useGlobal,
						onChange: function ( v ) {
							// Turning it off starts from the current global values.
							setS( v ? { useGlobal: true } : Object.assign( {}, GLOBAL, { useGlobal: false } ) );
						}
					} ),
					s.useGlobal ? h( 'p', { className: 'cb-sample' },
						( GLOBAL.currencyCode ? GLOBAL.currencyCode + ' · ' : '' ),
						h( 'strong', null, E.formatMoney( 12345.5, GLOBAL ) ),
						' · ', GLOBAL.unitSystem === 'imperial' ? __( 'Imperial', 'spacenerd-quote-calculator' ) : __( 'Metric', 'spacenerd-quote-calculator' ),
						Presets.settingsUrl ? h( Fragment, null, ' · ', h( 'a', { href: Presets.settingsUrl, target: '_blank', rel: 'noopener' }, __( 'Change global settings', 'spacenerd-quote-calculator' ) ) ) : null
					) : h( A.FormatFields, { value: s, onChange: setS } )
				)
			)
		);
	}

	/* Custom fields of the request form. */
	function ExtraFields( p ) {
		var list = p.value || [];
		function upd( i, patch ) { var l = list.slice(); l[ i ] = Object.assign( {}, l[ i ], patch ); p.onChange( l ); }
		var types = [
			{ value: 'text', label: __( 'Short text', 'spacenerd-quote-calculator' ) },
			{ value: 'textarea', label: __( 'Long text', 'spacenerd-quote-calculator' ) },
			{ value: 'select', label: __( 'Dropdown', 'spacenerd-quote-calculator' ) },
			{ value: 'checkbox', label: __( 'Checkbox', 'spacenerd-quote-calculator' ) }
		];
		return h( 'div', { className: 'cb-stack' },
			list.map( function ( x, i ) {
				return h( 'div', { className: 'cb-extra', key: x.id },
					h( 'div', { className: 'cb-extra__row' },
						h( C.TextControl, props( { label: __( 'Label', 'spacenerd-quote-calculator' ), placeholder: __( 'e.g. Company, Address, How did you find us?', 'spacenerd-quote-calculator' ), value: x.label, onChange: function ( v ) { upd( i, { label: v } ); } } ) ),
						h( C.SelectControl, props( { label: __( 'Type', 'spacenerd-quote-calculator' ), value: x.type, options: types, onChange: function ( v ) { upd( i, { type: v } ); } } ) ),
						h( 'div', { className: 'cb-extra__actions' },
							h( C.Button, { icon: 'arrow-up-alt2', size: 'small', label: __( 'Move up', 'spacenerd-quote-calculator' ), disabled: i === 0, onClick: function () { var l = list.slice(); var y = l.splice( i, 1 )[ 0 ]; l.splice( i - 1, 0, y ); p.onChange( l ); } } ),
							h( C.Button, { icon: 'arrow-down-alt2', size: 'small', label: __( 'Move down', 'spacenerd-quote-calculator' ), disabled: i === list.length - 1, onClick: function () { var l = list.slice(); var y = l.splice( i, 1 )[ 0 ]; l.splice( i + 1, 0, y ); p.onChange( l ); } } ),
							h( Confirm, { icon: 'trash', label: __( 'Delete field', 'spacenerd-quote-calculator' ), onConfirm: function () { p.onChange( list.filter( function ( _, j ) { return j !== i; } ) ); } } )
						)
					),
					x.type === 'select' ? h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Choices', 'spacenerd-quote-calculator' ), help: __( 'One per line.', 'spacenerd-quote-calculator' ), rows: 3, value: x.options, onChange: function ( v ) { upd( i, { options: v } ); } } ) : null,
					h( 'div', { className: 'cb-extra__flags' },
						h( C.CheckboxControl, { __nextHasNoMarginBottom: true, label: __( 'Required', 'spacenerd-quote-calculator' ), checked: x.required, onChange: function ( v ) { upd( i, { required: v } ); } } ),
						x.type !== 'checkbox' ? h( C.CheckboxControl, { __nextHasNoMarginBottom: true, label: __( 'Half row', 'spacenerd-quote-calculator' ), checked: x.half, onChange: function ( v ) { upd( i, { half: v } ); } } ) : null
					)
				);
			} ),
			h( 'div', null, h( C.Button, { variant: 'secondary', icon: 'plus-alt2', disabled: list.length >= 20, onClick: function () { p.onChange( list.concat( [ { id: uid( 'x' ), type: 'text', label: '', options: '', required: false, half: false } ] ) ); } }, __( 'Add form field', 'spacenerd-quote-calculator' ) ) )
		);
	}

	/* "Send me a test" for the two email templates. */
	function TestEmail( p ) {
		var ts = useState( null ), msg = ts[ 0 ], setMsg = ts[ 1 ];
		var bs = useState( false ), busy = bs[ 0 ], setBusy = bs[ 1 ];
		function send() {
			setBusy( true ); setMsg( null );
			wp.apiFetch( { path: '/snqc/v1/test-email', method: 'POST', data: { id: B.postId, which: p.which, config: p.config } } )
				/* translators: %s: email address. */
				.then( function ( r ) { setMsg( { s: 'success', t: wp.i18n.sprintf( __( 'Test email sent to %s.', 'spacenerd-quote-calculator' ), r.to ) } ); } )
				.catch( function ( e ) { setMsg( { s: 'error', t: ( e && e.message ) || __( 'The email could not be sent.', 'spacenerd-quote-calculator' ) } ); } )
				.finally( function () { setBusy( false ); } );
		}
		return h( Fragment, null,
			h( 'div', null, h( C.Button, { variant: 'secondary', isBusy: busy, disabled: busy || ! B.postId, onClick: send }, __( 'Send me a test', 'spacenerd-quote-calculator' ) ) ),
			msg ? h( C.Notice, { status: msg.s, onRemove: function () { setMsg( null ); } }, msg.t ) : null
		);
	}

	function FormTab( p ) {
		var F = p.config.form, M = p.config.email, W = p.config.whatsapp, K = p.config.hooks;
		var ss = useState( 'form' ), sec = ss[ 0 ], setSec = ss[ 1 ];
		function setF( patch ) { p.setGroup( 'form', patch ); }
		function setM( patch ) { p.setGroup( 'email', patch ); }
		function setW( patch ) { p.setGroup( 'whatsapp', patch ); }
		function setK( patch ) { p.setGroup( 'hooks', patch ); }
		function setCF( k, patch ) { var fl = Object.assign( {}, F.fields ); fl[ k ] = Object.assign( {}, fl[ k ], patch ); setF( { fields: fl } ); }
		var names = { name: __( 'Name', 'spacenerd-quote-calculator' ), email: __( 'Email', 'spacenerd-quote-calculator' ), phone: __( 'Phone', 'spacenerd-quote-calculator' ), message: __( 'Message', 'spacenerd-quote-calculator' ) };
		var redirectOk = ! F.redirectUrl || /^https?:\/\/\S+$/i.test( F.redirectUrl );
		var placeholders = __( 'You can use: {name} customer name, {total} total, {number} request number, {calculator} calculator name, {site} site name, {date} today’s date.', 'spacenerd-quote-calculator' );
		// The tab is long: its panels are shown one group at a time.
		var panels = [
				h( Panel, { title: __( 'Request form', 'spacenerd-quote-calculator' ), desc: __( 'Shown as the last step. Requests are saved under Quote Calculator → Requests.', 'spacenerd-quote-calculator' ) },
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Collect requests', 'spacenerd-quote-calculator' ), checked: F.enabled, onChange: function ( v ) { setF( { enabled: v } ); } } ),
					F.enabled ? h( Fragment, null,
						h( C.TextControl, props( { label: __( 'Form title', 'spacenerd-quote-calculator' ), value: F.title, onChange: function ( v ) { setF( { title: v } ); } } ) ),
						h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Intro text', 'spacenerd-quote-calculator' ), rows: 2, value: F.intro, onChange: function ( v ) { setF( { intro: v } ); } } ),
						h( 'div', { className: 'cb-contact' }, [ 'name', 'email', 'phone', 'message' ].map( function ( k ) {
							var cf = F.fields[ k ];
							return h( 'div', { className: 'cb-contact__row' + ( cf.show ? '' : ' is-off' ), key: k },
								h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: names[ k ], checked: cf.show, onChange: function ( v ) { setCF( k, { show: v } ); } } ),
								cf.show ? h( C.TextControl, props( { label: __( 'Label', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, value: cf.label, onChange: function ( v ) { setCF( k, { label: v } ); } } ) ) : h( 'span' ),
								cf.show ? h( C.CheckboxControl, { __nextHasNoMarginBottom: true, label: __( 'Required', 'spacenerd-quote-calculator' ), checked: cf.required, onChange: function ( v ) { setCF( k, { required: v } ); } } ) : h( 'span' )
							);
						} ) ),
						h( C.BaseControl, { __nextHasNoMarginBottom: true, id: 'cb-extra', label: __( 'Your own form fields', 'spacenerd-quote-calculator' ), help: __( 'Shown after the fields above. Their answers appear in the request, emails, CSV export and webhook.', 'spacenerd-quote-calculator' ) },
							h( ExtraFields, { value: F.extra, onChange: function ( l ) { setF( { extra: l } ); } } )
						),
						h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Consent checkbox', 'spacenerd-quote-calculator' ), checked: F.consent, onChange: function ( v ) { setF( { consent: v } ); } } ),
						F.consent ? h( C.TextareaControl, {
							__nextHasNoMarginBottom: true, label: __( 'Consent text', 'spacenerd-quote-calculator' ), rows: 2, value: F.consentText,
							help: __( 'A link is allowed, for example:', 'spacenerd-quote-calculator' ) + ' I agree to the <a href="' + ( B.privacyUrl || '/privacy-policy/' ) + '" target="_blank">privacy policy</a>.',
							onChange: function ( v ) { setF( { consentText: v } ); }
						} ) : null,
						h( C.TextControl, props( { label: __( 'Submit button', 'spacenerd-quote-calculator' ), value: F.buttonText, onChange: function ( v ) { setF( { buttonText: v } ); } } ) ),
						h( C.TextControl, props( { label: __( 'Success title', 'spacenerd-quote-calculator' ), value: F.successTitle, onChange: function ( v ) { setF( { successTitle: v } ); } } ) ),
						h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Success message', 'spacenerd-quote-calculator' ), rows: 2, value: F.successMessage, onChange: function ( v ) { setF( { successMessage: v } ); } } ),
						h( C.TextControl, props( {
							label: __( 'Thank-you page (optional)', 'spacenerd-quote-calculator' ), type: 'url', placeholder: 'https://' + ( B.siteDomain || 'example.com' ) + '/thank-you/',
							help: redirectOk ? __( 'After sending, visitors go to this page instead of seeing the success message — useful for conversion tracking in ads and analytics.', 'spacenerd-quote-calculator' ) : __( 'Enter a full address starting with https://', 'spacenerd-quote-calculator' ),
							className: redirectOk ? '' : 'has-error',
							value: F.redirectUrl, onChange: function ( v ) { setF( { redirectUrl: v.trim() } ); }
						} ) )
					) : null
				),
				F.enabled ? h( Panel, { title: __( 'Sender', 'spacenerd-quote-calculator' ) },
					h( 'div', { className: 'cb-grid2' },
						h( C.TextControl, props( { label: __( 'Sender name', 'spacenerd-quote-calculator' ), placeholder: B.siteName, value: M.fromName, onChange: function ( v ) { setM( { fromName: v } ); } } ) ),
						h( C.TextControl, props( { label: __( 'Sender email', 'spacenerd-quote-calculator' ), type: 'email', placeholder: 'info@' + B.siteDomain, value: M.fromEmail, onChange: function ( v ) { setM( { fromEmail: v.trim() } ); } } ) )
					),
					h( 'p', { className: 'cb-hint' }, __( 'Use an address on your own domain, e.g. info@', 'spacenerd-quote-calculator' ) + B.siteDomain + '. ' + __( 'Free addresses like Gmail and the default wordpress@ address often end up in spam. An SMTP plugin with SPF and DKIM set up for your domain helps most.', 'spacenerd-quote-calculator' ) ),
					M.fromEmail && B.siteDomain && M.fromEmail.split( '@' )[ 1 ] && M.fromEmail.split( '@' )[ 1 ].toLowerCase().replace( /^www\./, '' ) !== B.siteDomain
						? h( C.Notice, { status: 'warning', isDismissible: false }, __( 'This address is not on your site domain. Mail providers may treat it as spoofed unless the domain allows your server to send for it (SPF/DKIM).', 'spacenerd-quote-calculator' ) )
						: null,
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Show the logo at the top of emails', 'spacenerd-quote-calculator' ), help: __( 'The logo from Appearance → PDF estimate.', 'spacenerd-quote-calculator' ), checked: M.showLogo !== false, onChange: function ( v ) { setM( { showLogo: v } ); } } )
				) : null,
				F.enabled ? h( Panel, { title: __( 'Email to you', 'spacenerd-quote-calculator' ), desc: placeholders },
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Email me about new requests', 'spacenerd-quote-calculator' ), checked: M.adminEnabled, onChange: function ( v ) { setM( { adminEnabled: v } ); } } ),
					M.adminEnabled ? h( Fragment, null,
						h( C.TextControl, props( { label: __( 'Send to', 'spacenerd-quote-calculator' ), help: __( 'Comma-separated. Empty = site admin email.', 'spacenerd-quote-calculator' ), placeholder: B.adminEmail, value: M.to, onChange: function ( v ) { setM( { to: v } ); } } ) ),
						h( C.TextControl, props( { label: __( 'Subject', 'spacenerd-quote-calculator' ), value: M.subject, onChange: function ( v ) { setM( { subject: v } ); } } ) ),
						h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Text above the request (optional)', 'spacenerd-quote-calculator' ), rows: 2, value: M.adminIntro, onChange: function ( v ) { setM( { adminIntro: v } ); } } ),
						h( TestEmail, { which: 'admin', config: p.config } )
					) : null
				) : null,
				F.enabled ? h( Panel, { title: __( 'Email to the customer', 'spacenerd-quote-calculator' ), desc: __( 'A copy of the estimate, sent right after the request.', 'spacenerd-quote-calculator' ) },
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Send the estimate to the customer', 'spacenerd-quote-calculator' ), checked: M.customerEnabled, onChange: function ( v ) { setM( { customerEnabled: v } ); } } ),
					M.customerEnabled && ! F.fields.email.show ? h( C.Notice, { status: 'warning', isDismissible: false }, __( 'The Email field is turned off in the form, so there is no address to send the copy to.', 'spacenerd-quote-calculator' ) ) : null,
					M.customerEnabled ? h( Fragment, null,
						h( C.TextControl, props( { label: __( 'Subject', 'spacenerd-quote-calculator' ), value: M.customerSubject, onChange: function ( v ) { setM( { customerSubject: v } ); } } ) ),
						h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Text above the estimate', 'spacenerd-quote-calculator' ), rows: 3, value: M.customerIntro, onChange: function ( v ) { setM( { customerIntro: v } ); } } ),
						h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Include the estimate table', 'spacenerd-quote-calculator' ), checked: M.customerSummary !== false, onChange: function ( v ) { setM( { customerSummary: v } ); } } ),
						
						h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Text below the estimate (optional)', 'spacenerd-quote-calculator' ), help: __( 'Next steps, opening hours, a signature. The customer’s own name is never inserted here, so the form cannot be used to send messages to strangers.', 'spacenerd-quote-calculator' ), rows: 3, value: M.customerOutro, onChange: function ( v ) { setM( { customerOutro: v } ); } } ),
						h( TestEmail, { which: 'customer', config: p.config } )
					) : null
				) : null,
				F.enabled ? h( Panel, { title: __( 'Reply template', 'spacenerd-quote-calculator' ), desc: __( 'The starting text when you answer a request from Quote Calculator → Requests. You can edit it before each send.', 'spacenerd-quote-calculator' ) },
					h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Message', 'spacenerd-quote-calculator' ), help: placeholders, rows: 5, value: M.replyText, onChange: function ( v ) { setM( { replyText: v } ); } } )
				) : null,
				h( Panel, { title: __( 'WhatsApp', 'spacenerd-quote-calculator' ), desc: __( 'Adds a button under the estimate. It opens WhatsApp with a message that already contains the chosen options and the total, addressed to your number.', 'spacenerd-quote-calculator' ) },
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Show WhatsApp button', 'spacenerd-quote-calculator' ), checked: W.enabled, onChange: function ( v ) { setW( { enabled: v } ); } } ),
					W.enabled ? h( Fragment, null,
						h( C.TextControl, props( {
							label: __( 'Your WhatsApp number', 'spacenerd-quote-calculator' ), type: 'tel', placeholder: '15551234567',
							help: __( 'International format with country code, digits only — no +, spaces or leading zeros.', 'spacenerd-quote-calculator' ),
							className: W.number && ! /^[1-9]\d{6,14}$/.test( W.number.replace( /\D/g, '' ) ) ? 'has-error' : '',
							value: W.number, onChange: function ( v ) { setW( { number: v.replace( /[^\d]/g, '' ) } ); }
						} ) ),
						h( C.TextControl, props( { label: __( 'Button text', 'spacenerd-quote-calculator' ), value: W.buttonText, onChange: function ( v ) { setW( { buttonText: v } ); } } ) ),
						h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'First line of the message', 'spacenerd-quote-calculator' ), help: __( 'The options and the total are added below it automatically. Visitors can edit the message before sending.', 'spacenerd-quote-calculator' ), rows: 2, value: W.intro, onChange: function ( v ) { setW( { intro: v } ); } } )
					) : null
				),
				
				null
		];
		var groups = [
			{ id: 'form', label: __( 'Request form', 'spacenerd-quote-calculator' ), icon: 'feedback', from: 0, to: 1, state: F.enabled ? __( 'On', 'spacenerd-quote-calculator' ) : __( 'Off', 'spacenerd-quote-calculator' ), on: F.enabled },
			{ id: 'emails', label: __( 'Emails', 'spacenerd-quote-calculator' ), icon: 'email-alt', from: 1, to: 5, needsForm: true },
			{ id: 'more', label: moreLabel(), icon: 'share', from: 5, to: 7, state: W.enabled || K.webhookUrl ? __( 'On', 'spacenerd-quote-calculator' ) : '', on: W.enabled || !! K.webhookUrl }
		];
		var cur = groups.filter( function ( g ) { return g.id === sec; } )[ 0 ] || groups[ 0 ];
		return h( 'div', { className: 'cb-sub' },
			h( C.NavigableMenu, { className: 'cb-sub__nav', orientation: 'vertical', 'aria-label': __( 'Form & email sections', 'spacenerd-quote-calculator' ) }, groups.map( function ( g ) {
				return h( C.Button, { key: g.id, icon: g.icon, className: 'cb-sub__item' + ( g.id === cur.id ? ' is-active' : '' ), 'aria-current': g.id === cur.id ? 'true' : undefined, onClick: function () { setSec( g.id ); } },
					h( 'span', { className: 'cb-sub__label' }, g.label ),
					g.state ? h( 'span', { className: 'cb-sub__state' + ( g.on ? ' is-on' : '' ) }, g.state ) : null
				);
			} ) ),
			h( 'div', { className: 'cb-sub__main' },
				cur.needsForm && ! F.enabled
					? h( 'div', { className: 'cb-panel' }, h( 'p', { className: 'cb-hint' }, __( 'Turn on “Collect requests” under Request form first.', 'spacenerd-quote-calculator' ) ) )
					: h.apply( null, [ Fragment, null ].concat( panels.slice( cur.from, cur.to ) ) )
			)
		);
	}


	

	

	/* ---------- appearance ---------- */

	function Colors( p ) {
		return h( 'div', { className: 'cb-colors' }, p.items.map( function ( c ) {
			return h( ColorField, { key: c[ 0 ], label: c[ 1 ], value: p.design[ c[ 0 ] ], onChange: function ( v ) { var o = {}; o[ c[ 0 ] ] = v; p.set( o ); } } );
		} ) );
	}

	/** Optional size: empty means "use the default", reset clears it. */
	function Size( p ) {
		var v = p.value;
		return h( C.RangeControl, props( {
			label: p.label, help: p.help, min: p.min, max: p.max,
			value: v === '' || v === null || v === undefined ? undefined : v,
			initialPosition: p.fallback,
			allowReset: true,
			resetFallbackValue: undefined,
			onChange: function ( x ) { p.onChange( x === undefined || x === null ? '' : x ); }
		} ) );
	}

	/*
	 * Ready-made looks. A style is only a set of the Appearance options below, so every colour and
	 * size stays editable after one is applied. Unlisted options go back to their defaults.
	 */
	var STYLE_BASE = { radius: 14, gap: 20, btnStyle: 'filled', btnCase: 'normal', btnWidth: 'auto', btnRadius: '', btnHeight: '', fieldRadius: '', fieldHeight: '', headingWeight: '', summaryEdge: 'zigzag', summaryShadow: 'soft' };
	var STYLE_COLORS = [ 'accent', 'accentText', 'text', 'muted', 'background', 'surface', 'border', 'danger', 'btnBg', 'btnText', 'btnHover', 'fieldBg', 'fieldText', 'fieldBorder', 'selectedBg', 'summaryBg', 'summaryText', 'totalColor' ];
	var STYLES = [
		{ id: 'classic', name: __( 'Classic', 'spacenerd-quote-calculator' ), text: __( 'Blue accent, receipt-style estimate', 'spacenerd-quote-calculator' ), set: {} },
		{ id: 'minimal', name: __( 'Minimal', 'spacenerd-quote-calculator' ), text: __( 'Black and white, straight lines', 'spacenerd-quote-calculator' ), set: { accent: '#111827', accentText: '#ffffff', text: '#111827', border: '#e5e7eb', selectedBg: '#f3f4f6', totalColor: '#111827', radius: 6, btnRadius: 6, fieldRadius: 6, summaryEdge: 'straight', summaryShadow: 'none' } },
		{ id: 'soft', name: __( 'Soft', 'spacenerd-quote-calculator' ), text: __( 'Rounded shapes, gentle violet', 'spacenerd-quote-calculator' ), set: { accent: '#6d4aff', accentText: '#ffffff', selectedBg: '#f3efff', summaryBg: '#f7f5ff', border: '#e4defa', radius: 22, gap: 24, btnRadius: 40, fieldRadius: 16, summaryEdge: 'straight' } },
		{ id: 'fresh', name: __( 'Fresh', 'spacenerd-quote-calculator' ), text: __( 'Calm green, pill buttons', 'spacenerd-quote-calculator' ), set: { accent: '#0f7a5c', accentText: '#ffffff', selectedBg: '#e8f5f0', summaryBg: '#f1f8f5', border: '#d5e6df', radius: 12, btnRadius: 40 } },
		{ id: 'bold', name: __( 'Bold', 'spacenerd-quote-calculator' ), text: __( 'Strong contrast, capital buttons', 'spacenerd-quote-calculator' ), set: { accent: '#e0440e', accentText: '#ffffff', text: '#111111', border: '#111111', selectedBg: '#fff1ea', summaryBg: '#111111', summaryText: '#ffffff', totalColor: '#ff9d73', radius: 4, btnRadius: 4, fieldRadius: 4, btnCase: 'upper', btnHeight: 54, headingWeight: 800, summaryEdge: 'straight', summaryShadow: 'none' } },
		{ id: 'midnight', name: __( 'Midnight', 'spacenerd-quote-calculator' ), text: __( 'Dark background, bright accent', 'spacenerd-quote-calculator' ), set: { accent: '#38bdf8', accentText: '#0b1220', text: '#f1f5f9', muted: '#a3b1c6', background: '#0f172a', surface: '#1e293b', border: '#334155', danger: '#fca5a5', fieldBg: '#0f172a', fieldText: '#f1f5f9', fieldBorder: '#475569', selectedBg: '#12324a', summaryBg: '#1e293b', summaryText: '#f1f5f9', totalColor: '#38bdf8', summaryEdge: 'straight', summaryShadow: 'none' } }
	];

	function styleValues( st ) {
		var out = Object.assign( {}, STYLE_BASE );
		STYLE_COLORS.forEach( function ( k ) { out[ k ] = ''; } );
		return Object.assign( out, st.set );
	}

	function StylePicker( p ) {
		var G = p.design;
		return h( 'div', { className: 'cb-styles', role: 'group', 'aria-label': __( 'Style', 'spacenerd-quote-calculator' ) }, STYLES.map( function ( st ) {
			var v = styleValues( st );
			var active = Object.keys( v ).every( function ( k ) { return String( G[ k ] === undefined ? '' : G[ k ] ).toLowerCase() === String( v[ k ] ).toLowerCase(); } );
			var accent = v.accent || '#2747b8';
			return h( 'button', { key: st.id, type: 'button', className: 'cb-style' + ( active ? ' is-active' : '' ), 'aria-pressed': active ? 'true' : 'false', onClick: function () { p.onPick( v ); } },
				h( 'span', { className: 'cb-style__swatch', 'aria-hidden': 'true', style: { background: v.background || '#ffffff', borderColor: v.border || '#d6dae3', borderRadius: Math.min( 12, v.radius ) + 'px' } },
					h( 'span', { className: 'cb-style__line', style: { background: v.text || '#1d2433' } } ),
					h( 'span', { className: 'cb-style__option', style: { background: v.selectedBg || '#eef1fb', borderColor: accent, borderRadius: Math.min( 8, v.fieldRadius === '' ? v.radius * 0.6 : v.fieldRadius ) + 'px' } } ),
					h( 'span', { className: 'cb-style__btn', style: { background: accent, borderRadius: Math.min( 10, v.btnRadius === '' ? v.radius * 0.6 : v.btnRadius ) + 'px' } } )
				),
				h( 'span', { className: 'cb-style__name' }, st.name ),
				h( 'span', { className: 'cb-style__text' }, st.text )
			);
		} ) );
	}

	var LAYOUTS = [
		{ id: 'side', name: __( 'Estimate on the right', 'spacenerd-quote-calculator' ), text: __( 'Fields on the left, the estimate stays in view beside them.', 'spacenerd-quote-calculator' ) },
		{ id: 'left', name: __( 'Estimate on the left', 'spacenerd-quote-calculator' ), text: __( 'The same, mirrored.', 'spacenerd-quote-calculator' ) },
		{ id: 'split', name: __( 'Split card', 'spacenerd-quote-calculator' ), text: __( 'One panel in two halves: fields and a tinted estimate.', 'spacenerd-quote-calculator' ) },
		{ id: 'bottom', name: __( 'Estimate below', 'spacenerd-quote-calculator' ), text: __( 'Full-width fields, the estimate under them.', 'spacenerd-quote-calculator' ) },
		{ id: 'center', name: __( 'Centered column', 'spacenerd-quote-calculator' ), text: __( 'A narrow column in the middle, good for landing pages.', 'spacenerd-quote-calculator' ) }
	];

	function LayoutPicker( p ) {
		return h( 'div', { className: 'cb-styles cb-layouts', role: 'group', 'aria-label': __( 'Layout', 'spacenerd-quote-calculator' ) }, LAYOUTS.map( function ( l ) {
			var active = ( p.value || 'side' ) === l.id;
			return h( 'button', { key: l.id, type: 'button', className: 'cb-style' + ( active ? ' is-active' : '' ), 'aria-pressed': active ? 'true' : 'false', onClick: function () { p.onPick( l.id ); } },
				h( 'span', { className: 'cb-layout cb-layout--' + l.id, 'aria-hidden': 'true' },
					h( 'span', { className: 'cb-layout__fields' }, h( 'i' ), h( 'i' ), h( 'i' ) ),
					h( 'span', { className: 'cb-layout__sum' } )
				),
				h( 'span', { className: 'cb-style__name' }, l.name ),
				h( 'span', { className: 'cb-style__text' }, l.text )
			);
		} ) );
	}

	function LookTab( p ) {
		var D = p.config.display, G = p.config.design, P = p.config.pdf;
		function setD( patch ) { p.setGroup( 'display', patch ); }
		function setG( patch ) { p.setGroup( 'design', patch ); }
		function setP( patch ) { p.setGroup( 'pdf', patch ); }
		var fonts = [ { value: '', label: __( 'Theme font (inherit)', 'spacenerd-quote-calculator' ) } ].concat( B.fonts || [] );

		return h( 'div', { className: 'cb-look' },
			h( 'div', { className: 'cb-look__settings' },
				h( 'div', { className: 'cb-look__styles' },
					h( 'h3', { className: 'cb-panel__title' }, __( 'Style', 'spacenerd-quote-calculator' ) ),
					h( 'p', { className: 'cb-hint' }, __( 'Pick a ready-made look, then fine-tune any color or size below. Fonts always come from your theme unless you choose one.', 'spacenerd-quote-calculator' ) ),
					h( StylePicker, { design: G, onPick: setG } )
				),
				h( 'div', { className: 'cb-look__styles' },
					h( 'h3', { className: 'cb-panel__title' }, __( 'Layout', 'spacenerd-quote-calculator' ) ),
					h( 'p', { className: 'cb-hint' }, __( 'Where the estimate sits. On phones every layout becomes one column with the total in a bar at the bottom.', 'spacenerd-quote-calculator' ) ),
					h( LayoutPicker, { value: D.layout, onPick: function ( v ) { setD( { layout: v } ); } } )
				),
				h( C.PanelBody, { title: __( 'Colors', 'spacenerd-quote-calculator' ), initialOpen: false },
					h( 'p', { className: 'cb-hint' }, __( 'Empty colors use the defaults. Button, field and summary colors follow these unless set below.', 'spacenerd-quote-calculator' ) ),
					h( Colors, { design: G, set: setG, items: [
						[ 'accent', __( 'Accent', 'spacenerd-quote-calculator' ) ],
						[ 'accentText', __( 'Text on accent', 'spacenerd-quote-calculator' ) ],
						[ 'text', __( 'Text', 'spacenerd-quote-calculator' ) ],
						[ 'muted', __( 'Secondary text', 'spacenerd-quote-calculator' ) ],
						[ 'background', __( 'Calculator background', 'spacenerd-quote-calculator' ) ],
						[ 'surface', __( 'Cards background', 'spacenerd-quote-calculator' ) ],
						[ 'border', __( 'Borders', 'spacenerd-quote-calculator' ) ],
						[ 'danger', __( 'Errors', 'spacenerd-quote-calculator' ) ]
					] } )
				),
				h( C.PanelBody, { title: __( 'Buttons', 'spacenerd-quote-calculator' ), initialOpen: false },
					h( 'div', { className: 'cb-grid2' },
						h( C.SelectControl, props( { label: __( 'Style', 'spacenerd-quote-calculator' ), value: G.btnStyle, options: [ { value: 'filled', label: __( 'Filled', 'spacenerd-quote-calculator' ) }, { value: 'outline', label: __( 'Outline', 'spacenerd-quote-calculator' ) } ], onChange: function ( v ) { setG( { btnStyle: v } ); } } ) ),
						h( C.SelectControl, props( { label: __( 'Letter case', 'spacenerd-quote-calculator' ), value: G.btnCase, options: [ { value: 'normal', label: __( 'As typed', 'spacenerd-quote-calculator' ) }, { value: 'upper', label: __( 'UPPERCASE', 'spacenerd-quote-calculator' ) } ], onChange: function ( v ) { setG( { btnCase: v } ); } } ) )
					),
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Stretch navigation buttons to full width', 'spacenerd-quote-calculator' ), checked: G.btnWidth === 'full', onChange: function ( v ) { setG( { btnWidth: v ? 'full' : 'auto' } ); } } ),
					h( Colors, { design: G, set: setG, items: [
						[ 'btnBg', __( 'Button color', 'spacenerd-quote-calculator' ) ],
						[ 'btnText', __( 'Button text', 'spacenerd-quote-calculator' ) ],
						[ 'btnHover', __( 'Button hover', 'spacenerd-quote-calculator' ) ]
					] } ),
					h( Size, { label: __( 'Height, px', 'spacenerd-quote-calculator' ), min: 32, max: 72, fallback: 48, value: G.btnHeight, onChange: function ( v ) { setG( { btnHeight: v } ); } } ),
					h( Size, { label: __( 'Corner radius, px', 'spacenerd-quote-calculator' ), help: __( 'Empty = follows the general corner radius.', 'spacenerd-quote-calculator' ), min: 0, max: 40, fallback: Math.round( G.radius * 0.6 ), value: G.btnRadius, onChange: function ( v ) { setG( { btnRadius: v } ); } } )
				),
				h( C.PanelBody, { title: __( 'Fields and options', 'spacenerd-quote-calculator' ), initialOpen: false },
					h( Colors, { design: G, set: setG, items: [
						[ 'fieldBg', __( 'Field background', 'spacenerd-quote-calculator' ) ],
						[ 'fieldText', __( 'Field text', 'spacenerd-quote-calculator' ) ],
						[ 'fieldBorder', __( 'Field border', 'spacenerd-quote-calculator' ) ],
						[ 'selectedBg', __( 'Selected option background', 'spacenerd-quote-calculator' ) ]
					] } ),
					h( Size, { label: __( 'Height, px', 'spacenerd-quote-calculator' ), min: 32, max: 72, fallback: 46, value: G.fieldHeight, onChange: function ( v ) { setG( { fieldHeight: v } ); } } ),
					h( Size, { label: __( 'Corner radius, px', 'spacenerd-quote-calculator' ), help: __( 'Empty = follows the general corner radius.', 'spacenerd-quote-calculator' ), min: 0, max: 40, fallback: Math.round( G.radius * 0.6 ), value: G.fieldRadius, onChange: function ( v ) { setG( { fieldRadius: v } ); } } )
				),
				h( C.PanelBody, { title: __( 'Summary', 'spacenerd-quote-calculator' ), initialOpen: false },
					h( 'div', { className: 'cb-grid2' },
						h( C.SelectControl, props( { label: __( 'Bottom edge', 'spacenerd-quote-calculator' ), value: G.summaryEdge, options: [ { value: 'zigzag', label: __( 'Receipt edge', 'spacenerd-quote-calculator' ) }, { value: 'straight', label: __( 'Straight', 'spacenerd-quote-calculator' ) } ], onChange: function ( v ) { setG( { summaryEdge: v } ); } } ) ),
						h( C.SelectControl, props( { label: __( 'Shadow', 'spacenerd-quote-calculator' ), value: G.summaryShadow, options: [ { value: 'soft', label: __( 'Soft shadow', 'spacenerd-quote-calculator' ) }, { value: 'none', label: __( 'Thin outline', 'spacenerd-quote-calculator' ) } ], onChange: function ( v ) { setG( { summaryShadow: v } ); } } ) )
					),
					h( Colors, { design: G, set: setG, items: [
						[ 'summaryBg', __( 'Summary background', 'spacenerd-quote-calculator' ) ],
						[ 'summaryText', __( 'Summary text', 'spacenerd-quote-calculator' ) ],
						[ 'totalColor', __( 'Total amount', 'spacenerd-quote-calculator' ) ]
					] } )
				),
				h( C.PanelBody, { title: __( 'Typography and spacing', 'spacenerd-quote-calculator' ), initialOpen: false },
					h( C.SelectControl, props( { label: __( 'Font', 'spacenerd-quote-calculator' ), value: G.fontFamily, options: fonts, onChange: function ( v ) { setG( { fontFamily: v } ); } } ) ),
					h( Size, { label: __( 'Base font size, px', 'spacenerd-quote-calculator' ), help: __( 'Empty = 16 px.', 'spacenerd-quote-calculator' ), min: 12, max: 24, fallback: 16, value: G.fontSize, onChange: function ( v ) { setG( { fontSize: v } ); } } ),
					h( C.SelectControl, props( { label: __( 'Heading weight', 'spacenerd-quote-calculator' ), value: String( G.headingWeight || '' ), options: [
						{ value: '', label: __( 'Default (semi-bold)', 'spacenerd-quote-calculator' ) },
						{ value: '400', label: __( 'Regular', 'spacenerd-quote-calculator' ) }, { value: '500', label: __( 'Medium', 'spacenerd-quote-calculator' ) },
						{ value: '700', label: __( 'Bold', 'spacenerd-quote-calculator' ) }, { value: '800', label: __( 'Extra bold', 'spacenerd-quote-calculator' ) }
					], onChange: function ( v ) { setG( { headingWeight: v === '' ? '' : parseInt( v, 10 ) } ); } } ) ),
					h( C.RangeControl, props( { label: __( 'Corner radius, px', 'spacenerd-quote-calculator' ), min: 0, max: 40, value: G.radius, onChange: function ( v ) { setG( { radius: v === undefined ? 14 : v } ); }, allowReset: true, resetFallbackValue: 14 } ) ),
					h( C.RangeControl, props( { label: __( 'Spacing, px', 'spacenerd-quote-calculator' ), help: __( 'Space between fields and inside cards.', 'spacenerd-quote-calculator' ), min: 8, max: 48, value: G.gap, onChange: function ( v ) { setG( { gap: v === undefined ? 20 : v } ); }, allowReset: true, resetFallbackValue: 20 } ) ),
					h( Size, { label: __( 'Gap between fields and summary, px', 'spacenerd-quote-calculator' ), help: __( 'When the summary sits beside the fields. Empty = 2.4 × spacing.', 'spacenerd-quote-calculator' ), min: 16, max: 160, fallback: Math.round( ( G.gap || 20 ) * 2.4 ), value: G.columnGap, onChange: function ( v ) { setG( { columnGap: v } ); } } )
				),
				h( C.PanelBody, { title: __( 'Summary and texts', 'spacenerd-quote-calculator' ), initialOpen: false },
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Show line-by-line breakdown', 'spacenerd-quote-calculator' ), checked: D.showBreakdown, onChange: function ( v ) { setD( { showBreakdown: v } ); } } ),
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Show option prices', 'spacenerd-quote-calculator' ), checked: D.showOptionPrices, onChange: function ( v ) { setD( { showOptionPrices: v } ); } } ),
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Remember answers on the visitor’s device', 'spacenerd-quote-calculator' ), help: __( 'A visitor who leaves and comes back continues where they stopped. Only the calculator answers are kept in the browser (for 30 days), never contact details.', 'spacenerd-quote-calculator' ), checked: D.saveProgress, onChange: function ( v ) { setD( { saveProgress: v } ); } } ),
					h( 'div', { className: 'cb-grid2' },
						h( C.TextControl, props( { label: __( 'Summary title', 'spacenerd-quote-calculator' ), value: D.summaryTitle, onChange: function ( v ) { setD( { summaryTitle: v } ); } } ) ),
						h( C.TextControl, props( { label: __( 'Total label', 'spacenerd-quote-calculator' ), value: D.totalLabel, onChange: function ( v ) { setD( { totalLabel: v } ); } } ) ),
						h( C.TextControl, props( { label: __( 'Subtotal label', 'spacenerd-quote-calculator' ), value: D.subtotalLabel, onChange: function ( v ) { setD( { subtotalLabel: v } ); } } ) ),
						h( C.TextControl, props( { label: __( 'Request button', 'spacenerd-quote-calculator' ), value: D.ctaText, onChange: function ( v ) { setD( { ctaText: v } ); } } ) ),
						h( C.TextControl, props( { label: __( 'Next button', 'spacenerd-quote-calculator' ), value: D.nextText, onChange: function ( v ) { setD( { nextText: v } ); } } ) ),
						h( C.TextControl, props( { label: __( 'Back button', 'spacenerd-quote-calculator' ), value: D.backText, onChange: function ( v ) { setD( { backText: v } ); } } ) )
					),
					h( C.TextControl, props( { label: __( 'Minimum order line', 'spacenerd-quote-calculator' ), help: __( 'Shown as a line with the difference when the total is below the minimum order amount.', 'spacenerd-quote-calculator' ), value: D.minimumNote, onChange: function ( v ) { setD( { minimumNote: v } ); } } ) ),
					h( 'div', { className: 'cb-grid2' },
						h( C.TextControl, props( { label: __( '“From” word', 'spacenerd-quote-calculator' ), help: __( 'Before amounts that can still rise: “from €120”.', 'spacenerd-quote-calculator' ), value: D.fromLabel || '', onChange: function ( v ) { setD( { fromLabel: v } ); } } ) ),
						h( C.TextControl, props( { label: __( '“To be confirmed” label', 'spacenerd-quote-calculator' ), value: D.tbdLabel || '', onChange: function ( v ) { setD( { tbdLabel: v } ); } } ) )
					),
					h( C.TextControl, props( { label: __( 'Note under the total', 'spacenerd-quote-calculator' ), help: __( 'Shown when something is still to be confirmed.', 'spacenerd-quote-calculator' ), value: D.tbdNote || '', onChange: function ( v ) { setD( { tbdNote: v } ); } } ) )
				
				),
				h( C.PanelBody, { title: businessTitle(), initialOpen: false },
					
					h( C.TextControl, props( { label: __( 'Company name & details', 'spacenerd-quote-calculator' ), value: P.company, onChange: function ( v ) { setP( { company: v } ); } } ) ),
					h( C.BaseControl, { __nextHasNoMarginBottom: true, label: __( 'Logo', 'spacenerd-quote-calculator' ), help: __( 'PNG or JPG. Also shown at the top of emails.', 'spacenerd-quote-calculator' ), id: 'cb-logo' }, h( ImagePicker, { id: P.logoId, url: P.logoUrl, onChange: function ( id, url ) { setP( { logoId: id, logoUrl: url } ); } } ) ),
					h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Footer note', 'spacenerd-quote-calculator' ), help: __( 'Validity, terms, contacts. Also added to the customer email.', 'spacenerd-quote-calculator' ), rows: 3, value: P.footer, onChange: function ( v ) { setP( { footer: v } ); } } ),
					
					null
				),
				h( C.PanelBody, { title: __( 'Custom CSS', 'spacenerd-quote-calculator' ), initialOpen: false },
					h( 'p', { className: 'cb-hint' }, __( 'The calculator is isolated from the theme, so theme CSS does not reach it. Rules here are added inside the calculator after its own styles. Class names start with .crm-, for example .crm-btn--primary, .crm-field, .crm-summary, .crm-total.', 'spacenerd-quote-calculator' ) ),
					h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'CSS', 'spacenerd-quote-calculator' ), hideLabelFromVision: true, className: 'cb-code', rows: 10, spellCheck: false, placeholder: '.crm-btn--primary { letter-spacing: .02em; }', value: G.customCss || '', onChange: function ( v ) { setG( { customCss: v } ); } } ),
					h( 'p', { className: 'cb-hint' }, __( 'Developers: the filters snqc_front_css (all calculators) and snqc_calculator_css (one calculator) do the same from PHP.', 'spacenerd-quote-calculator' ) )
				)
			),
			h( 'div', { className: 'cb-look__preview' },
				h( 'p', { className: 'cb-look__label' }, __( 'Live preview', 'spacenerd-quote-calculator' ) ),
				h( Preview, { config: p.config } )
			)
		);
	}

	/* Panel names that grow with the Pro features. */
	function moreLabel() {
		var label = 'WhatsApp';
		
		return label;
	}
	function businessTitle() {
		var title = __( 'Business details', 'spacenerd-quote-calculator' );
		
		return title;
	}

	

	function Preview( p ) {
		var ref = useRef();
		useEffect( function () {
			var t = setTimeout( function () {
				if ( ! ref.current || ! window.Snqc ) { return; }
				ref.current.setAttribute( 'style', window.Snqc.styleVars( p.config.design ) );
				ref.current.classList.remove( 'snqc--ready' );
				if ( ! p.config.fields.length ) { ref.current.innerHTML = ''; return; }
				var base = p.config;
				
				var cfg = Object.assign( {}, base, { settings: effective( p.config.settings ) } );
				window.Snqc.mount( ref.current, { id: 0, title: '', config: cfg }, { preview: true } );
			}, 150 );
			return function () { clearTimeout( t ); };
		}, [ p.config ] );
		return h( 'div', { className: 'cb-preview' },
			! p.config.fields.length ? h( 'p', { className: 'cb-hint' }, __( 'Add fields to see the preview.', 'spacenerd-quote-calculator' ) ) : null,
			h( 'div', { className: 'snqc', 'data-layout': p.config.display.layout, ref: ref } )
		);
	}

	function ToolsTab( p ) {
		var st = useState( '' ), raw = st[ 0 ], setRaw = st[ 1 ];
		var ms = useState( null ), msg = ms[ 0 ], setMsg = ms[ 1 ];
		// Exports get shared as templates: where requests go (emails, WhatsApp number, webhook, payment)
		// stays out, and an import never changes those settings of this calculator.
		// Calendar addresses are secrets too.
		var json = JSON.stringify( Object.assign( {}, p.config, { hooks: undefined, email: undefined, whatsapp: undefined, payment: undefined, promo: undefined,
			fields: p.config.fields.map( function ( f ) { return f.icalUrl ? Object.assign( {}, f, { icalUrl: '' } ) : f; } ) } ), null, 2 );
		return h( 'div', { className: 'cb-stack cb-tools' },
			h( Panel, { title: __( 'Templates', 'spacenerd-quote-calculator' ), desc: __( 'Picking a template replaces the fields, steps and calculation settings of this calculator. Undo brings them back.', 'spacenerd-quote-calculator' ) },
				h( TemplateGallery, { active: p.config.template, config: p.config, confirm: true, onApply: p.applyTemplate } )
			),
			h( 'div', { className: 'cb-cols' },
				h( Panel, { title: __( 'Export', 'spacenerd-quote-calculator' ) },
					h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Calculator JSON', 'spacenerd-quote-calculator' ), help: __( 'Fields, calculation, texts and appearance. Your email addresses, WhatsApp number, webhook and payment settings are not included.', 'spacenerd-quote-calculator' ), rows: 6, readOnly: true, value: json, onChange: function () {} } ),
					h( C.Button, { variant: 'secondary', icon: 'clipboard', onClick: function () { if ( navigator.clipboard ) { navigator.clipboard.writeText( json ); setMsg( { s: 'success', t: __( 'Copied.', 'spacenerd-quote-calculator' ) } ); } } }, __( 'Copy', 'spacenerd-quote-calculator' ) )
				),
				h( Panel, { title: __( 'Import', 'spacenerd-quote-calculator' ) },
					h( C.TextareaControl, { __nextHasNoMarginBottom: true, label: __( 'Paste JSON', 'spacenerd-quote-calculator' ), rows: 6, value: raw, onChange: setRaw } ),
					h( C.Button, { variant: 'secondary', disabled: ! raw.trim(), onClick: function () {
						try {
							var o = JSON.parse( raw );
							if ( ! o || ! Array.isArray( o.fields ) ) { throw new Error( 'fields' ); }
							p.replace( Object.assign( {}, o, { hooks: p.config.hooks, email: p.config.email, whatsapp: p.config.whatsapp, payment: p.config.payment, promo: p.config.promo } ) );
							setRaw( '' );
							setMsg( { s: 'success', t: __( 'Imported. Click Update to save.', 'spacenerd-quote-calculator' ) } );
						} catch ( e ) { setMsg( { s: 'error', t: __( 'This is not a valid Quote Calculator export.', 'spacenerd-quote-calculator' ) } ); }
					} }, __( 'Import', 'spacenerd-quote-calculator' ) )
				),
				msg ? h( C.Notice, { status: msg.s, onRemove: function () { setMsg( null ); } }, msg.t ) : null
			)
		);
	}

	/* ---------- templates ---------- */

	var TEMPLATES = window.SnqcTemplates ? window.SnqcTemplates( B.fieldDefaults ) : [];
	
	var CATS = [
		[ 'universal', __( 'Universal', 'spacenerd-quote-calculator' ), __( 'Fit any business — just enter your prices.', 'spacenerd-quote-calculator' ) ],
		[ 'home', __( 'Home & renovation', 'spacenerd-quote-calculator' ) ],
		[ 'events', __( 'Events & hospitality', 'spacenerd-quote-calculator' ) ],
		[ 'creative', __( 'Creative, digital & print', 'spacenerd-quote-calculator' ) ],
		[ 'auto', __( 'Rental & transport', 'spacenerd-quote-calculator' ) ],
		[ 'education', __( 'Education & finance', 'spacenerd-quote-calculator' ) ]
	];

	/** "5 fields · 2 steps" — neutral size hint instead of a difficulty label. */
	var META = {};
	function templateMeta( t ) {
		if ( ! META[ t.id ] ) {
			var b = t.build( false );
			var n = b.fields.filter( function ( f ) { return [ 'constant', 'heading', 'formula' ].indexOf( f.type ) < 0; } ).length;
			var st = b.steps.length;
			META[ t.id ] = wp.i18n.sprintf( wp.i18n._n( '%d question', '%d questions', n, 'spacenerd-quote-calculator' ), n ) +
				( st > 1 ? ' · ' + wp.i18n.sprintf( wp.i18n._n( '%d step', '%d steps', st, 'spacenerd-quote-calculator' ), st ) : '' );
		}
		return META[ t.id ];
	}

	/** The calculator exactly as a template sets it up, on top of the given config. */
	function fromTemplate( t, config ) {
		var b = t.build( effective( config.settings ).unitSystem === 'imperial' );
		return normalize( Object.assign( {}, config, {
			template: t.id,
			steps: b.steps,
			fields: b.fields,
			calc: Object.assign( {}, B.defaults.calc, b.calc || {} ),
			display: Object.assign( {}, config.display, {
				totalLabel: B.defaults.display.totalLabel,
				summaryTitle: B.defaults.display.summaryTitle,
				ctaText: B.defaults.display.ctaText
			}, b.display || {} ),
			form: Object.assign( {}, config.form, {
				title: B.defaults.form.title,
				buttonText: B.defaults.form.buttonText
			}, b.form || {} )
		} ) );
	}

	/** Whether the template-made parts (steps, fields, calculation, texts) were changed since applying it. */
	function templateChanged( t, config ) {
		var n = fromTemplate( t, config );
		var pick = function ( c ) {
			return JSON.stringify( [ c.steps, c.fields, c.calc,
				[ c.display.totalLabel, c.display.summaryTitle, c.display.ctaText, c.form.title, c.form.buttonText ] ] );
		};
		return pick( n ) !== pick( config );
	}

	function TemplateCard( p ) {
		var t = p.t;
		var active = p.active === t.id;
		var cls = 'cb-template' + ( active ? ' is-active' : '' );
		var body = [
			active ? h( 'span', { key: 'a', className: 'cb-template__tick' }, h( C.Dashicon, { icon: 'yes-alt' } ), __( 'In use', 'spacenerd-quote-calculator' ) ) : null,
			h( C.Dashicon, { key: 'i', icon: t.icon } ),
			h( 'strong', { key: 't' }, t.title ),
			h( 'span', { key: 'd' }, t.desc ),
			h( 'em', { key: 'm', className: 'cb-template__meta' }, templateMeta( t ) )
		];
		// On an existing calculator a template replaces the work done, so it asks twice.
		if ( p.confirm ) {
			// The one in use offers Reset only once it was edited; untouched, there is nothing to reset.
			var action = ! active
				? h( Confirm, { variant: 'secondary', destructive: false, text: __( 'Apply', 'spacenerd-quote-calculator' ), onConfirm: function () { p.onApply( t ); } } )
				: templateChanged( t, p.config )
					? h( Confirm, { variant: 'secondary', destructive: false, text: __( 'Reset', 'spacenerd-quote-calculator' ), onConfirm: function () { p.onApply( t ); } } )
					: h( 'span', { className: 'cb-template__state' }, __( 'No changes', 'spacenerd-quote-calculator' ) );
			return h( 'div', { className: cls + ' is-static' }, body, h( 'div', { className: 'cb-template__apply' }, action ) );
		}
		return h( 'button', { type: 'button', className: cls, 'aria-pressed': active ? 'true' : 'false', onClick: function () { p.onApply( t ); } }, body );
	}

	function TemplateGallery( p ) {
		var cs = useState( 'all' ), cat = cs[ 0 ], setCat = cs[ 1 ];
		var qs = useState( '' ), q = qs[ 0 ], setQ = qs[ 1 ];
		var query = q.trim().toLowerCase();
		var match = function ( t ) { return ! query || ( t.title + ' ' + t.desc ).toLowerCase().indexOf( query ) > -1; };
		var groups = CATS.filter( function ( c ) { return cat === 'all' || cat === c[ 0 ]; } ).map( function ( c ) {
			return { c: c, list: TEMPLATES.filter( function ( t ) { return t.cat === c[ 0 ] && match( t ); } ) };
		} ).filter( function ( g ) { return g.list.length; } );

		return h( 'div', { className: 'cb-gallery' },
			h( 'div', { className: 'cb-gallery__bar' },
				h( 'div', { className: 'cb-chips cb-gallery__cats', role: 'group', 'aria-label': __( 'Category', 'spacenerd-quote-calculator' ) },
					[ [ 'all', __( 'All', 'spacenerd-quote-calculator' ) ] ].concat( CATS ).map( function ( c ) {
						return h( C.Button, { key: c[ 0 ], size: 'compact', variant: cat === c[ 0 ] ? 'primary' : 'secondary', isPressed: cat === c[ 0 ], onClick: function () { setCat( c[ 0 ] ); } }, c[ 1 ] );
					} )
				),
				h( C.SearchControl, { __nextHasNoMarginBottom: true, label: __( 'Search templates', 'spacenerd-quote-calculator' ), placeholder: __( 'Search templates', 'spacenerd-quote-calculator' ), value: q, onChange: setQ, className: 'cb-gallery__search' } )
			),
			groups.length ? groups.map( function ( g ) {
				return h( 'section', { key: g.c[ 0 ], className: 'cb-gallery__group' },
					cat === 'all' || g.c[ 2 ] ? h( 'h4', { className: 'cb-gallery__title' }, g.c[ 1 ], g.c[ 2 ] ? h( 'span', null, g.c[ 2 ] ) : null ) : null,
					h( 'div', { className: 'cb-templates' }, g.list.map( function ( t ) {
						return h( TemplateCard, { key: t.id, t: t, active: p.active, config: p.config, confirm: p.confirm, onApply: p.onApply } );
					} ) )
				);
			} ) : h( 'p', { className: 'cb-hint' }, __( 'No templates match your search.', 'spacenerd-quote-calculator' ) ),
			// Without Pro: one link to what Pro adds. No locked templates are shown.
			B.upsell && ! query ? h( 'a', { className: 'cb-template cb-template--pro', href: B.upsell.url, target: '_blank', rel: 'noopener' },
				h( C.Dashicon, { icon: 'star-filled' } ),
				h( 'strong', null, sprintf( _n( '%d more template in Pro', '%d more templates in Pro', B.upsell.more, 'spacenerd-quote-calculator' ), B.upsell.more ) ),
				h( 'span', null, __( 'Rooms and guests, rentals by date, event packages, bookings with payment and more.', 'spacenerd-quote-calculator' ) ),
				h( 'em', { className: 'cb-template__meta' }, __( 'Compare Free and Pro →', 'spacenerd-quote-calculator' ) )
			) : null
		);
	}

	/* ---------- app ---------- */

	function normalize( cfg ) {
		var d = clone( B.defaults );
		var out = Object.assign( {}, d, cfg || {} );
		[ 'settings', 'calc', 'display', 'form', 'payment', 'email', 'whatsapp', 'hooks', 'promo', 'pdf', 'design' ].forEach( function ( g ) {
			out[ g ] = Object.assign( {}, d[ g ], ( cfg && cfg[ g ] && typeof cfg[ g ] === 'object' && ! Array.isArray( cfg[ g ] ) ? cfg[ g ] : {} ) );
		} );
		out.form.fields = Object.assign( {}, d.form.fields, ( cfg && cfg.form && cfg.form.fields ) || {} );
		out.promo.codes = ( Array.isArray( out.promo.codes ) ? out.promo.codes : [] ).filter( function ( x ) { return x && typeof x === 'object'; } );
		out.form.extra = ( Array.isArray( out.form.extra ) ? out.form.extra : [] ).filter( function ( x ) { return x && typeof x === 'object' && typeof x.id === 'string' && x.id; } ).map( function ( x ) {
			return { id: x.id, type: [ 'text', 'textarea', 'select', 'checkbox' ].indexOf( x.type ) > -1 ? x.type : 'text', label: String( x.label || '' ), options: String( x.options || '' ), required: !! x.required, half: !! x.half };
		} );
		// Imported or hand-edited JSON can be anything: keep only well-formed steps and fields.
		var arr = function ( v ) { return Array.isArray( v ) ? v : []; };
		var isObj = function ( v ) { return v && typeof v === 'object' && ! Array.isArray( v ); };
		out.steps = arr( out.steps ).filter( function ( st ) { return isObj( st ) && st.id && typeof st.id === 'string'; } ).map( function ( st ) {
			var c = Object.assign( clone( B.fieldDefaults.conditions ), isObj( st.conditions ) ? st.conditions : {} );
			c.rules = arr( c.rules ).filter( isObj );
			return Object.assign( {}, st, { conditions: c } );
		} );
		if ( ! out.steps.length ) { out.steps = d.steps; }
		var stepIds = out.steps.map( function ( st ) { return st.id; } );
		var cleanFields = function ( list, nested, step ) {
			var seen = {};
			return arr( list ).filter( function ( f ) {
				if ( ! isObj( f ) || typeof f.id !== 'string' || ! f.id || ! ( TYPE[ f.type ] || keepAside( f ) ) || seen[ f.id ] ) { return false; }
				if ( nested && NOT_IN_GROUP.indexOf( f.type ) > -1 ) { return false; }
				seen[ f.id ] = true;
				return true;
			} ).map( function ( f ) {
				var x = Object.assign( clone( B.fieldDefaults ), f );
				x.options = arr( f.options ).filter( isObj ).map( function ( o ) { return Object.assign( { id: uid( 'o' ), label: '', description: '', price: 0, imageId: 0, imageUrl: '', priceKind: 'fixed', min: '', max: '' }, o ); } );
				x.tiers = arr( f.tiers ).filter( isObj );
				x.conditions = Object.assign( clone( B.fieldDefaults.conditions ), isObj( f.conditions ) ? f.conditions : {} );
				x.conditions.rules = arr( x.conditions.rules ).filter( isObj );
				x.closedDays = arr( f.closedDays ).filter( function ( d ) { return d >= 0 && d <= 6; } );
				x.weekendDays = arr( f.weekendDays ).filter( function ( d ) { return d >= 0 && d <= 6; } );
				if ( ! Array.isArray( f.weekendDays ) ) { x.weekendDays = [ 0, 6 ]; }
				x.periods = arr( f.periods ).filter( isObj ).slice( 0, 12 );
				x.hours = Array.isArray( f.hours ) && f.hours.length === 7 ? f.hours.map( function ( w ) { return Array.isArray( w ) && w.length === 2 ? [ String( w[ 0 ] ), String( w[ 1 ] ) ] : null; } ) : [ null, null, null, null, null, null, null ];
				x.step = nested ? step : ( stepIds.indexOf( x.step ) < 0 ? stepIds[ 0 ] : x.step );
				if ( typeof x.key !== 'string' || ! x.key ) { x.key = 'f_' + x.id; }
				x.fields = x.type === 'group' && ! nested ? cleanFields( f.fields, true, x.step ) : [];
				return x;
			} );
		};
		out.fields = cleanFields( out.fields, false );
		return out;
	}

	function App() {
		var saved = useMemo( function () {
			try { return normalize( JSON.parse( INPUT.value ) ); } catch ( e ) { return normalize( {} ); }
		}, [] );
		// Fields this builder does not edit stay out of the editor and are saved back unchanged.
		var held = useMemo( function () {
			return saved.fields.map( function ( f, at ) { return { f: f, at: at }; } ).filter( function ( x ) { return keepAside( x.f ); } );
		}, [] );
		var initial = useMemo( function () {
			return held.length ? Object.assign( {}, saved, { fields: saved.fields.filter( function ( f ) { return ! keepAside( f ); } ) } ) : saved;
		}, [] );
		var cs = useState( initial ), config = cs[ 0 ], setRaw = cs[ 1 ];
		var ss = useState( initial.fields[ 0 ] ? initial.fields[ 0 ].id : null ), selected = ss[ 0 ], select = ss[ 1 ];

		useEffect( function () {
			var out = config;
			if ( held.length ) {
				// Back at their old places.
				var list = config.fields.slice();
				held.forEach( function ( x ) { list.splice( Math.min( x.at, list.length ), 0, x.f ); } );
				out = Object.assign( {}, config, { fields: list } );
			}
			INPUT.value = JSON.stringify( out );
		}, [ config ] );

		/* Warn before leaving with unsaved changes (the builder is saved with the Update / Publish button). */
		var dirty = useRef( false );
		dirty.current = config !== initial;
		useEffect( function () {
			var saving = false;
			var form = document.getElementById( 'post' );
			function onSubmit() { saving = true; }
			function onLeave( e ) {
				if ( ! dirty.current || saving ) { return; }
				e.preventDefault();
				e.returnValue = '';
				return '';
			}
			if ( form ) { form.addEventListener( 'submit', onSubmit ); }
			window.addEventListener( 'beforeunload', onLeave );
			return function () {
				if ( form ) { form.removeEventListener( 'submit', onSubmit ); }
				window.removeEventListener( 'beforeunload', onLeave );
			};
		}, [] );

		/* Undo / redo. Quick edits of the same setting (typing) merge into one step. */
		var hist = useRef( { past: [], future: [], tag: null, t: 0 } );
		function track( prev, tag ) {
			var H = hist.current, now = Date.now();
			if ( tag && tag === H.tag && now - H.t < 1200 ) { H.t = now; return; }
			H.past.push( prev );
			if ( H.past.length > 100 ) { H.past.shift(); }
			H.future = [];
			H.tag = tag || null;
			H.t = now;
		}
		// History is kept outside React's state updaters, which may run more than once.
		var cur = useRef( config );
		cur.current = config;
		function commit( n, tag ) {
			var c = cur.current;
			if ( n === c ) { return; }
			track( c, tag );
			cur.current = n;
			setRaw( n );
		}
		function setConfig( n, tag ) { commit( n, tag ); }
		function patch( fn, tag ) {
			var c = cur.current;
			var n = Object.assign( {}, c );
			fn( n );
			// Nothing changed (e.g. deleting the only step): no history step.
			if ( Object.keys( n ).every( function ( k ) { return n[ k ] === c[ k ]; } ) ) { return; }
			commit( n, tag );
		}
		function undo() {
			var H = hist.current;
			if ( ! H.past.length ) { return; }
			H.future.push( cur.current );
			H.tag = null;
			cur.current = H.past.pop();
			setRaw( cur.current );
		}
		function redo() {
			var H = hist.current;
			if ( ! H.future.length ) { return; }
			H.past.push( cur.current );
			H.tag = null;
			cur.current = H.future.pop();
			setRaw( cur.current );
		}
		useEffect( function () {
			function onKey( e ) {
				var k = String( e.key ).toLowerCase();
				if ( ! ( e.ctrlKey || e.metaKey ) || e.altKey || ( k !== 'z' && k !== 'y' ) ) { return; }
				var t = e.target;
				// Text fields keep the browser's own undo for what is being typed.
				if ( t && ( t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test( t.tagName ) ) ) { return; }
				if ( t && t !== document.body && ! ROOT.contains( t ) ) { return; }
				e.preventDefault();
				if ( k === 'y' || e.shiftKey ) { redo(); } else { undo(); }
			}
			document.addEventListener( 'keydown', onKey );
			return function () { document.removeEventListener( 'keydown', onKey ); };
		}, [] );

		var refNames = useRef( {} ); // field id => the name formulas currently use for it
		var api = {
			config: config,
			selected: selected,
			usesFormulas: !! String( config.calc.totalFormula || '' ).trim() || config.fields.some( function ( f ) { return f.type === 'formula' || E.roleOf( f ) === 'formula' || ( NUMERIC.indexOf( f.type ) > -1 && f.priceMode === 'none' ); } ),
			select: select,
			selectedField: config.fields.filter( function ( f ) { return f.id === selected; } )[ 0 ],
			selectedStep: config.steps.filter( function ( s ) { return s.id === selected; } )[ 0 ],
			selectedChild: ( function () {
				var parts = String( selected || '' ).split( '/' );
				if ( parts.length !== 2 ) { return null; }
				var g = config.fields.filter( function ( f ) { return f.id === parts[ 0 ] && f.type === 'group'; } )[ 0 ];
				var k = g && ( g.fields || [] ).filter( function ( x ) { return x.id === parts[ 1 ]; } )[ 0 ];
				return k ? { group: g, field: k } : null;
			} )(),
			/* Fields inside a repeatable group: the same operations, scoped to the group's list. */
			addChild: function ( gid, type ) {
				var g = config.fields.filter( function ( f ) { return f.id === gid; } )[ 0 ];
				if ( ! g ) { return; }
				var k = newField( type, g.step, { fields: g.fields || [] } );
				patch( function ( n ) { n.fields = n.fields.map( function ( f ) { return f.id === gid ? Object.assign( {}, f, { fields: ( f.fields || [] ).concat( [ k ] ) } ) : f; } ); } );
				select( gid + '/' + k.id );
			},
			updateChild: function ( gid, id, p ) {
				patch( function ( n ) {
					n.fields = n.fields.map( function ( f ) {
						if ( f.id !== gid ) { return f; }
						var removed = [];
						var kids = ( f.fields || [] ).map( function ( k ) {
							if ( k.id !== id ) { return k; }
							if ( p.options ) {
								var keep = p.options.map( function ( o ) { return o.id; } );
								removed = ( k.options || [] ).map( function ( o ) { return o.id; } ).filter( function ( x ) { return keep.indexOf( x ) < 0; } );
								if ( removed.indexOf( k.defaultOption ) > -1 ) { p = Object.assign( {}, p, { defaultOption: '' } ); }
							}
							return Object.assign( {}, k, p );
						} );
						if ( removed.length ) {
							kids = kids.map( function ( k ) {
								var rules = k.conditions.rules.filter( function ( r ) { return ! ( r.field === id && ( r.op === 'is' || r.op === 'isnot' ) && removed.indexOf( r.value ) > -1 ); } );
								return rules.length === k.conditions.rules.length ? k : Object.assign( {}, k, { conditions: Object.assign( {}, k.conditions, { rules: rules, enabled: k.conditions.enabled && rules.length > 0 } ) } );
							} );
						}
						return Object.assign( {}, f, { fields: kids } );
					} );
				}, 'c:' + gid + ':' + id + ':' + Object.keys( p ).join() );
			},
			deleteChild: function ( gid, id ) {
				patch( function ( n ) {
					n.fields = n.fields.map( function ( f ) {
						if ( f.id !== gid ) { return f; }
						return Object.assign( {}, f, { fields: ( f.fields || [] ).filter( function ( k ) { return k.id !== id; } ).map( function ( k ) {
							var rules = k.conditions.rules.filter( function ( r ) { return r.field !== id; } );
							return rules.length === k.conditions.rules.length ? k : Object.assign( {}, k, { conditions: Object.assign( {}, k.conditions, { rules: rules, enabled: k.conditions.enabled && rules.length > 0 } ) } );
						} ) } );
					} );
				} );
				select( gid );
			},
			duplicateChild: function ( gid, id ) {
				var g = config.fields.filter( function ( f ) { return f.id === gid; } )[ 0 ];
				var src = g && ( g.fields || [] ).filter( function ( k ) { return k.id === id; } )[ 0 ];
				if ( ! src ) { return; }
				var copy = clone( src );
				copy.id = uid( 'f' );
				copy.key = slug( src.key, g.fields.map( function ( k ) { return k.key; } ) );
				copy.label = src.label + ' ' + __( '(copy)', 'spacenerd-quote-calculator' );
				copy.options = ( copy.options || [] ).map( function ( o ) { return Object.assign( o, { id: uid( 'o' ) } ); } );
				copy.defaultOption = '';
				patch( function ( n ) { n.fields = n.fields.map( function ( f ) { if ( f.id !== gid ) { return f; } var l = f.fields.slice(); l.splice( l.indexOf( src ) + 1, 0, copy ); return Object.assign( {}, f, { fields: l } ); } ); } );
				select( gid + '/' + copy.id );
			},
			moveChild: function ( gid, id, d ) {
				patch( function ( n ) {
					n.fields = n.fields.map( function ( f ) {
						if ( f.id !== gid ) { return f; }
						var l = f.fields.slice(), i = l.findIndex( function ( k ) { return k.id === id; } );
						if ( i < 0 || i + d < 0 || i + d >= l.length ) { return f; }
						var x = l.splice( i, 1 )[ 0 ]; l.splice( i + d, 0, x );
						return Object.assign( {}, f, { fields: l } );
					} );
				} );
			},
			setGroup: function ( g, p ) { patch( function ( n ) { n[ g ] = Object.assign( {}, n[ g ], p ); }, g + ':' + Object.keys( p ).join() ); },
			replace: function ( o ) {
				var n = normalize( o );
				// Imported fields this builder does not edit are left out.
				n = Object.assign( {}, n, { fields: n.fields.filter( function ( f ) { return ! keepAside( f ); } ) } );
				setConfig( n );
				select( n.fields[ 0 ] ? n.fields[ 0 ].id : null );
			},
			addField: function ( type, step ) {
				var f = newField( type, step, config );
				patch( function ( n ) {
					var last = -1;
					n.fields.forEach( function ( x, i ) { if ( x.step === step ) { last = i; } } );
					n.fields = n.fields.slice();
					n.fields.splice( last < 0 ? n.fields.length : last + 1, 0, f );
				} );
				select( f.id );
			},
			updateField: function ( id, p ) {
				patch( function ( n ) {
					var removed = [];
					// Renaming a field keeps the formulas that use it working. While the name is being
					// typed it can be empty or taken for a moment: formulas follow the last good name.
					if ( typeof p.key === 'string' ) {
						var cur0 = n.fields.filter( function ( f ) { return f.id === id; } )[ 0 ];
						var from = refNames.current[ id ] || ( cur0 && cur0.key );
						var free = /^[A-Za-z_][A-Za-z0-9_]*$/.test( p.key ) && E.RESERVED.indexOf( p.key.toLowerCase() ) < 0 &&
							! n.fields.some( function ( f ) { return f.id !== id && f.key === p.key; } );
						if ( from && free && from !== p.key ) {
							var re = new RegExp( '(^|[^A-Za-z0-9_])' + from + '(?![A-Za-z0-9_(])', 'g' );
							var swap = function ( s ) { return String( s || '' ).replace( re, function ( m, pre ) { return pre + p.key; } ); };
							n.fields = n.fields.map( function ( f ) { return f.type === 'formula' && f.formula && swap( f.formula ) !== f.formula ? Object.assign( {}, f, { formula: swap( f.formula ) } ) : f; } );
							if ( n.calc.totalFormula && swap( n.calc.totalFormula ) !== n.calc.totalFormula ) { n.calc = Object.assign( {}, n.calc, { totalFormula: swap( n.calc.totalFormula ) } ); }
						}
						refNames.current[ id ] = free ? p.key : from;
					}
					n.fields = n.fields.map( function ( f ) {
						if ( f.id !== id ) { return f; }
						if ( p.options ) {
							var keep = p.options.map( function ( o ) { return o.id; } );
							removed = ( f.options || [] ).map( function ( o ) { return o.id; } ).filter( function ( x ) { return keep.indexOf( x ) < 0; } );
							if ( removed.indexOf( f.defaultOption ) > -1 ) { p = Object.assign( {}, p, { defaultOption: '' } ); }
						}
						// A group moved to another step takes its item fields along.
						if ( f.type === 'group' && typeof p.step === 'string' && p.step !== f.step ) { p = Object.assign( {}, p, { fields: ( f.fields || [] ).map( function ( k ) { return Object.assign( {}, k, { step: p.step } ); } ) } ); }
						return Object.assign( {}, f, p );
					} );
					if ( ! removed.length ) { return; }
					// Conditions that pointed at a deleted option would silently never (or always) match.
					n.fields = n.fields.map( function ( f ) {
						var rules = f.conditions.rules.filter( function ( r ) {
							return ! ( r.field === id && ( r.op === 'is' || r.op === 'isnot' ) && removed.indexOf( r.value ) > -1 );
						} );
						if ( rules.length === f.conditions.rules.length ) { return f; }
						return Object.assign( {}, f, { conditions: Object.assign( {}, f.conditions, { rules: rules, enabled: f.conditions.enabled && rules.length > 0 } ) } );
					} );
				}, 'f:' + id + ':' + Object.keys( p ).join() );
			},
			deleteField: function ( id ) {
				patch( function ( n ) {
					var strip = function ( x ) {
						if ( ! x.conditions || ! x.conditions.rules.some( function ( r ) { return r.field === id; } ) ) { return x; }
						var rules = x.conditions.rules.filter( function ( r ) { return r.field !== id; } );
						return Object.assign( {}, x, { conditions: Object.assign( {}, x.conditions, { rules: rules, enabled: x.conditions.enabled && rules.length > 0 } ) } );
					};
					n.fields = n.fields.filter( function ( f ) { return f.id !== id; } ).map( strip );
					n.steps = n.steps.map( strip );
				} );
				select( null );
			},
			duplicateField: function ( id ) {
				var src = config.fields.filter( function ( f ) { return f.id === id; } )[ 0 ];
				var copy = clone( src );
				copy.id = uid( 'f' );
				copy.key = slug( src.key, config.fields.map( function ( f ) { return f.key; } ) );
				copy.label = src.label + ' ' + __( '(copy)', 'spacenerd-quote-calculator' );
				copy.options = ( copy.options || [] ).map( function ( o ) { return Object.assign( o, { id: uid( 'o' ) } ); } );
				copy.defaultOption = '';
				patch( function ( n ) { n.fields = n.fields.slice(); n.fields.splice( n.fields.indexOf( n.fields.filter( function ( f ) { return f.id === id; } )[ 0 ] ) + 1, 0, copy ); } );
				select( copy.id );
			},
			moveField: function ( id, stepId, beforeId ) {
				patch( function ( n ) {
					var list = n.fields.slice();
					var at = list.findIndex( function ( f ) { return f.id === id; } );
					var f = Object.assign( {}, list.splice( at, 1 )[ 0 ], { step: stepId } );
					if ( f.type === 'group' ) { f.fields = ( f.fields || [] ).map( function ( k ) { return Object.assign( {}, k, { step: stepId } ); } ); }
					var to;
					if ( beforeId ) { to = list.findIndex( function ( x ) { return x.id === beforeId; } ); }
					else {
						to = -1;
						list.forEach( function ( x, i ) { if ( x.step === stepId ) { to = i + 1; } } );
						if ( to < 0 ) {
							// Empty step: insert after the last field of any earlier step.
							var order = n.steps.map( function ( s ) { return s.id; } );
							var si = order.indexOf( stepId );
							to = list.length;
							for ( var i = 0; i < list.length; i++ ) { if ( order.indexOf( list[ i ].step ) > si ) { to = i; break; } }
						}
					}
					list.splice( to, 0, f );
					n.fields = list;
				} );
			},
			addStep: function () {
				var s = { id: uid( 'step' ), title: __( 'Step', 'spacenerd-quote-calculator' ) + ' ' + ( config.steps.length + 1 ), description: '' };
				patch( function ( n ) { n.steps = n.steps.concat( [ s ] ); } );
				select( s.id );
			},
			updateStep: function ( id, p ) { patch( function ( n ) { n.steps = n.steps.map( function ( s ) { return s.id === id ? Object.assign( {}, s, p ) : s; } ); }, 's:' + id + ':' + Object.keys( p ).join() ); },
			duplicateStep: function ( id ) {
				var src = config.steps.filter( function ( s ) { return s.id === id; } )[ 0 ];
				if ( ! src ) { return; }
				var ns = { id: uid( 'step' ), title: ( src.title || '' ) + ' ' + __( '(copy)', 'spacenerd-quote-calculator' ), description: src.description };
				var keys = config.fields.map( function ( f ) { return f.key; } );
				var idMap = {}, optMap = {}, keyMap = {};
				var copies = config.fields.filter( function ( f ) { return f.step === id; } ).map( function ( f ) {
					var c = clone( f );
					c.id = uid( 'f' );
					c.step = ns.id;
					c.key = slug( f.key, keys );
					keys.push( c.key );
					idMap[ f.id ] = c.id;
					keyMap[ f.key ] = c.key;
					c.options = ( c.options || [] ).map( function ( o ) { var nid = uid( 'o' ); optMap[ o.id ] = nid; return Object.assign( o, { id: nid } ); } );
					c.defaultOption = c.defaultOption ? optMap[ c.defaultOption ] || '' : '';
					if ( c.type === 'group' ) {
						// Children keep their own names (their scope is the item); only ids are fresh.
						var kidMap = {};
						c.fields = ( c.fields || [] ).map( function ( k ) { var nk = clone( k ); nk.id = uid( 'f' ); nk.step = ns.id; kidMap[ k.id ] = nk.id; nk.options = ( nk.options || [] ).map( function ( o ) { var nid = uid( 'o' ); optMap[ o.id ] = nid; return Object.assign( o, { id: nid } ); } ); nk.defaultOption = nk.defaultOption ? optMap[ nk.defaultOption ] || '' : ''; return nk; } );
						c.fields.forEach( function ( k ) { k.conditions.rules = k.conditions.rules.map( function ( r ) { return kidMap[ r.field ] ? Object.assign( {}, r, { field: kidMap[ r.field ], value: optMap[ r.value ] || r.value } ) : r; } ); } );
					}
					return c;
				} );
				// Copied fields refer to each other, not to the originals: conditions and formulas.
				var names = Object.keys( keyMap );
				var re = names.length ? new RegExp( '(^|[^A-Za-z0-9_])(' + names.join( '|' ) + ')(?![A-Za-z0-9_])', 'g' ) : null;
				copies.forEach( function ( c ) {
					c.conditions.rules = c.conditions.rules.map( function ( r ) {
						return idMap[ r.field ] ? Object.assign( {}, r, { field: idMap[ r.field ], value: optMap[ r.value ] || r.value } ) : r;
					} );
					if ( re && c.type === 'formula' ) { c.formula = c.formula.replace( re, function ( m, pre, k ) { return pre + keyMap[ k ]; } ); }
				} );
				patch( function ( n ) {
					var si = n.steps.map( function ( s ) { return s.id; } ).indexOf( id );
					n.steps = n.steps.slice();
					n.steps.splice( si + 1, 0, ns );
					var last = -1;
					n.fields.forEach( function ( x, i ) { if ( x.step === id ) { last = i; } } );
					n.fields = n.fields.slice();
					Array.prototype.splice.apply( n.fields, [ last < 0 ? n.fields.length : last + 1, 0 ].concat( copies ) );
				} );
				select( ns.id );
			},
			moveStep: function ( i, d ) {
				patch( function ( n ) {
					var l = n.steps.slice(); var x = l.splice( i, 1 )[ 0 ]; l.splice( i + d, 0, x ); n.steps = l;
					var order = l.map( function ( s ) { return s.id; } );
					n.fields = n.fields.slice().sort( function ( a, b ) { return order.indexOf( a.step ) - order.indexOf( b.step ); } );
				} );
			},
			deleteStep: function ( id ) {
				patch( function ( n ) {
					if ( n.steps.length < 2 ) { return; }
					var removed = n.fields.filter( function ( f ) { return f.step === id; } ).map( function ( f ) { return f.id; } );
					n.steps = n.steps.filter( function ( s ) { return s.id !== id; } );
					n.fields = n.fields.filter( function ( f ) { return f.step !== id; } ).map( function ( f ) {
						var rules = f.conditions.rules.filter( function ( r ) { return removed.indexOf( r.field ) < 0; } );
						return rules.length === f.conditions.rules.length ? f : Object.assign( {}, f, { conditions: Object.assign( {}, f.conditions, { rules: rules, enabled: f.conditions.enabled && rules.length > 0 } ) } );
					} );
				} );
				select( null );
			},
			applyTemplate: function ( t ) {
				var n = fromTemplate( t, config );
				setConfig( n );
				select( n.fields[ 0 ].id );
			}
		};

		// Issues shown above the tabs.
		var issues = [];
		var seen = {};
		var vars = fieldVars( config );
		config.fields.forEach( function ( f ) {
			if ( ! E.hasVar( f ) ) { return; }
			if ( seen[ f.key ] ) { issues.push( __( 'Duplicate variable name:', 'spacenerd-quote-calculator' ) + ' ' + f.key ); }
			seen[ f.key ] = true;
			if ( f.type === 'formula' && f.formula.trim() ) {
				var e = E.validate( f.formula, vars );
				if ( e ) { issues.push( ( f.label || f.key ) + ': ' + e ); }
			}
			if ( CHOICE.indexOf( f.type ) > -1 && ! f.options.length ) { issues.push( ( f.label || f.key ) + ': ' + __( 'add at least one option.', 'spacenerd-quote-calculator' ) ); }
		} );
		if ( config.calc.totalFormula.trim() ) {
			var te = E.validate( config.calc.totalFormula, vars.concat( [ 'subtotal' ] ) );
			if ( te ) { issues.push( __( 'Total formula:', 'spacenerd-quote-calculator' ) + ' ' + te ); }
		}

		var tabs = [
			{ name: 'fields', title: __( 'Fields', 'spacenerd-quote-calculator' ) + ( config.fields.length ? ' (' + config.fields.length + ')' : '' ) },
			{ name: 'calc', title: __( 'Calculation', 'spacenerd-quote-calculator' ) },
			{ name: 'form', title: __( 'Form & email', 'spacenerd-quote-calculator' ) },
			
			{ name: 'look', title: __( 'Appearance', 'spacenerd-quote-calculator' ) },
			{ name: 'preview', title: __( 'Preview', 'spacenerd-quote-calculator' ) },
			{ name: 'tools', title: __( 'Templates & tools', 'spacenerd-quote-calculator' ) }
		].filter( Boolean );

		return h( 'div', { className: 'cb' },
			issues.length ? h( C.Notice, { status: 'warning', isDismissible: false, className: 'cb-issues' },
				h( 'ul', null, issues.map( function ( m, i ) { return h( 'li', { key: i }, m ); } ) ) ) : null,
			h( 'div', { className: 'cb-tabwrap' },
			h( 'div', { className: 'cb-history' },
				h( C.Button, { icon: 'undo', size: 'compact', label: __( 'Undo', 'spacenerd-quote-calculator' ) + ' (Ctrl+Z)', showTooltip: true, disabled: ! hist.current.past.length, onClick: undo } ),
				h( C.Button, { icon: 'redo', size: 'compact', label: __( 'Redo', 'spacenerd-quote-calculator' ) + ' (Ctrl+Shift+Z)', showTooltip: true, disabled: ! hist.current.future.length, onClick: redo } ),
				dirty.current ? h( 'span', { className: 'cb-history__state' }, __( 'Unsaved changes', 'spacenerd-quote-calculator' ) ) : null,
			),
			h( C.TabPanel, { className: 'cb-tabs', tabs: tabs }, function ( tab ) {
				switch ( tab.name ) {
					case 'fields': return h( FieldsTab, api );
					case 'calc': return h( CalcTab, api );
					case 'form': return h( FormTab, api );
					
					case 'look': return h( LookTab, api );
					case 'preview': return h( Preview, { config: config } );
					case 'tools': return h( ToolsTab, api );
				}
				return null;
			} )
			)
		);
	}

	if ( wp.element.createRoot ) {
		wp.element.createRoot( ROOT ).render( h( App ) );
	} else {
		wp.element.render( h( App ), ROOT );
	}
} )( window.wp, window.snqcBuilder );
