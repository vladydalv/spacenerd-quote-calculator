/**
 * Block: snqc/calculator (no JSX, no build step).
 *
 * @package Spacenerd_Quote_Calculator
 */
( function ( wp ) {
	'use strict';

	var h = wp.element.createElement;
	var useState = wp.element.useState;
	var useEffect = wp.element.useEffect;
	var useRef = wp.element.useRef;
	var C = wp.components;
	var BE = wp.blockEditor;
	var __ = wp.i18n.__;
	var L = window.snqcBlock || {};
	var cache = null;

	/* Reload the list whenever the block gets selected, so calculators created or edited
	   in another tab show up without reloading the editor. */
	function useCalculators( isSelected ) {
		var s = useState( cache ), list = s[ 0 ], setList = s[ 1 ];
		useEffect( function () {
			if ( cache && ! isSelected ) { return; }
			var alive = true;
			wp.apiFetch( { path: '/snqc/v1/calculators' } )
				.then( function ( r ) { cache = r; if ( alive ) { setList( r ); } } )
				.catch( function () { if ( alive ) { setList( cache || [] ); } } );
			return function () { alive = false; };
		}, [ isSelected ] );
		return list;
	}

	/* Config of the chosen calculator only (the list carries names, not configs). */
	var configs = {};
	function useCalculator( id, isSelected ) {
		var s = useState( configs[ id ] || null ), calc = s[ 0 ], setCalc = s[ 1 ];
		useEffect( function () {
			if ( ! id ) { setCalc( null ); return; }
			if ( configs[ id ] && ! isSelected ) { setCalc( configs[ id ] ); return; }
			var alive = true;
			wp.apiFetch( { path: '/snqc/v1/calculators/' + id } )
				.then( function ( r ) { configs[ id ] = r; if ( alive ) { setCalc( r ); } } )
				.catch( function () { if ( alive ) { setCalc( configs[ id ] || null ); } } );
			return function () { alive = false; };
		}, [ id, isSelected ] );
		return calc && calc.id === id ? calc : null;
	}

	function Preview( p ) {
		var ref = useRef();
		useEffect( function () {
			if ( ! ref.current || ! window.Snqc ) { return; }
			ref.current.setAttribute( 'style', window.Snqc.styleVars( p.calc.config.design ) );
			ref.current.classList.remove( 'snqc--ready' );
			window.Snqc.mount( ref.current, { id: p.calc.id, title: p.calc.title, config: p.calc.config }, { preview: true } );
		}, [ p.calc ] );
		return h( 'div', { className: 'snqc', 'data-layout': p.calc.config.display.layout, ref: ref } );
	}

	wp.blocks.registerBlockType( 'snqc/calculator', {
		edit: function ( props ) {
			var id = props.attributes.calculatorId;
			var list = useCalculators( props.isSelected );
			var blockProps = BE.useBlockProps( { className: 'snqc-wrap' } );
			var item = list && list.filter( function ( c ) { return c.id === id; } )[ 0 ];
			var full = useCalculator( item ? id : 0, props.isSelected );
			var calc = item;
			var options = [ { value: 0, label: __( '— Select a calculator —', 'spacenerd-quote-calculator' ) } ].concat( ( list || [] ).map( function ( c ) {
				return { value: c.id, label: c.title + ( c.status !== 'publish' ? ' (' + __( 'draft', 'spacenerd-quote-calculator' ) + ')' : '' ) };
			} ) );
			var picker = h( C.SelectControl, {
				__next40pxDefaultSize: true, __nextHasNoMarginBottom: true,
				label: __( 'Calculator', 'spacenerd-quote-calculator' ), value: id, options: options,
				onChange: function ( v ) { props.setAttributes( { calculatorId: parseInt( v, 10 ) || 0 } ); }
			} );

			var inspector = h( BE.InspectorControls, null,
				h( C.PanelBody, { title: __( 'Calculator', 'spacenerd-quote-calculator' ) },
					list === null ? h( C.Spinner ) : picker,
					h( 'p', null,
						id ? h( C.ExternalLink, { href: L.editUrl + id }, __( 'Edit calculator', 'spacenerd-quote-calculator' ) ) : null,
						id ? ' · ' : null,
						h( C.ExternalLink, { href: L.newUrl }, __( 'Create new', 'spacenerd-quote-calculator' ) )
					)
				)
			);

			var body;
			if ( list === null ) {
				body = h( C.Placeholder, { icon: 'calculator', label: __( 'Quote Calculator', 'spacenerd-quote-calculator' ) }, h( C.Spinner ) );
			} else if ( ! calc ) {
				body = h( C.Placeholder, {
					icon: 'calculator',
					label: __( 'Quote Calculator', 'spacenerd-quote-calculator' ),
					instructions: list.length ? __( 'Choose which calculator to show.', 'spacenerd-quote-calculator' ) : __( 'You have no calculators yet.', 'spacenerd-quote-calculator' )
				},
					list.length ? picker : null,
					h( C.Button, { variant: list.length ? 'tertiary' : 'primary', href: L.newUrl, target: '_blank' }, __( 'Create a calculator', 'spacenerd-quote-calculator' ) )
				);
			} else if ( ! calc.fields ) {
				body = h( C.Placeholder, { icon: 'calculator', label: calc.title, instructions: __( 'This calculator has no fields yet.', 'spacenerd-quote-calculator' ) },
					h( C.Button, { variant: 'primary', href: L.editUrl + id, target: '_blank' }, __( 'Edit calculator', 'spacenerd-quote-calculator' ) ) );
			} else {
				body = h( 'div', null,
					calc.status !== 'publish' ? h( C.Notice, { status: 'warning', isDismissible: false }, __( 'This calculator is a draft and will not be shown on the site until it is published.', 'spacenerd-quote-calculator' ) ) : null,
					full ? h( C.Disabled, null, h( Preview, { calc: full } ) ) : h( C.Spinner )
				);
			}
			return h( 'div', blockProps, inspector, body );
		},
		save: function () { return null; }
	} );
} )( window.wp );
