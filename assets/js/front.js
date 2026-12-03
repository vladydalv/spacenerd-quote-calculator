/**
 * Quote Calculator frontend renderer (vanilla JS, no dependencies besides engine.js).
 *
 * @package Spacenerd_Quote_Calculator
 */
( function () {
	'use strict';

	var E = window.SnqcEngine;
	var G = window.snqcFront || { i18n: {}, restUrl: '', locale: 'en', site: '' };
	var T = G.i18n || {};
	var uid = 0;
	var reduceMotion = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

	/* ---------- helpers ---------- */

	function el( tag, attrs, kids ) {
		var n = document.createElement( tag );
		if ( attrs ) {
			Object.keys( attrs ).forEach( function ( k ) {
				var v = attrs[ k ];
				if ( v === null || v === undefined || v === false ) { return; }
				if ( k === 'class' ) { n.className = v; }
				else if ( k === 'text' ) { n.textContent = v; }
				else if ( k === 'html' ) { n.innerHTML = v; }
				else if ( k.indexOf( 'on' ) === 0 ) { n.addEventListener( k.slice( 2 ), v ); }
				else { n.setAttribute( k, v === true ? '' : v ); }
			} );
		}
		( kids || [] ).forEach( function ( c ) {
			if ( c === null || c === undefined || c === false ) { return; }
			n.appendChild( typeof c === 'string' ? document.createTextNode( c ) : c );
		} );
		return n;
	}

	function esc( s ) {
		return String( s === null || s === undefined ? '' : s ).replace( /[&<>"']/g, function ( c ) {
			return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ c ];
		} );
	}

	function fmtDate( s ) {
		if ( ! s ) { return ''; }
		var p = s.split( '-' );
		try {
			return new Intl.DateTimeFormat( G.locale || undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } )
				.format( new Date( Date.UTC( +p[ 0 ], +p[ 1 ] - 1, +p[ 2 ] ) ) );
		} catch ( e ) { return s; }
	}

	/* A few inline tags only (links, bold, italics, line breaks, lists, paragraphs): everything else becomes text. */
	var SAFE_TAGS = { A: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, P: 1, UL: 1, OL: 1, LI: 1, SPAN: 1, SMALL: 1, H4: 1, H5: 1 };
	function safeHtml( html ) {
		var out = document.createElement( 'div' );
		var doc;
		try { doc = new DOMParser().parseFromString( '<body>' + String( html || '' ) + '</body>', 'text/html' ); } catch ( e ) { out.textContent = String( html || '' ); return out; }
		( function copy( from, to ) {
			Array.prototype.forEach.call( from.childNodes, function ( n ) {
				if ( n.nodeType === 3 ) { to.appendChild( document.createTextNode( n.nodeValue ) ); return; }
				if ( n.nodeType !== 1 ) { return; }
				if ( ! SAFE_TAGS[ n.tagName ] ) {
					// Scripts, styles and embeds are dropped whole; unknown wrappers keep their text.
					if ( [ 'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'SVG', 'MATH' ].indexOf( n.tagName.toUpperCase() ) < 0 ) { copy( n, to ); }
					return;
				}
				var c = document.createElement( n.tagName );
				if ( n.tagName === 'A' ) {
					var href = n.getAttribute( 'href' ) || '';
					if ( /^(https?:|mailto:|tel:|\/|#)/i.test( href ) ) { c.setAttribute( 'href', href ); }
					if ( n.getAttribute( 'target' ) === '_blank' ) { c.setAttribute( 'target', '_blank' ); c.setAttribute( 'rel', 'noopener noreferrer' ); }
				}
				copy( n, c );
				to.appendChild( c );
			} );
		} )( doc.body, out );
		return out;
	}

	/* "3 nights" with the right plural form of the site language. */
	var pluralRules = null;
	function plural( kind, n ) {
		var forms = ( G.plural || {} )[ kind ] || {};
		var cat = 'other';
		try { pluralRules = pluralRules || new Intl.PluralRules( G.locale || undefined ); cat = pluralRules.select( n ); } catch ( e ) { cat = n === 1 ? 'one' : 'other'; }
		return String( forms[ cat ] || forms.other || forms.many || '%d' ).replace( '%d', n );
	}

	var instances = {}; // calculator id => how many are mounted on this page
	var counted = {}; // "id:event" already counted on this page

	function pad( n ) { return ( n < 10 ? '0' : '' ) + n; }
	function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad( d.getMonth() + 1 ) + '-' + pad( d.getDate() ); }

	

	var layersOk = null;
	function hasLayers() {
		if ( layersOk === null ) {
			try { var sh = new CSSStyleSheet(); sh.replaceSync( '@layer a{}' ); layersOk = sh.cssRules.length === 1; } catch ( e ) { layersOk = false; }
		}
		return layersOk;
	}

	/* Spam check script (Turnstile / hCaptcha), loaded once on demand. */
	var captchaLoad = null;
	function loadCaptcha() {
		if ( captchaLoad ) { return captchaLoad; }
		captchaLoad = new Promise( function ( resolve, reject ) {
			var cb = 'snqcCaptchaReady';
			window[ cb ] = function () { resolve(); };
			var s = document.createElement( 'script' );
			s.src = G.captcha.script + '&onload=' + cb;
			s.async = true;
			s.onerror = function () { captchaLoad = null; reject(); };
			document.head.appendChild( s );
		} );
		return captchaLoad;
	}
	function captchaApi() { return G.captcha && ( G.captcha.provider === 'turnstile' ? window.turnstile : window.hcaptcha ); }

	/* Appearance settings → CSS custom properties (mirrors snqc_design_style() in PHP). */
	var COLOR_VARS = {
		accent: '--crm-accent', accentText: '--crm-accent-text', background: '--crm-bg', surface: '--crm-surface',
		text: '--crm-text', muted: '--crm-muted', border: '--crm-border', danger: '--crm-danger',
		btnBg: '--crm-btn-bg', btnText: '--crm-btn-text', btnHover: '--crm-btn-hover',
		fieldBg: '--crm-field-bg', fieldText: '--crm-field-text', fieldBorder: '--crm-field-border', selectedBg: '--crm-selected-bg',
		summaryBg: '--crm-summary-bg', summaryText: '--crm-summary-text', totalColor: '--crm-total'
	};
	var PX_VARS = { columnGap: '--crm-col-gap', fontSize: '--crm-font-size', btnRadius: '--crm-btn-radius', btnHeight: '--crm-btn-height', fieldRadius: '--crm-field-radius', fieldHeight: '--crm-field-height' };

	function styleVars( d ) {
		d = d || {};
		var s = '';
		Object.keys( COLOR_VARS ).forEach( function ( k ) { if ( d[ k ] ) { s += COLOR_VARS[ k ] + ':' + d[ k ] + ';'; } } );
		Object.keys( PX_VARS ).forEach( function ( k ) { if ( d[ k ] !== '' && d[ k ] !== null && d[ k ] !== undefined ) { s += PX_VARS[ k ] + ':' + parseInt( d[ k ], 10 ) + 'px;'; } } );
		if ( d.headingWeight ) { s += '--crm-heading-weight:' + parseInt( d.headingWeight, 10 ) + ';'; }
		if ( d.fontFamily ) { s += '--crm-font:' + d.fontFamily + ';'; }
		// A calculator with its own background needs room around the content.
		if ( d.background ) { s += '--crm-pad:28px;--crm-pad-radius:' + ( parseInt( d.radius, 10 ) || 0 ) + 'px;'; }
		return s + '--crm-radius:' + ( parseInt( d.radius, 10 ) || 0 ) + 'px;--crm-gap:' + ( parseInt( d.gap, 10 ) || 20 ) + 'px;';
	}

	/* ---------- mount ---------- */

	function mount( root, data, opts ) {
		opts = opts || {};
		var cfg = data.config;
		var S = cfg.settings, D = cfg.display, F = cfg.form;
		var id = 'crm' + ( ++uid );
		var fields = cfg.fields || [];
		var values = {}, errors = {}, contact = { name: '', email: '', phone: '', message: '' }, consent = false;
		var PAY = cfg.payment || { mode: 'none' };
		
		var paneIndex = 0, phase = 'calc', result = null, entryNumber = null, shownTotal = 0, tween = null;
		var useCaptcha = !! G.captcha && ! opts.preview, captchaToken = '', captchaId = null;
		var nodes = {}; // key => { wrap, update }

		fields.forEach( function ( f ) { values[ f.key ] = initialValue( f ); } );

		/* Usage counters: each event once per page view. */
		var live = ! opts.preview && !! data.id;
		var sent = {};
		// The same calculator twice on a page counts once.
		function once( ev ) {
			if ( ! live || sent[ ev ] ) { return; }
			sent[ ev ] = true;
			if ( counted[ data.id + ':' + ev ] ) { return; }
			counted[ data.id + ':' + ev ] = true;
			
			pushEvent( { view: 'snqc_view', start: 'snqc_start', form: 'snqc_form', wa: 'snqc_whatsapp' }[ ev ], ev === 'wa' ? { total: result.total, currency: S.currencyCode || '' } : {} );
		}

		/* Saved progress: answers only (never contact details), kept 30 days in this browser. */
		// A second copy of the same calculator on one page keeps its own answers.
		var instance = live ? ( instances[ data.id ] = ( instances[ data.id ] || 0 ) + 1 ) : 0;
		var storeKey = 'snqc:' + data.id + ( instance > 1 ? ':' + instance : '' );
		var canStore = live && D.saveProgress !== false;
		var restored = false, restoredStep = null, saveTimer;
		function store( fn ) { try { return fn( window.localStorage ); } catch ( e ) { return null; } }
		function saveProgress() {
			if ( ! canStore || ! ( sent.start || restored ) ) { return; }
			clearTimeout( saveTimer );
			saveTimer = setTimeout( function () {
				var p = currentPane && currentPane.type === 'step' ? currentPane.step.id : null;
				// Free text can hold personal details: it is not stored.
				var keep = {};
				fields.forEach( function ( f ) { if ( storable( f ) ) { keep[ f.key ] = keepValue( f, values[ f.key ] ); } } );
				store( function ( ls ) { ls.setItem( storeKey, JSON.stringify( { t: Date.now(), v: keep, s: p } ) ); } );
			}, 300 );
		}
		function clearProgress() { clearTimeout( saveTimer ); if ( canStore ) { store( function ( ls ) { ls.removeItem( storeKey ); } ); } }
		if ( canStore ) {
			var saved = store( function ( ls ) { return JSON.parse( ls.getItem( storeKey ) || 'null' ); } );
			if ( saved && saved.v && saved.t > Date.now() - 30 * 864e5 ) {
				fields.forEach( function ( f ) {
					if ( Object.prototype.hasOwnProperty.call( saved.v, f.key ) && validSaved( f, saved.v[ f.key ] ) ) {
						values[ f.key ] = saved.v[ f.key ];
						
						restored = true;
					}
				} );
				restoredStep = saved.s || null;
			} else if ( saved ) {
				clearProgress();
			}
		}
		/** A stored answer still fits the field (options may have changed since). */
		function validSaved( f, v ) {
			var ids = ( f.options || [] ).map( function ( o ) { return o.id; } );
			switch ( f.type ) {
				case 'number': case 'slider': return v === '' || isFinite( parseFloat( v ) );
				case 'toggle': return typeof v === 'boolean';
				
				case 'checkbox': return Array.isArray( v ) && v.every( function ( x ) { return ids.indexOf( x ) > -1; } );
				case 'imagechoice': return f.multiple ? Array.isArray( v ) && v.every( function ( x ) { return ids.indexOf( x ) > -1; } ) : v === '' || ids.indexOf( v ) > -1;
				case 'select': case 'radio': return v === '' || ids.indexOf( v ) > -1;
				case 'date': case 'time': return typeof v === 'string';
				case 'quantity': return !! v && typeof v === 'object' && ! Array.isArray( v );
				
			}
			return false;
		}
		/* Free text can hold personal details: it is not stored. */
		var NOT_STORED = [ 'text', 'textarea', 'address' ];
		
		function storable( f ) { return NOT_STORED.indexOf( f.type ) < 0; }
		function keepValue( f, v ) {
			
			return v;
		}
		
		function initialValue( f ) {
			switch ( f.type ) {
				case 'number': case 'slider': return f.default;
				case 'toggle': return false;
				
				case 'checkbox': return f.defaultOption ? [ f.defaultOption ] : [];
				case 'imagechoice': return f.multiple ? ( f.defaultOption ? [ f.defaultOption ] : [] ) : f.defaultOption || '';
				case 'select': case 'radio': return f.defaultOption || '';
				case 'quantity': return {};
				
			}
			return '';
		}
		
		/*
		 * Answers inside a group item are addressed as "group.index.key" and live in values[group][index].
		 * Everything that reads or writes an answer goes through these, so one renderer serves both levels.
		 */
		function splitKey( k ) {
			var m = null;
			
			return m ? { g: m[ 1 ], i: +m[ 2 ], c: m[ 3 ] } : null;
		}
		function getVal( k ) {
			var s = splitKey( k );
			if ( ! s ) { return values[ k ]; }
			var it = ( values[ s.g ] || [] )[ s.i ];
			return it ? it[ s.c ] : undefined;
		}
		function setVal( k, v ) {
			var s = splitKey( k );
			if ( ! s ) { values[ k ] = v; return; }
			
		}
		function fieldOf( k ) {
			var s = splitKey( k );
			if ( ! s ) { return byKey[ k ]; }
			var g = byKey[ s.g ];
			return g ? ( g.fields || [] ).filter( function ( x ) { return x.key === s.c; } )[ 0 ] : undefined;
		}
		/* A child field as seen from one item: same settings, scoped key. */
		function childField( g, i, k ) { return Object.assign( {}, k, { key: g.key + '.' + i + '.' + k.key } ); }
		/* Engine results of the scope a key belongs to. */
		function scopeOf( k ) {
			var s = splitKey( k );
			if ( ! s ) { return { vars: result.vars, vis: result.visible }; }
			return ( ( result.groups || {} )[ s.g ] || [] )[ s.i ] || { vars: {}, vis: {} };
		}
		function visOf( k ) {
			var s = splitKey( k );
			if ( ! s ) { return result.visible[ k ] !== false; }
			var it = ( ( result.groups || {} )[ s.g ] || [] )[ s.i ];
			return result.visible[ s.g ] !== false && !! it && it.vis[ s.c ] !== false;
		}
		function varOf( k ) { var s = splitKey( k ); return +( scopeOf( k ).vars[ s ? s.c : k ] || 0 ); }
		/* A sibling of a key (same scope): "rooms.0.start" → "rooms.0.date". */
		function sibling( k, other ) { var s = splitKey( k ); return s ? s.g + '.' + s.i + '.' + other : other; }
		/* Fields a visitor answers on a step, group children included (one entry per item), with their scoped keys. */
		function stepFields( stepId ) {
			var out = [];
			fields.forEach( function ( f ) {
				if ( f.step !== stepId || ! visOf( f.key ) ) { return; }
				out.push( f );
				
			} );
			return out;
		}

		function money( n ) { return E.formatMoney( n, S ); }

		/** Multiplier as a visitor-friendly percentage: 1.25 → "+25%", 0.9 → "−10%". */
		function pct( fx ) {
			var d = ( fx - 1 ) * 100;
			return ( d >= 0 ? '+' : '−' ) + E.formatNumber( Math.abs( d ), 1 ) + '%';
		}

		/** A value with its unit; the unit "¤" means "an amount of money". */
		function fmtVal( v, unit, decimals ) {
			if ( unit === '¤' ) { return money( v ); }
			return E.formatNumber( v, decimals === undefined ? 4 : decimals ) + ( unit ? ' ' + unit : '' );
		}

		function priceHint( f, o ) {
			if ( ! D.showOptionPrices || ! o.price ) { return ''; }
			var role = E.roleOf( f );
			if ( role === 'multiply' ) { return o.price === 1 ? '' : pct( o.price ); }
			if ( role === 'formula' ) { return f.priceSuffix ? money( o.price ) + ' ' + f.priceSuffix : ''; }
			return ( o.price > 0 ? '+' : '' ) + money( o.price );
		}

		/* panes: visible steps + optional form pane */
		function panes() {
			var list = ( cfg.steps || [] ).filter( function ( s ) {
				if ( result.stepVisible && result.stepVisible[ s.id ] === false ) { return false; }
				return fields.some( function ( f ) { return f.step === s.id && f.type !== 'constant' && result.visible[ f.key ] !== false; } );
			} ).map( function ( s ) { return { type: 'step', step: s }; } );
			if ( F.enabled ) { list.push( { type: 'form', step: { id: '__form', title: F.title, description: F.intro } } ); }
			return list;
		}

		

		/* ---------- skeleton ---------- */

		// Render inside a shadow root: theme CSS can't reach the calculator; the theme font is still inherited.
		var host = root;
		host.classList.add( 'snqc--ready' );
		var shadow = host.shadowRoot || ( host.attachShadow ? host.attachShadow( { mode: 'open' } ) : null );
		var container = shadow || host;
		container.innerHTML = '';
		var styleEl = document.createElement( 'style' );
		var Dz = cfg.design || {};
		// Own CSS should win however short its selectors are: the plugin styles go into a cascade layer,
		// which any unlayered rule beats. Browsers without @layer get the plain stylesheet.
		styleEl.textContent = Dz.customCss && hasLayers() ? '@layer snqc{' + ( G.css || '' ) + '}' : ( G.css || '' );
		container.appendChild( styleEl );
		if ( Dz.customCss ) {
			var ownEl = document.createElement( 'style' );
			ownEl.textContent = Dz.customCss;
			container.appendChild( ownEl );
		}
		root = el( 'div', {
			class: 'crm-root',
			'data-layout': D.layout || 'side',
			'data-btn': Dz.btnStyle || 'filled',
			'data-btn-case': Dz.btnCase || 'normal',
			'data-btn-width': Dz.btnWidth || 'auto',
			'data-edge': Dz.summaryEdge || 'zigzag',
			'data-shadow': Dz.summaryShadow || 'soft'
		} );
		container.appendChild( root );
		var main = el( 'div', { class: 'crm-main' } );
		// The estimate is rebuilt inside an inner box, so the layout can keep it in view as one piece.
		var summary = el( 'div', { class: 'crm-summary__in' } );
		var summaryBox = el( 'aside', { class: 'crm-summary', 'aria-label': D.summaryTitle }, [ summary ] );
		// One quiet announcement of the final total instead of every rebuilt summary line.
		var liveEl = el( 'p', { class: 'crm-sr', role: 'status', 'aria-live': 'polite' } );
		var liveTimer;
		var bar = el( 'div', { class: 'crm-bar', hidden: true } );
		root.appendChild( el( 'div', { class: 'crm-layout' }, [ main, summaryBox ] ) );
		root.appendChild( bar );
		root.appendChild( liveEl );

		if ( host.__crmObserver ) { host.__crmObserver.disconnect(); host.__crmObserver = null; }
		if ( 'IntersectionObserver' in window ) {
			var io = host.__crmObserver = new IntersectionObserver( function ( entries ) {
				var narrow = root.offsetWidth < 760 || D.layout === 'bottom' || D.layout === 'center';
				bar.hidden = ! narrow || entries[ 0 ].isIntersecting || phase === 'done';
			// The bar stays until the estimate is really in view, not when its top edge peeks in.
			}, { rootMargin: '0px 0px -120px 0px' } );
			io.observe( summary );
		}

		/* ---------- compute + live updates ---------- */

		function recompute() {
			result = E.compute( cfg, values );
			Object.keys( nodes ).forEach( function ( k ) {
				var n = nodes[ k ];
				if ( n.fixed ) { return; }
				var vis = visOf( k );
				if ( n.wrap.hidden === vis ) {
					n.wrap.hidden = ! vis;
					if ( vis && ! reduceMotion ) { n.wrap.classList.remove( 'is-revealed' ); void n.wrap.offsetWidth; n.wrap.classList.add( 'is-revealed' ); }
				}
				if ( n.update ) { n.update(); }
			} );
			renderSummary();
			renderNav();
			renderProgress();
			markChoices();
		}

		// Browsers without :has() cannot style a chosen option from CSS alone: mark it with a class.
		var needsMarks = ! ( window.CSS && CSS.supports && CSS.supports( 'selector(:has(*))' ) );
		function markChoices() {
			if ( ! needsMarks ) { return; }
			Array.prototype.forEach.call( root.querySelectorAll( '.crm-choice' ), function ( c ) {
				c.classList.toggle( 'is-checked', !! c.querySelector( 'input:checked' ) );
			} );
		}
		if ( needsMarks ) { root.addEventListener( 'change', markChoices ); }

		var textTimer;
		function setText( key, v ) {
			setVal( key, v );
			if ( errors[ key ] ) { delete errors[ key ]; showError( key ); }
			once( 'start' );
			saveProgress();
			clearTimeout( textTimer );
			textTimer = setTimeout( recompute, 250 );
		}

		function setValue( key, v ) {
			setVal( key, v );
			if ( errors[ key ] ) { delete errors[ key ]; showError( key ); }
			var f = fieldOf( key );
			once( 'start' );
			saveProgress();
			recompute();
			// Unavailable dates and times are flagged right away, not only on "Next".
			if ( f && ( f.type === 'date' || f.type === 'daterange' || f.type === 'time' ) ) {
				var msg = f.type === 'time' ? timeMsg( key, v ) : dateMsg( f, v );
				if ( msg ) { errors[ key ] = msg; showError( key ); }
			}
		}

		var byKey = {};
		fields.forEach( function ( f ) { byKey[ f.key ] = f; } );

		function countText( f, n ) { return plural( f.countMode === 'days' ? 'day' : 'night', +n ); }
		function aheadDate( n ) { return E.dayString( E.dayNumber( todayStr() ) + ( +n || 0 ) ); }

		/** Message for a date that is not available, or ''. */
		function dateMsg( f, v ) {
			switch ( E.dateIssue( f, v, todayStr() ) ) {
				case 'early': return ( T.dateEarly || '' ).replace( '%s', fmtDate( aheadDate( f.minAhead ) ) );
				case 'late': return ( T.dateLate || '' ).replace( '%s', fmtDate( aheadDate( f.maxAhead ) ) );
				case 'closed': return T.dateClosed || '';
				case 'blocked': return f.type === 'daterange' ? T.rangeBlocked || '' : T.dateBlocked || '';
				case 'short': return ( T.rangeShort || '' ).replace( '%s', countText( f, f.minLength ) );
				case 'long': return ( T.rangeLong || '' ).replace( '%s', countText( f, f.maxLength ) );
			}
			return '';
		}

		/* The linked date (YYYY-MM-DD or '') and duration (hours) of a time field, from its own scope. */
		function timeLinks( key ) {
			var f = fieldOf( key ) || {};
			var day = f.dateField ? getVal( sibling( key, f.dateField ) ) : '';
			var dur = f.durationField ? varOf( sibling( key, f.durationField ) ) : 0;
			return { day: typeof day === 'string' ? day : '', duration: dur };
		}
		/** Message for a time outside the opening hours, or ''. */
		function timeMsg( key, v ) {
			var f = fieldOf( key );
			if ( ! f || ! E.minutesOf( v ) && E.minutesOf( v ) !== 0 ) { return ''; }
			var l = timeLinks( key );
			return E.timeIssue( f, v, l.day, l.duration ) ? T.timeClosed || '' : '';
		}
		/** Validation message of one answered field (required, limits, dates, times, counts), or ''. */
		function fieldMsg( f ) {
			var v = getVal( f.key );
			if ( [ 'heading', 'formula', 'constant' ].indexOf( f.type ) > -1 ) { return ''; }
			
			if ( f.required && f.type !== 'daterange' ) {
				if ( f.type === 'number' ) { if ( String( v === undefined || v === null ? '' : v ).trim() === '' ) { return T.required; } }
				else if ( ! E.hasValue( f, v ) ) { return T.required; }
			}
			if ( f.type === 'date' || f.type === 'daterange' ) { return dateMsg( f, v ); }
			if ( f.type === 'time' ) { return timeMsg( f.key, v ); }
			if ( ( f.type === 'number' || f.type === 'slider' ) && scopeOf( f.key ).issues && scopeOf( f.key ).issues[ splitKey( f.key ) ? splitKey( f.key ).c : f.key ] === 'belowMin' ) {
				return ( T.belowMin || '' ).replace( '%s', fmtVal( +f.min, f.unit ) );
			}
			if ( f.type === 'quantity' ) {
				var n = 0, msg = '';
				E.qtyOf( f, v ).forEach( function ( q ) {
					n += q.qty;
					if ( q.option.min !== '' && q.option.min !== null && q.option.min !== undefined && q.qty < +q.option.min ) { msg = ( T.qtyMin || '' ).replace( '%1$s', q.option.label ).replace( '%2$d', q.option.min ); }
				} );
				if ( ! msg && f.minTotal !== '' && f.minTotal !== null && n > 0 && n < +f.minTotal ) { msg = ( T.qtyMinTotal || '' ).replace( '%d', f.minTotal ); }
				if ( ! msg && f.maxTotal !== '' && f.maxTotal !== null && n > +f.maxTotal ) { msg = ( T.qtyMaxTotal || '' ).replace( '%d', f.maxTotal ); }
				return msg;
			}
			
			return '';
		}

		function showError( key ) {
			var n = nodes[ key ];
			if ( ! n ) { return; }
			n.err.textContent = errors[ key ] || '';
			n.wrap.classList.toggle( 'has-error', !! errors[ key ] );
			if ( ( fieldOf( key ) || {} ).type === 'group' ) { return; }
			Array.prototype.forEach.call( n.wrap.querySelectorAll( 'input,select,textarea,.crm-datebtn' ), function ( c ) {
				if ( errors[ key ] ) { c.setAttribute( 'aria-invalid', 'true' ); } else { c.removeAttribute( 'aria-invalid' ); }
			} );
		}

		/* ---------- field renderers ---------- */

		function fieldWrap( f, control, opts2 ) {
			opts2 = opts2 || {};
			var fid = id + '-' + f.key;
			var err = el( 'p', { class: 'crm-error', id: fid + '-err', role: 'alert' } );
			var labelTag = opts2.group ? 'legend' : 'label';
			var tip = f.help ? tipParts( f, fid ) : null;
			var head = f.label ? el( labelTag, { class: 'crm-label', for: opts2.group ? null : fid }, [
				tip ? el( 'span', { id: fid + '-lbl', text: f.label } ) : f.label,
				f.required ? el( 'span', { class: 'crm-req', 'aria-hidden': 'true', text: '*' } ) : null,
				tip && ! opts2.tipElsewhere ? tip.btn : null,
				opts2.aside || null
			] ) : null;
			var wrap = el( opts2.group ? 'fieldset' : 'div', {
				class: 'crm-field crm-field--' + f.type + ( f.width === 'half' ? ' crm-field--half' : '' ),
				'data-key': f.key
			}, [
				head,
				tip ? tip.text : null,
				f.description ? el( 'p', { class: 'crm-desc', id: fid + '-desc', text: f.description } ) : null,
				control,
				err
			] );
			// The "?" button sits in the label; name the control by the label text only.
			if ( tip && f.label ) {
				if ( opts2.group ) { wrap.setAttribute( 'aria-labelledby', fid + '-lbl' ); }
				var named = wrap.querySelector( '#' + CSS.escape( fid ) );
				if ( named && ! named.hasAttribute( 'aria-label' ) ) { named.setAttribute( 'aria-labelledby', fid + '-lbl' ); }
			}
			if ( f.type !== 'group' ) {
				Array.prototype.forEach.call( wrap.querySelectorAll( 'input,select,textarea,.crm-datebtn' ), function ( c ) {
					if ( f.required ) { c.setAttribute( 'aria-required', 'true' ); }
					c.setAttribute( 'aria-describedby', ( ( c.getAttribute( 'aria-describedby' ) || '' ) + ' ' + fid + '-err' ).trim() );
				} );
			}
			nodes[ f.key ] = { wrap: wrap, err: err, update: opts2.update };
			return wrap;
		}

		/** "?" button that opens a longer explanation under the label. */
		function tipParts( f, fid ) {
			var text = el( 'p', { class: 'crm-tip__text', id: fid + '-tip', hidden: true, text: f.help } );
			var btn = el( 'button', { type: 'button', class: 'crm-tip', 'aria-expanded': 'false', 'aria-controls': fid + '-tip', 'aria-label': ( T.moreInfo || 'More information' ) + ': ' + ( f.label || '' ),
				onclick: function ( e ) {
					e.preventDefault();
					e.stopPropagation();
					var open = text.hidden;
					text.hidden = ! open;
					btn.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
				} }, [ '?' ] );
			return { btn: btn, text: text };
		}

		function renderField( f ) {
			var fid = id + '-' + f.key;
			var desc = f.description ? fid + '-desc' : null;
			var v = getVal( f.key );
			var input, out;

			switch ( f.type ) {
				case 'number':
					input = el( 'input', {
						type: 'number', id: fid, class: 'crm-input', inputmode: 'decimal',
						min: f.min === '' || f.min === null || f.min === undefined ? 0 : f.min, max: f.max === '' ? null : f.max, step: f.stepSize || 1, 'aria-describedby': desc,
						oninput: function () { setValue( f.key, input.value ); }
					} );
					input.value = v;
					var stepBy = function ( dir ) {
						var step = +f.stepSize || 1;
						var cur = parseFloat( input.value );
						var n = ( isFinite( cur ) ? cur : 0 ) + dir * step;
						var lo = f.min === '' || f.min === null || f.min === undefined ? 0 : +f.min;
						if ( n < lo ) { n = lo; }
						if ( f.max !== '' && f.max !== null && f.max !== undefined && n > +f.max ) { n = +f.max; }
						input.value = E.formatNumber( n, 4 );
						setValue( f.key, input.value );
					};
					return fieldWrap( f, el( 'div', { class: 'crm-stepper' }, [
						el( 'button', { type: 'button', class: 'crm-stepper__btn', 'aria-label': T.decrease, onclick: function () { stepBy( -1 ); } }, [ '−' ] ),
						input,
						f.unit ? el( 'span', { class: 'crm-stepper__unit', text: f.unit === '¤' ? S.currency : f.unit } ) : null,
						el( 'button', { type: 'button', class: 'crm-stepper__btn', 'aria-label': T.increase, onclick: function () { stepBy( 1 ); } }, [ '+' ] )
					] ) );

				case 'slider':
					out = el( 'output', { class: 'crm-slider__value', for: fid } );
					input = el( 'input', {
						type: 'range', id: fid, class: 'crm-range',
						min: f.min === '' ? 0 : f.min, max: f.max === '' ? 100 : f.max, step: f.stepSize || 1, 'aria-describedby': desc,
						oninput: function () { setValue( f.key, input.value ); }
					} );
					var paint = function () {
						var min = +input.min, max = +input.max;
						var pct = max > min ? ( ( +input.value - min ) / ( max - min ) ) * 100 : 0;
						input.style.setProperty( '--crm-fill', pct + '%' );
						out.textContent = fmtVal( +input.value, f.unit );
						input.setAttribute( 'aria-valuetext', out.textContent );
					};
					// min/max/step must be in place before the value, or the browser clamps it to 0–100.
					input.value = v;
					paint();
					return fieldWrap( f, el( 'div', { class: 'crm-slider' }, [
						input,
						el( 'div', { class: 'crm-slider__scale', 'aria-hidden': 'true' }, [
							el( 'span', { text: f.unit === '¤' ? money( +input.min ) : E.formatNumber( +input.min, 4 ) } ),
							el( 'span', { text: f.unit === '¤' ? money( +input.max ) : E.formatNumber( +input.max, 4 ) } )
						] )
					] ), { aside: out, update: paint } );

				case 'select':
					input = el( 'select', { id: fid, class: 'crm-input crm-select', 'aria-describedby': desc, onchange: function () { setValue( f.key, input.value ); } },
						[ el( 'option', { value: '', text: f.placeholder || '—' } ) ].concat( ( f.options || [] ).map( function ( o ) {
							var hint = priceHint( f, o );
							return el( 'option', { value: o.id, selected: v === o.id, text: o.label + ( hint ? ' (' + hint + ')' : '' ) } );
						} ) ) );
					return fieldWrap( f, input );

				case 'radio':
				case 'checkbox':
				case 'imagechoice':
					var multi = E.isMulti( f );
					var name = fid + ( multi ? '[]' : '' );
					var group = el( 'div', {
						class: 'crm-choices' + ( f.type === 'imagechoice' ? ' crm-choices--image' : ( f.choiceStyle === 'buttons' ? ' crm-choices--buttons' : '' ) ),
						style: '--crm-cols:' + ( f.columns || ( f.type === 'imagechoice' ? 3 : 2 ) ),
						role: multi ? 'group' : 'radiogroup'
					}, ( f.options || [] ).map( function ( o ) {
						var checked = multi ? ( getVal( f.key ) || [] ).indexOf( o.id ) > -1 : getVal( f.key ) === o.id;
						var inp = el( 'input', {
							type: multi ? 'checkbox' : 'radio', name: name, value: o.id, checked: checked, class: 'crm-choice__input',
							onchange: function () {
								if ( multi ) {
									var arr = ( getVal( f.key ) || [] ).slice();
									var at = arr.indexOf( o.id );
									if ( inp.checked && at < 0 ) { arr.push( o.id ); }
									if ( ! inp.checked && at > -1 ) { arr.splice( at, 1 ); }
									setValue( f.key, arr );
								} else {
									setValue( f.key, o.id );
								}
							}
						} );
						var hint = priceHint( f, o );
						return el( 'label', { class: 'crm-choice' }, [
							inp,
							f.type === 'imagechoice' && o.imageUrl ? el( 'span', { class: 'crm-choice__media' }, [ el( 'img', { src: o.imageUrl, alt: '', loading: 'lazy' } ) ] ) : null,
							el( 'span', { class: 'crm-choice__mark', 'aria-hidden': 'true' } ),
							el( 'span', { class: 'crm-choice__body' }, [
								el( 'span', { class: 'crm-choice__label', text: o.label } ),
								o.description ? el( 'span', { class: 'crm-choice__desc', text: o.description } ) : null
							] ),
							hint ? el( 'span', { class: 'crm-choice__price', text: hint } ) : null
						] );
					} ) );
					return fieldWrap( f, group, { group: true } );

				case 'toggle':
					input = el( 'input', { type: 'checkbox', role: 'switch', id: fid, class: 'crm-switch__input', checked: !! v, 'aria-describedby': desc, onchange: function () { setValue( f.key, input.checked ); } } );
					var tHint = priceHint( f, { price: f.price } );
					var wrapT = fieldWrap( f, el( 'label', { class: 'crm-switch', for: fid }, [
						input,
						el( 'span', { class: 'crm-switch__track', 'aria-hidden': 'true' } ),
						el( 'span', { class: 'crm-switch__text', text: f.placeholder || f.label } ),
						tHint ? el( 'span', { class: 'crm-choice__price', text: tHint } ) : null
					] ) );
					// The switch text carries the label; keep the visible heading only when a separate caption is set.
					if ( ! f.placeholder ) {
						var lab = wrapT.querySelector( '.crm-label' );
						var tipBtn = lab && lab.querySelector( '.crm-tip' );
						if ( tipBtn ) { wrapT.querySelector( '.crm-switch' ).insertAdjacentElement( 'afterend', tipBtn ); wrapT.classList.add( 'has-tip' ); input.removeAttribute( 'aria-labelledby' ); }
						if ( lab ) { lab.remove(); }
					}
					return wrapT;

				

				case 'date':
					var calD = calendar( f, fid, desc );
					return fieldWrap( f, calD.node, { update: calD.update } );

				case 'text':
					input = el( 'input', { type: 'text', id: fid, class: 'crm-input', value: v, placeholder: f.placeholder || null, 'aria-describedby': desc, oninput: function () { setText( f.key, input.value ); } } );
					return fieldWrap( f, input );

				case 'textarea':
					input = el( 'textarea', { id: fid, class: 'crm-input', rows: 4, placeholder: f.placeholder || null, 'aria-describedby': desc, oninput: function () { setText( f.key, input.value ); } } );
					input.value = v;
					return fieldWrap( f, input );

				case 'address':
					input = el( 'textarea', { id: fid, class: 'crm-input crm-address', rows: 2, autocomplete: 'street-address', placeholder: f.placeholder || null, 'aria-describedby': desc, oninput: function () { setText( f.key, input.value ); } } );
					input.value = v;
					return fieldWrap( f, input );

				case 'quantity':
					return renderQuantity( f, fid, desc );

				case 'time':
					return renderTime( f, fid, desc );

				

				case 'formula':
					out = el( 'output', { class: 'crm-formula', id: fid } );
					var updF = function () {
						var x = varOf( f.key );
						out.textContent = f.format === 'currency' ? money( x ) : E.formatNumber( x, f.decimals ) + ( f.unit ? ' ' + f.unit : '' );
					};
					return fieldWrap( f, out, { update: updF } );

				case 'constant':
					// Fixed amount: never shown to visitors, only tracked for visibility.
					var cw = el( 'div', { class: 'crm-field crm-field--constant', hidden: true, 'data-key': f.key } );
					nodes[ f.key ] = { wrap: cw, err: el( 'span' ), fixed: true };
					return cw;

				case 'heading':
					var hw = el( 'div', { class: 'crm-field crm-field--heading', 'data-key': f.key }, [
						f.label ? el( 'h3', { class: 'crm-heading', text: f.label } ) : null,
						f.content ? ( function () { var c = safeHtml( f.content ); c.className = 'crm-content'; return c; } )() : null
					] );
					nodes[ f.key ] = { wrap: hw, err: el( 'span' ) };
					return hw;
			}
			return el( 'div' );
		}

		/* ---------- options with a count ---------- */

		function blankish( x ) { return x === '' || x === null || x === undefined; }

		/* Price of one unit of an option, as shown next to it. */
		function qtyPrice( f, o ) {
			if ( ! D.showOptionPrices ) { return ''; }
			var kind = E.kindOf( o );
			if ( kind === 'tbd' ) { return D.tbdLabel || ''; }
			if ( ! o.price ) { return ''; }
			return ( kind === 'from' ? ( D.fromLabel || '' ) + ' ' : '' ) + money( o.price ) + ( f.unitLabel ? ' / ' + f.unitLabel : '' );
		}

		function renderQuantity( f, fid, desc ) {
			var total = el( 'p', { class: 'crm-qty__total' } );
			var inputs = [];
			var rows = ( f.options || [] ).map( function ( o, idx ) {
				var lo = blankish( o.min ) ? 0 : Math.max( 0, Math.floor( +o.min ) );
				var hi = blankish( o.max ) ? null : Math.floor( +o.max );
				var set = function ( raw ) {
					var q = Math.max( 0, Math.floor( +raw || 0 ) );
					if ( hi !== null && q > hi ) { q = hi; }
					var cur = Object.assign( {}, getVal( f.key ) || {} );
					if ( q > 0 ) { cur[ o.id ] = q; } else { delete cur[ o.id ]; }
					setValue( f.key, cur );
				};
				var inp = el( 'input', { type: 'number', id: idx ? fid + '-' + idx : fid, class: 'crm-input crm-qty__input', inputmode: 'numeric', min: 0, max: hi, step: 1, 'aria-label': o.label, 'aria-describedby': desc,
					oninput: function () { set( inp.value ); }, onblur: function () { paint(); } } );
				inputs.push( { o: o, inp: inp } );
				// From nothing the first step goes straight to the smallest allowed count, and back to nothing below it.
				var stepBy = function ( dir ) {
					var cur = Math.floor( +inp.value || 0 ), n;
					if ( dir > 0 ) { n = cur === 0 && lo > 1 ? lo : cur + 1; } else { n = cur <= lo && lo > 1 ? 0 : cur - 1; }
					set( n );
				};
				var price = qtyPrice( f, o );
				return el( 'div', { class: 'crm-qty__row' }, [
					o.imageUrl ? el( 'span', { class: 'crm-qty__media' }, [ el( 'img', { src: o.imageUrl, alt: '', loading: 'lazy' } ) ] ) : null,
					el( 'div', { class: 'crm-qty__body' }, [
						el( 'span', { class: 'crm-qty__label', text: o.label } ),
						o.description ? el( 'span', { class: 'crm-qty__desc', text: o.description } ) : null,
						price ? el( 'span', { class: 'crm-qty__price', text: price } ) : null
					] ),
					el( 'div', { class: 'crm-stepper crm-stepper--sm' }, [
						el( 'button', { type: 'button', class: 'crm-stepper__btn', 'aria-label': T.decrease + ': ' + o.label, onclick: function () { stepBy( -1 ); } }, [ '−' ] ),
						inp,
						el( 'button', { type: 'button', class: 'crm-stepper__btn', 'aria-label': T.increase + ': ' + o.label, onclick: function () { stepBy( 1 ); } }, [ '+' ] )
					] )
				] );
			} );
			function paint() {
				var v = getVal( f.key ) || {}, n = 0;
				inputs.forEach( function ( x ) {
					var q = Math.floor( +v[ x.o.id ] || 0 );
					n += q;
					if ( document.activeElement !== x.inp ) { x.inp.value = q > 0 ? String( q ) : ''; }
					x.inp.closest( '.crm-qty__row' ).classList.toggle( 'is-chosen', q > 0 );
				} );
				var limits = ! blankish( f.minTotal ) || ! blankish( f.maxTotal );
				total.textContent = ! limits || n === 0 ? '' : blankish( f.maxTotal ) ? ( T.qtyTotal || '%d' ).replace( '%d', n ) : ( T.qtyOfMax || '%1$d / %2$d' ).replace( '%1$d', n ).replace( '%2$d', f.maxTotal );
				total.hidden = ! total.textContent;
			}
			paint();
			return fieldWrap( f, el( 'div', { class: 'crm-qty' }, rows.concat( [ total ] ) ), { group: true, update: paint } );
		}

		/* ---------- time of day ---------- */

		function hhmm( m ) { return pad( Math.floor( m / 60 ) ) + ':' + pad( m % 60 ); }
		function fmtTime( m ) {
			try { return new Intl.DateTimeFormat( G.locale || undefined, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' } ).format( new Date( m * 60000 ) ); } catch ( e ) { return hhmm( m ); }
		}
		function weekdayOf( day ) { var dn = E.dayNumber( day ); return dn === null ? null : new Date( dn * 86400000 ).getUTCDay(); }

		function renderTime( f, fid, desc ) {
			var hint = el( 'p', { class: 'crm-time__hint' } );
			var hasHours = ( f.hours || [] ).some( Boolean );
			// Opening window for the linked day; without a date, the widest one of the week.
			var windowFor = function ( day ) {
				var wd = weekdayOf( day );
				if ( wd !== null ) { return E.hoursOn( f, wd ); }
				var lo = null, hi = null;
				for ( var d = 0; d < 7; d++ ) {
					var w = E.hoursOn( f, d );
					if ( w ) { lo = lo === null ? w[ 0 ] : Math.min( lo, w[ 0 ] ); hi = hi === null ? w[ 1 ] : Math.max( hi, w[ 1 ] ); }
				}
				return lo === null ? null : [ lo, hi ];
			};
			var flag = function ( v, l ) {
				// A time that stopped fitting (the date changed) is flagged at once.
				if ( v && nodes[ f.key ] && ! errors[ f.key ] && E.timeIssue( f, v, l.day, l.duration ) ) { errors[ f.key ] = T.timeClosed || ''; showError( f.key ); }
			};
			if ( f.timeMode === 'slot' ) {
				var box = el( 'div', { class: 'crm-slots', role: 'radiogroup', 'aria-describedby': desc } );
				var paintSlots = function () {
					box.innerHTML = '';
					var l = timeLinks( f.key ), w = hasHours ? windowFor( l.day ) : [ 0, 1440 ], v = getVal( f.key ), step = +f.timeStep || 30;
					if ( f.dateField && ! l.day ) { hint.textContent = T.pickDateFirst || ''; box.hidden = true; return; }
					if ( ! w ) { hint.textContent = T.closedDay || ''; box.hidden = true; return; }
					box.hidden = false;
					var any = false;
					for ( var m = w[ 0 ]; m < w[ 1 ]; m += step ) {
						var t = hhmm( m );
						var off = !! E.timeIssue( f, t, l.day, l.duration );
						if ( ! off ) { any = true; }
						box.appendChild( el( 'button', { type: 'button', class: 'crm-slot' + ( v === t ? ' is-selected' : '' ), role: 'radio', 'aria-checked': v === t ? 'true' : 'false', disabled: off, text: fmtTime( m ),
							onclick: ( function ( tt ) { return function () { setValue( f.key, getVal( f.key ) === tt ? '' : tt ); }; } )( t ) } ) );
					}
					hint.textContent = any ? '' : T.noSlots || '';
					flag( v, l );
				};
				paintSlots();
				return fieldWrap( f, el( 'div', { class: 'crm-time crm-time--slots' }, [ box, hint ] ), { group: true, update: paintSlots } );
			}
			var input = el( 'input', { type: 'time', id: fid, class: 'crm-input crm-time__input', step: ( +f.timeStep || 30 ) * 60, 'aria-describedby': desc, onchange: function () { setValue( f.key, input.value ); } } );
			input.value = getVal( f.key ) || '';
			var upd = function () {
				var l = timeLinks( f.key ), w = windowFor( l.day );
				if ( hasHours && w ) { input.min = hhmm( w[ 0 ] ); input.max = hhmm( w[ 1 ] ); } else { input.removeAttribute( 'min' ); input.removeAttribute( 'max' ); }
				hint.textContent = ! hasHours ? '' : w ? ( T.openHours || '' ).replace( '%1$s', fmtTime( w[ 0 ] ) ).replace( '%2$s', fmtTime( w[ 1 ] ) ) : ( f.dateField && ! l.day ? '' : T.closedDay || '' );
				hint.hidden = ! hint.textContent;
				flag( getVal( f.key ), l );
			};
			upd();
			return fieldWrap( f, el( 'div', { class: 'crm-time' }, [ input, hint ] ), { update: upd } );
		}

		/* ---------- repeatable group ---------- */

		/* A group fixed at exactly one item is just a set of fields: no item card, number, add or remove. */
		function singleItem( f ) { return !! f.single; }

		

		
		

		/** Native min/max for date inputs; weekdays and blocked dates are checked on change. */
		function dateLimits( f ) {
			return {
				min: aheadDate( f.minAhead ),
				max: f.maxAhead !== '' && f.maxAhead !== undefined && f.maxAhead !== null ? aheadDate( f.maxAhead ) : null
			};
		}

		/* ---------- calendar ---------- */

		/*
		 * Own calendar instead of the browser's date picker: the browser can only limit the first and
		 * the last day, it cannot switch off closed weekdays or taken dates. Days that would fail
		 * E.dateIssue() cannot be picked here, so the visitor never chooses a date just to get an error.
		 */
		function calendar( f, fid, desc ) {
			var isRange = false;
			
			var single = isRange ? Object.assign( {}, f, { type: 'date' } ) : f;
			var today = todayStr();
			var tDay = E.dayNumber( today );
			var weekStart = ( +G.weekStart || 0 ) % 7;
			var isOpen = false, picking = 'from', view = null, focusDay = null, cells = [];
			var limits = dateLimits( f );
			var minDay = limits.min ? E.dayNumber( limits.min ) : null;
			var maxDay = limits.max ? E.dayNumber( limits.max ) : null;

			function get( which ) { var v = getVal( f.key ); return isRange ? ( ( v && v[ which ] ) || '' ) : ( typeof v === 'string' ? v : '' ); }
			function utc( d ) { return new Date( d * 86400000 ); }
			function intl( o, d ) { try { return new Intl.DateTimeFormat( G.locale || undefined, Object.assign( { timeZone: 'UTC' }, o ) ).format( d ); } catch ( e ) { return ''; } }

			/* Can this day be picked right now? */
			function off( d ) {
				var str = E.dayString( d );
				if ( ! isRange ) { return !! E.dateIssue( f, str, today ); }
				var from = E.dayNumber( get( 'from' ) );
				if ( picking === 'to' && from !== null && d >= from ) {
					if ( d === from && f.countMode !== 'days' ) { return true; }
					return !! E.dateIssue( f, { from: get( 'from' ), to: str }, today );
				}
				return !! E.dateIssue( single, str, today );
			}

			var title = el( 'div', { class: 'crm-cal__title', 'aria-live': 'polite' } );
			var prev = el( 'button', { type: 'button', class: 'crm-cal__nav', 'aria-label': T.prevMonth || '', onclick: function () { shift( -1 ); } }, [ '‹' ] );
			var next = el( 'button', { type: 'button', class: 'crm-cal__nav', 'aria-label': T.nextMonth || '', onclick: function () { shift( 1 ); } }, [ '›' ] );
			var grid = el( 'div', { class: 'crm-cal__grid', role: 'grid', onkeydown: onKey } );
			var hint = el( 'p', { class: 'crm-cal__hint' } );
			var clear = el( 'button', { type: 'button', class: 'crm-cal__clear', onclick: function () {
				setValue( f.key, isRange ? { from: '', to: '' } : '' );
				picking = 'from';
				update();
				draw();
			} }, [ T.clear || '' ] );
			var pop = el( 'div', { class: 'crm-cal', role: 'dialog', 'aria-label': ( f.label || T.pickDate || '' ), hidden: true }, [
				el( 'div', { class: 'crm-cal__head' }, [ prev, title, next ] ),
				el( 'div', { class: 'crm-cal__week', 'aria-hidden': 'true' }, [ 0, 1, 2, 3, 4, 5, 6 ].map( function ( i ) {
					// 7 January 2024 was a Sunday.
					return el( 'span', { text: intl( { weekday: 'short' }, new Date( Date.UTC( 2024, 0, 7 + ( ( i + weekStart ) % 7 ) ) ) ) } );
				} ) ),
				grid,
				el( 'div', { class: 'crm-cal__foot' }, [ hint, clear ] )
			] );

			function trigger( which, sub ) {
				var text = el( 'span', { class: 'crm-datebtn__text' } );
				var btn = el( 'button', {
					type: 'button', class: 'crm-input crm-datebtn', id: which === 'to' ? null : fid, 'aria-haspopup': 'dialog', 'aria-expanded': 'false',
					'aria-describedby': which === 'to' ? null : desc,
					onclick: function () { if ( isOpen && picking === which ) { close(); } else { show( which ); } }
				}, [ text, el( 'span', { class: 'crm-datebtn__icon', 'aria-hidden': 'true' } ) ] );
				return { btn: btn, text: text, which: which, sub: sub };
			}
			var trigs = isRange ? [ trigger( 'from', T.from ), trigger( 'to', T.to ) ] : [ trigger( 'from', '' ) ];

			function update() {
				trigs.forEach( function ( t ) {
					var val = get( t.which );
					t.text.textContent = val ? fmtDate( val ) : ( T.pickDate || '' );
					t.btn.classList.toggle( 'is-empty', ! val );
					t.btn.classList.toggle( 'is-active', isOpen && picking === t.which );
					t.btn.setAttribute( 'aria-expanded', isOpen && picking === t.which ? 'true' : 'false' );
					t.btn.setAttribute( 'aria-label', ( f.label || '' ) + ( t.sub ? ' — ' + t.sub : '' ) + ': ' + ( val ? fmtDate( val ) : ( T.pickDate || '' ) ) );
				} );
				clear.hidden = ! get( 'from' );
				hint.textContent = isRange ? ( picking === 'to' && get( 'from' ) ? T.pickEnd || '' : T.pickStart || '' ) : '';
			}

			function monthOf( d ) { var x = utc( d ); return { y: x.getUTCFullYear(), m: x.getUTCMonth() }; }

			function show( which ) {
				picking = isRange && which === 'to' && get( 'from' ) ? 'to' : 'from';
				var start = E.dayNumber( get( picking ) );
				if ( start === null ) { start = E.dayNumber( get( 'from' ) ); }
				if ( start === null ) { start = Math.max( tDay, minDay === null ? tDay : minDay ); }
				focusDay = start;
				view = monthOf( start );
				isOpen = true;
				pop.hidden = false;
				document.addEventListener( 'pointerdown', outside, true );
				update();
				draw();
			}

			function close( refocus ) {
				if ( ! isOpen ) { return; }
				isOpen = false;
				pop.hidden = true;
				document.removeEventListener( 'pointerdown', outside, true );
				update();
				if ( refocus ) { ( trigs[ picking === 'to' && trigs[ 1 ] ? 1 : 0 ].btn ).focus( { preventScroll: true } ); }
			}

			function outside( e ) {
				var path = e.composedPath ? e.composedPath() : [];
				if ( path.indexOf( box ) < 0 ) { close(); }
			}

			function shift( n ) {
				var d = new Date( Date.UTC( view.y, view.m + n, 1 ) );
				view = { y: d.getUTCFullYear(), m: d.getUTCMonth() };
				focusDay = null;
				draw();
			}

			function draw() {
				var first = Date.UTC( view.y, view.m, 1 ) / 86400000;
				var len = new Date( Date.UTC( view.y, view.m + 1, 0 ) ).getUTCDate();
				var lead = ( utc( first ).getUTCDay() - weekStart + 7 ) % 7;
				title.textContent = intl( { month: 'long', year: 'numeric' }, utc( first ) );
				prev.disabled = minDay !== null && first <= minDay;
				next.disabled = maxDay !== null && first + len - 1 >= maxDay;
				grid.textContent = '';
				cells = [];
				var i, row = null;
				// The day that takes focus with Tab: the remembered one, else the first that can be picked.
				var tab = focusDay !== null && focusDay >= first && focusDay < first + len ? focusDay : null;
				if ( tab === null ) { for ( i = 0; i < len; i++ ) { if ( ! off( first + i ) ) { tab = first + i; break; } } }
				if ( tab === null ) { tab = first; }
				for ( i = 0; i < lead + len; i++ ) {
					if ( i % 7 === 0 ) { row = el( 'div', { class: 'crm-cal__row', role: 'row' } ); grid.appendChild( row ); }
					if ( i < lead ) { row.appendChild( el( 'span', { class: 'crm-cal__pad', role: 'gridcell' } ) ); continue; }
					( function ( d ) {
						var b = el( 'button', {
							type: 'button', class: 'crm-cal__day', role: 'gridcell', tabindex: d === tab ? '0' : '-1',
							'aria-label': fmtDate( E.dayString( d ) ),
							onclick: function () { pick( d ); },
							onmouseenter: function () { paint( d ); }
						}, [ String( utc( d ).getUTCDate() ) ] );
						cells.push( { d: d, node: b } );
						row.appendChild( b );
					} )( first + i - lead );
				}
				paint( null );
			}

			/* Classes only: selected days, the chosen range and (while choosing the end) the range under the pointer. */
			function paint( hover ) {
				var from = E.dayNumber( get( 'from' ) );
				var to = isRange ? E.dayNumber( get( 'to' ) ) : null;
				if ( isRange && picking === 'to' && from !== null && to === null && hover !== null && hover > from && ! off( hover ) ) { to = hover; }
				cells.forEach( function ( c ) {
					var dis = off( c.d );
					var sel = c.d === from || ( isRange && c.d === to );
					c.node.classList.toggle( 'is-off', dis );
					c.node.classList.toggle( 'is-selected', sel );
					c.node.classList.toggle( 'is-between', isRange && from !== null && to !== null && c.d > from && c.d < to );
					c.node.classList.toggle( 'is-today', c.d === tDay );
					if ( dis ) { c.node.setAttribute( 'aria-disabled', 'true' ); } else { c.node.removeAttribute( 'aria-disabled' ); }
					if ( sel ) { c.node.setAttribute( 'aria-selected', 'true' ); } else { c.node.removeAttribute( 'aria-selected' ); }
				} );
			}

			function pick( d ) {
				if ( off( d ) ) { return; }
				var str = E.dayString( d );
				focusDay = d;
				if ( ! isRange ) { setValue( f.key, str ); update(); close( true ); return; }
				var from = E.dayNumber( get( 'from' ) );
				if ( picking === 'to' && from !== null && d >= from ) {
					setValue( f.key, { from: get( 'from' ), to: str } );
					update();
					close( true );
					return;
				}
				// A new first day (also when an earlier day is chosen as the end).
				setValue( f.key, { from: str, to: '' } );
				picking = 'to';
				update();
				draw();
				focusCell( d );
			}

			function focusCell( d ) {
				cells.some( function ( c ) { if ( c.d === d ) { c.node.focus( { preventScroll: true } ); return true; } return false; } );
			}

			function onKey( e ) {
				var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ e.key ];
				var cur = null;
				cells.some( function ( c ) { if ( c.node === e.target ) { cur = c.d; return true; } return false; } );
				if ( cur === null ) { return; }
				var to = null;
				if ( step ) { to = cur + step; }
				else if ( e.key === 'PageUp' || e.key === 'PageDown' ) {
					var x = utc( cur ), n = e.key === 'PageUp' ? -1 : 1;
					var last = new Date( Date.UTC( x.getUTCFullYear(), x.getUTCMonth() + n + 1, 0 ) ).getUTCDate();
					to = Date.UTC( x.getUTCFullYear(), x.getUTCMonth() + n, Math.min( x.getUTCDate(), last ) ) / 86400000;
				}
				else if ( e.key === 'Home' ) { to = cur - ( ( utc( cur ).getUTCDay() - weekStart + 7 ) % 7 ); }
				else if ( e.key === 'End' ) { to = cur + 6 - ( ( utc( cur ).getUTCDay() - weekStart + 7 ) % 7 ); }
				if ( to === null ) { return; }
				e.preventDefault();
				if ( ( minDay !== null && to < minDay ) || ( maxDay !== null && to > maxDay ) ) { return; }
				focusDay = to;
				var mo = monthOf( to );
				if ( mo.y !== view.y || mo.m !== view.m ) { view = mo; draw(); }
				else { cells.forEach( function ( c ) { c.node.setAttribute( 'tabindex', c.d === to ? '0' : '-1' ); } ); }
				focusCell( to );
			}

			var box = el( 'div', { class: 'crm-datebox' + ( isRange ? ' crm-datebox--range' : '' ) }, [
				isRange
					? el( 'div', { class: 'crm-daterange' }, trigs.map( function ( t ) { return el( 'div', { class: 'crm-sub' }, [ el( 'span', { text: t.sub } ), t.btn ] ); } ) )
					: trigs[ 0 ].btn,
				pop
			] );
			box.addEventListener( 'keydown', function ( e ) { if ( e.key === 'Escape' && isOpen ) { e.preventDefault(); close( true ); } } );
			update();
			return { node: box, update: update };
		}

		/* ---------- contact form ---------- */

		var cNodes = {};
		function renderForm() {
			var wrap = el( 'div', { class: 'crm-fields' } );
			[ 'name', 'email', 'phone', 'message' ].forEach( function ( k ) {
				var c = F.fields[ k ];
				if ( ! c || ! c.show ) { return; }
				var fid = id + '-c-' + k;
				var attrs = { id: fid, class: 'crm-input', name: k, oninput: function () { contact[ k ] = inp.value; clearC( k ); } };
				if ( k === 'email' ) { attrs.type = 'email'; attrs.autocomplete = 'email'; }
				if ( k === 'phone' ) { attrs.type = 'tel'; attrs.autocomplete = 'tel'; }
				if ( k === 'name' ) { attrs.type = 'text'; attrs.autocomplete = 'name'; }
				var inp = el( k === 'message' ? 'textarea' : 'input', attrs );
				if ( k === 'message' ) { inp.rows = 4; }
				inp.value = contact[ k ];
				var err = el( 'p', { class: 'crm-error', role: 'alert' } );
				var w = el( 'div', { class: 'crm-field' + ( k === 'name' || k === 'email' || k === 'phone' ? ' crm-field--half' : '' ) }, [
					el( 'label', { class: 'crm-label', for: fid }, [ c.label, c.required ? el( 'span', { class: 'crm-req', 'aria-hidden': 'true', text: '*' } ) : null ] ),
					inp, err
				] );
				err.id = fid + '-err';
				inp.setAttribute( 'aria-describedby', err.id );
				if ( c.required ) { inp.setAttribute( 'aria-required', 'true' ); }
				cNodes[ k ] = { wrap: w, err: err, input: inp };
				wrap.appendChild( w );
			} );
			( F.extra || [] ).forEach( function ( x ) {
				var k = 'x_' + x.id;
				var fid = id + '-c-' + k;
				var err = el( 'p', { class: 'crm-error', role: 'alert', id: fid + '-err' } );
				var inp, body;
				if ( x.type === 'checkbox' ) {
					inp = el( 'input', { type: 'checkbox', class: 'crm-check', id: fid, checked: !! contact[ k ], onchange: function () { contact[ k ] = inp.checked; clearC( k ); } } );
					body = el( 'div', { class: 'crm-consent' }, [ el( 'label', { for: fid }, [ inp, el( 'span', null, [ x.label, x.required ? el( 'span', { class: 'crm-req', 'aria-hidden': 'true', text: '*' } ) : null ] ) ] ) ] );
				} else {
					if ( x.type === 'select' ) {
						inp = el( 'select', { id: fid, class: 'crm-input crm-select', onchange: function () { contact[ k ] = inp.value; clearC( k ); } },
							[ el( 'option', { value: '', text: '—' } ) ].concat( String( x.options || '' ).split( '\n' ).filter( Boolean ).map( function ( o ) {
								return el( 'option', { value: o, selected: contact[ k ] === o, text: o } );
							} ) ) );
					} else {
						inp = el( x.type === 'textarea' ? 'textarea' : 'input', { id: fid, class: 'crm-input', type: x.type === 'textarea' ? null : 'text', oninput: function () { contact[ k ] = inp.value; clearC( k ); } } );
						if ( x.type === 'textarea' ) { inp.rows = 3; }
						inp.value = contact[ k ] || '';
					}
					body = el( 'div', null, [ el( 'label', { class: 'crm-label', for: fid }, [ x.label, x.required ? el( 'span', { class: 'crm-req', 'aria-hidden': 'true', text: '*' } ) : null ] ), inp ] );
				}
				inp.setAttribute( 'aria-describedby', fid + '-err' );
				if ( x.required ) { inp.setAttribute( 'aria-required', 'true' ); }
				var xw = el( 'div', { class: 'crm-field' + ( x.half && x.type !== 'checkbox' ? ' crm-field--half' : '' ) }, [ body, err ] );
				cNodes[ k ] = { wrap: xw, err: err, input: inp, extra: x };
				wrap.appendChild( xw );
			} );
			if ( F.consent ) {
				var cb = el( 'input', { type: 'checkbox', class: 'crm-check', id: id + '-consent', checked: consent, onchange: function () { consent = cb.checked; clearC( 'consent' ); } } );
				var cerr = el( 'p', { class: 'crm-error', role: 'alert' } );
				// The consent line may link to the privacy policy.
				var ctext = safeHtml( F.consentText );
				var cspan = el( 'span' );
				while ( ctext.firstChild ) { cspan.appendChild( ctext.firstChild ); }
				var cw = el( 'div', { class: 'crm-field crm-consent' }, [ el( 'label', { for: id + '-consent' }, [ cb, cspan ] ), cerr ] );
				cNodes.consent = { wrap: cw, err: cerr, input: cb };
				wrap.appendChild( cw );
			}
			if ( useCaptcha ) {
				var box = el( 'div', { class: 'crm-captcha' } );
				var capErr = el( 'p', { class: 'crm-error', role: 'alert' } );
				var capWrap = el( 'div', { class: 'crm-field crm-field--captcha' }, [ box, capErr ] );
				cNodes.captcha = { wrap: capWrap, err: capErr, input: box };
				wrap.appendChild( capWrap );
				mountCaptcha( box );
			}
			// Trap for bots. The name gives browsers and password managers nothing to autofill.
			wrap.appendChild( el( 'div', { class: 'crm-hp', 'aria-hidden': 'true' }, [ el( 'input', { type: 'text', name: 'crm_confirm_' + id, tabindex: '-1', autocomplete: 'off', 'data-lpignore': 'true', 'data-1p-ignore': 'true', class: 'crm-hp-input' } ) ] ) );
			// A real form: Enter sends it, like any other form on the site.
			return el( 'form', { class: 'crm-form', novalidate: true, onsubmit: function ( e ) {
				e.preventDefault();
				var b = navEl.querySelector( '.crm-btn--primary' );
				if ( b && ! b.disabled ) { submit( b ); }
			} }, [ wrap, el( 'button', { type: 'submit', class: 'crm-sr', tabindex: '-1', 'aria-hidden': 'true' }, [ F.buttonText ] ) ] );
		}

		var prevCaptcha = null;
		function mountCaptcha( box ) {
			captchaToken = '';
			if ( captchaId !== null ) { prevCaptcha = captchaId; }
			captchaId = null;
			loadCaptcha().then( function () {
				var api = captchaApi();
				if ( ! api || ! box.isConnected ) { return; }
				// Leaving and re-entering the form step renders a new widget: drop the old one.
				if ( prevCaptcha !== null && typeof api.remove === 'function' ) { try { api.remove( prevCaptcha ); } catch ( e ) {} }
				prevCaptcha = null;
				captchaId = api.render( box, {
					sitekey: G.captcha.siteKey,
					callback: function ( t ) { captchaToken = t; clearC( 'captcha' ); },
					'expired-callback': function () { captchaToken = ''; },
					'error-callback': function () { captchaToken = ''; }
				} );
			} ).catch( function () {} );
		}
		function resetCaptcha() {
			var api = captchaApi();
			captchaToken = '';
			if ( api && captchaId !== null ) { try { api.reset( captchaId ); } catch ( e ) {} }
		}

		function clearC( k ) {
			if ( errors[ 'contact_' + k ] ) { delete errors[ 'contact_' + k ]; setCError( k, '' ); }
		}
		function setCError( k, msg ) {
			var n = cNodes[ k ];
			if ( ! n ) { return; }
			n.err.textContent = msg;
			n.wrap.classList.toggle( 'has-error', !! msg );
			if ( msg ) { n.input.setAttribute( 'aria-invalid', 'true' ); } else { n.input.removeAttribute( 'aria-invalid' ); }
		}

		/* ---------- progress + nav ---------- */

		var progressEl = el( 'ol', { class: 'crm-progress' } );
		function renderProgress() {
			if ( phase !== 'calc' ) { return; }
			var list = panes();
			progressEl.hidden = list.length < 2;
			progressEl.innerHTML = '';
			list.forEach( function ( p, i ) {
				progressEl.appendChild( el( 'li', {
					class: 'crm-progress__item' + ( i === paneIndex ? ' is-current' : '' ) + ( i < paneIndex ? ' is-done' : '' ),
					'aria-current': i === paneIndex ? 'step' : null
				}, [ el( 'span', { class: 'crm-progress__num', text: String( i + 1 ) } ), el( 'span', { class: 'crm-progress__title', text: p.step.title || T.stepFallback || '' } ) ] ) );
			} );
		}

		function validatePane( p ) {
			var ok = true, first = null;
			if ( p.type === 'step' ) {
				stepFields( p.step.id ).forEach( function ( f ) {
					var msg = fieldMsg( f );
					errors[ f.key ] = msg;
					if ( ! msg ) { delete errors[ f.key ]; }
					showError( f.key );
					if ( msg ) { ok = false; first = first || nodes[ f.key ].wrap; }
				} );
			} else {
				Object.keys( cNodes ).forEach( function ( k ) {
					var msg = '';
					if ( k === 'consent' ) { msg = consent ? '' : T.required; }
					else if ( k === 'captcha' ) { msg = captchaToken ? '' : T.captcha; }
					else if ( cNodes[ k ].extra ) {
						if ( cNodes[ k ].extra.required && ! String( contact[ k ] === true ? '1' : contact[ k ] || '' ).trim() ) { msg = T.required; }
					}
					else {
						var val = String( contact[ k ] || '' ).trim();
						if ( F.fields[ k ].required && ! val ) { msg = T.required; }
						else if ( k === 'email' && val && ! /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test( val ) ) { msg = T.email; }
					}
					if ( msg ) { errors[ 'contact_' + k ] = msg; ok = false; first = first || cNodes[ k ].wrap; } else { delete errors[ 'contact_' + k ]; }
					setCError( k, msg );
				} );
			}
			if ( first ) {
				var focusable = first.querySelector( 'input,select,textarea,.crm-datebtn' );
				if ( focusable ) { focusable.focus( { preventScroll: true } ); }
				first.scrollIntoView( { behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' } );
			}
			return ok;
		}

		function go( i, focus ) {
			var list = panes();
			paneIndex = Math.max( 0, Math.min( list.length - 1, i ) );
			restored = false;
			renderMain(); markChoices();
			renderSummary();
			if ( focus ) {
				var h = main.querySelector( '.crm-pane__title' ) || main;
				h.setAttribute( 'tabindex', '-1' );
				h.focus( { preventScroll: true } );
				if ( root.getBoundingClientRect().top < 0 ) { root.scrollIntoView( { behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' } ); }
			}
		}

		/* ---------- main area ---------- */

		/* Navigation buttons. Rebuilt on every change, because steps can appear or disappear. */
		var navEl = el( 'div', { class: 'crm-nav' } );
		var currentPane = null;
		function renderNav() {
			if ( ! currentPane || phase !== 'calc' ) { return; }
			var list = panes();
			var ids = list.map( function ( x ) { return x.step.id; } );
			var at = ids.indexOf( currentPane.step.id );
			if ( at > -1 ) { paneIndex = at; }
			var p = currentPane;
			navEl.innerHTML = '';
			if ( paneIndex > 0 ) {
				navEl.appendChild( el( 'button', { type: 'button', class: 'crm-btn crm-btn--ghost', onclick: function () { go( paneIndex - 1, true ); } }, [ D.backText ] ) );
			}
			if ( paneIndex < list.length - 1 ) {
				var nextIsForm = list[ paneIndex + 1 ].type === 'form';
				navEl.appendChild( el( 'button', { type: 'button', class: 'crm-btn crm-btn--primary', disabled: nextIsForm && result.belowMinimum, 'aria-describedby': nextIsForm && result.belowMinimum ? id + '-min' : null, onclick: function () {
					if ( validatePane( p ) ) { go( paneIndex + 1, true ); }
				} }, [ nextIsForm ? D.ctaText : D.nextText ] ) );
			} else if ( p.type === 'form' ) {
				var blocked = { disabled: result.belowMinimum, 'aria-describedby': result.belowMinimum ? id + '-min' : null };
				var submitBtn = el( 'button', Object.assign( { type: 'button', class: 'crm-btn crm-btn--primary', onclick: function () { submit( submitBtn, true ); } }, blocked ), [ sendLabel( true ) ] );
				var askBtn = null;
				
				navEl.appendChild( askBtn ? el( 'div', { class: 'crm-nav__end' }, [ askBtn, submitBtn ] ) : submitBtn );
			}
			navEl.hidden = ! navEl.childNodes.length;
		}

		/* What is paid online right after sending (0 = nothing). */
		function payDue() {
			var due = 0;
			
			return due;
		}
		function sendLabel( pay ) { return pay !== false && payDue() > 0 ? PAY.buttonText || F.buttonText : F.buttonText; }

		function renderMain() {
			main.innerHTML = '';
			nodes = {};
			cNodes = {};
			if ( phase === 'done' ) { return renderDone(); }

			var list = panes();
			if ( ! list.length ) { currentPane = null; return; } // nothing to ask: summary only
			if ( paneIndex >= list.length ) { paneIndex = list.length - 1; }
			var p = list[ paneIndex ];
			if ( p.type === 'form' ) { once( 'form' ); }
			if ( restored ) {
				main.appendChild( el( 'p', { class: 'crm-restored', role: 'status' }, [
					el( 'span', { text: T.restored || '' } ),
					el( 'button', { type: 'button', class: 'crm-link', onclick: function () { startOver(); } }, [ T.startOver ] )
				] ) );
			}
			main.appendChild( progressEl );

			var pane = el( 'section', { class: 'crm-pane' + ( reduceMotion ? '' : ' is-entering' ) } );
			var showTitle = list.length > 1 || p.type === 'form';
			if ( showTitle && ( p.step.title || T.stepFallback ) ) { pane.appendChild( el( 'h3', { class: 'crm-pane__title', text: p.step.title || T.stepFallback } ) ); }
			if ( showTitle && p.step.description ) { pane.appendChild( el( 'p', { class: 'crm-pane__desc', text: p.step.description } ) ); }

			if ( p.type === 'step' ) {
				var grid = el( 'div', { class: 'crm-fields' } );
				fields.forEach( function ( f ) {
					if ( f.step !== p.step.id ) { return; }
					var w = renderField( f );
					w.hidden = f.type === 'constant' || ! visOf( f.key );
					grid.appendChild( w );
				} );
				pane.appendChild( grid );
			} else {
				pane.appendChild( renderForm() );
			}
			main.appendChild( pane );

			currentPane = p;
			saveProgress();
			main.appendChild( navEl );
			renderNav();
			main.appendChild( el( 'p', { class: 'crm-formmsg', role: 'alert' } ) );
			if ( opts.preview && p.type === 'form' ) { main.appendChild( el( 'p', { class: 'crm-note', text: T.preview } ) ); }
			renderProgress();
			// Run updaters for formula / slider outputs.
			Object.keys( nodes ).forEach( function ( k ) { if ( nodes[ k ].update ) { nodes[ k ].update(); } } );
		}

		function renderDone() {
			var st = '';
			
			var title = F.successTitle, text = F.successMessage, extra = null, payBtn = null;
			if ( st === 'checking' ) { title = T.checking; text = ''; }
			
			
			var pdfBtn = null;
			
			
			var icsBtn = null;
			
			main.appendChild( el( 'div', { class: 'crm-done' + ( st === 'pending' ? ' is-pending' : '' ) + ( st === 'checking' ? ' is-checking' : '' ), tabindex: '-1' }, [
				el( 'span', { class: 'crm-done__icon', 'aria-hidden': 'true' } ),
				el( 'h3', { class: 'crm-pane__title', text: title } ),
				text ? el( 'p', { text: text } ) : null,
				extra ? el( 'p', { class: 'crm-done__number', text: extra } ) : null,
				entryNumber ? el( 'p', { class: 'crm-done__number', text: ( T.requestNo || 'Request number: %s' ).replace( '%s', '#' + entryNumber ) } ) : null,
				st === 'checking' ? null : el( 'div', { class: 'crm-nav' }, [
					payBtn,
					pdfBtn,
					icsBtn,
					el( 'button', { type: 'button', class: 'crm-btn crm-btn--ghost', onclick: function () { startOver(); } }, [ T.startOver ] )
				] ),
				el( 'p', { class: 'crm-formmsg', role: 'alert' } )
			] ) );
			main.querySelector( '.crm-done' ).focus( { preventScroll: true } );
		}

		

		/* For analytics and ads: a DOM event on the calculator and, when Google Tag Manager is present, a dataLayer event. */
		/**
		 * One event, three audiences: a DOM event for developers (snqc:view, snqc:submitted…),
		 * Google Analytics 4 through gtag() when it is on the page, otherwise Google Tag Manager through dataLayer.
		 */
		function pushEvent( name, detail ) {
			if ( ! name || opts.preview ) { return; }
			detail = Object.assign( { id: data.id, calculator: data.title || '' }, detail || {} );
			try { host.dispatchEvent( new CustomEvent( name.replace( '_', ':' ), { bubbles: true, composed: true, detail: detail } ) ); } catch ( e ) {}
			
		}

		function startOver() {
			phase = 'calc'; entryNumber = null; paneIndex = 0; restored = false;
			
			fields.forEach( function ( f ) { values[ f.key ] = initialValue( f ); } );
			errors = {};
			contact = { name: '', email: '', phone: '', message: '' }; consent = false;
			clearProgress();
			recompute(); go( 0, true );
		}

		/* ---------- summary ---------- */

		/* The field a summary line comes from: a top-level field, or a child of the given group. */
		function lineField( l, scope ) {
			return ( scope || fields ).filter( function ( x ) { return x.key === l.key; } )[ 0 ] || {};
		}
		function lineDetail( l, scope ) {
			switch ( l.type ) {
				case 'number': case 'slider': return fmtVal( l.value, l.unit ) + ( l.rate !== null && l.rate !== undefined ? ' × ' + money( l.rate ) : '' );
				case 'toggle': return l.factor !== null && l.factor !== undefined ? pct( l.factor ) : T.yes;
				
				case 'formula':
					var ff = lineField( l, scope );
					return ff.format === 'currency' ? money( l.value ) : fmtVal( l.value, l.unit, ff.decimals );
				case 'quantity':
					return ( l.qty || [] ).map( function ( q ) { return q.qty + ' × ' + q.label + ( q.kind === 'tbd' ? ' (' + D.tbdLabel + ')' : '' ); } ).join( ', ' );
				case 'date':
					var dl = dateLabels( l.options );
					return dl + ( l.factor !== null && l.factor !== undefined ? ( dl ? ' · ' : '' ) + pct( l.factor ) : '' );
				
			}
			return ( l.options || [] ).join( ', ' ) + ( l.factor !== null && l.factor !== undefined ? ' · ' + pct( l.factor ) : '' );
		}
		/* Season names as set by the owner; "weekend" and "rush" are the built-in ones. */
		function dateLabels( labels ) {
			return ( labels || [] ).map( function ( x ) { return x === 'weekend' ? T.weekend || '' : x === 'rush' ? T.rush || '' : x; } ).filter( Boolean ).join( ', ' );
		}
		/* Amount text of a line: "from" when the price can still rise, the TBC label when unknown. */
		function amountText( l, cost ) {
			if ( l.tbd && Math.abs( cost ) < 0.004 ) { return D.tbdLabel || ''; }
			return ( l.approx || l.tbd ? ( D.fromLabel || '' ) + ' ' : '' ) + money( cost );
		}
		/* One summary line per group item: "Room 1 · Kitchen", its answers, its subtotal. */
		function itemRows( l ) {
			var gf = fieldOf( l.key ) || {};
			return ( l.items || [] ).map( function ( it, i ) {
				return {
					label: singleItem( gf ) ? l.label : ( gf.itemLabel || l.label || T.item ) + ' ' + ( i + 1 ) + ( it.name ? ' · ' + it.name : '' ),
					detail: it.lines.map( function ( il ) { var d = lineDetail( il, gf.fields || [] ); return il.label + ( d ? ': ' + d : '' ) + ( il.tbd ? ' (' + D.tbdLabel + ')' : '' ); } ).join( ' · ' ),
					right: l.cost === null ? '' : amountText( { approx: it.approx, tbd: it.tbd.length > 0 }, it.cost ),
					info: l.cost === null
				};
			} );
		}

		/** Helper results (e.g. "Savings per year") are not charges: shown apart, below the total. */
		function isExtra( l ) {
			var lf = fieldOf( l.key ) || {};
			return l.type === 'formula' && l.cost === null && lf.format === 'currency';
		}
		function costLines() { return result.lines.filter( function ( l ) { return ! isExtra( l ); } ); }
		/* Receipt rows: {label, detail, right, info}; a group becomes one row per item or one for all. */
		function receiptRows() {
			var rows = [];
			costLines().forEach( function ( l ) {
				
				var v = lineView( l );
				rows.push( { label: l.label, detail: v.detail, right: v.right, info: v.info } );
			} );
			
			if ( result.smallOrderFee > 0 ) {
				rows.push( { label: cfg.calc.smallOrderLabel || '', detail: ( T.smallOrder || '' ).replace( '%s', money( cfg.calc.smallOrderBelow ) ), right: money( result.smallOrderFee ), info: false } );
			}
			return rows;
		}
		function extraLines() { return result.lines.filter( isExtra ); }

		/** What a summary line shows: amount on the right, explanation underneath. */
		function lineView( l ) {
			if ( l.factor !== null && l.factor !== undefined ) {
				var sur = l.surcharge || 0;
				return {
					right: Math.abs( sur ) > 0.004 ? ( sur > 0 ? '+' : '−' ) + money( Math.abs( sur ) ) : pct( l.factor ),
					detail: l.type === 'toggle' ? pct( l.factor ) : lineDetail( l ),
					info: false
				};
			}
			// A chosen option that costs nothing ("Our office", "Standard") is an answer, not a "€0.00" charge.
			if ( l.cost !== null && ! l.tbd && Math.abs( l.cost ) < 0.004 && [ 'radio', 'select', 'checkbox', 'imagechoice' ].indexOf( l.type ) > -1 ) { return { right: lineDetail( l ), detail: '', info: true }; }
			if ( l.cost === null ) { return l.tbd ? { right: D.tbdLabel || '', detail: lineDetail( l ), info: false } : { right: lineDetail( l ), detail: '', info: true }; }
			var lf = fieldOf( l.key ) || {};
			var detail = ( l.type === 'formula' && lf.format === 'currency' ) || l.type === 'constant' || ( l.type === 'toggle' && ! l.factor ) ? '' : lineDetail( l );
			return { right: amountText( l, l.cost ), detail: detail, info: false };
		}

		/** Minimum amount, marked "excl. VAT" when tax is added on top (the minimum applies before tax). */
		function minLabel() {
			var c = cfg.calc;
			return money( c.minimum ) + ( c.taxMode === 'add' && c.taxRate > 0 ? ' ' + ( T.exclTax || 'excl. %s' ).replace( '%s', c.taxLabel ) : '' );
		}

		function totalsRows() {
			var c = cfg.calc, rows = [];
			if ( result.minimumApplied ) {
				rows.push( [ D.minimumNote + ' (' + minLabel() + ')', '+' + money( result.minimumTopUp ) ] );
			}
			if ( Math.abs( result.rounding || 0 ) > 0.004 ) {
				rows.push( [ T.rounding || 'Rounding', ( result.rounding > 0 ? '+' : '−' ) + money( Math.abs( result.rounding ) ) ] );
			}
			if ( c.taxRate > 0 && c.taxMode === 'add' ) {
				rows.push( [ D.subtotalLabel, money( result.net ) ] );
				rows.push( [ c.taxLabel + ' ' + E.formatNumber( c.taxRate, 2 ) + '%', money( result.tax ) ] );
			} else if ( c.taxRate > 0 && c.taxMode === 'included' ) {
				rows.push( [ ( T.inclTax || 'incl. %s' ).replace( '%s', c.taxLabel + ' ' + E.formatNumber( c.taxRate, 2 ) + '%' ), money( result.tax ) ] );
			}
			return rows;
		}

		/* A calculator that takes payment sells at the exact price: no range (the builder preview has the raw settings). */
		function isRange() { return PAY.mode === 'none' && result.low !== result.high; }

		

		var sTotal;
		function renderSummary() {
			summary.innerHTML = '';
			var hasCost = result.lines.some( function ( l ) { return l.cost; } ) || result.total !== 0;
			var receipt = el( 'div', { class: 'crm-receipt' } );
			receipt.appendChild( el( 'h3', { class: 'crm-receipt__title', text: D.summaryTitle } ) );

			if ( D.showBreakdown && result.lines.length ) {
				receipt.appendChild( el( 'ul', { class: 'crm-lines' }, receiptRows().map( function ( v ) {
					return el( 'li', { class: 'crm-line' }, [
						el( 'span', { class: 'crm-line__label', text: v.label } ),
						el( 'span', { class: 'crm-line__leader', 'aria-hidden': 'true' } ),
						el( 'span', { class: 'crm-line__value' + ( v.info ? ' is-info' : '' ), text: v.right } ),
						v.detail ? el( 'span', { class: 'crm-line__detail', text: v.detail } ) : null
					] );
				} ) ) );
			}

			if ( ! hasCost ) {
				receipt.appendChild( el( 'p', { class: 'crm-receipt__empty', text: T.empty } ) );
			}

			var rows = totalsRows();
			if ( rows.length ) {
				receipt.appendChild( el( 'dl', { class: 'crm-subtotals' }, rows.reduce( function ( acc, r ) {
					return acc.concat( [ el( 'dt', { text: r[ 0 ] } ), el( 'dd', { text: r[ 1 ] } ) ] );
				}, [] ) ) );
			}

			sTotal = el( 'span', { class: 'crm-total__value' } );
			receipt.appendChild( el( 'div', { class: 'crm-total' + ( result.approx ? ' is-approx' : '' ) }, [ el( 'span', { class: 'crm-total__label', text: D.totalLabel } ), sTotal ] ) );
			if ( result.tbd.length ) {
				receipt.appendChild( el( 'p', { class: 'crm-receipt__note crm-receipt__tbd', text: D.tbdNote || '' } ) );
			}
			if ( isRange() ) {
				receipt.appendChild( el( 'p', { class: 'crm-pricerange' }, [
					el( 'span', { text: ( T.rangeLabel || 'Likely range ±%s%%' ).replace( '%s', E.formatNumber( cfg.calc.rangePercent, 1 ) ).replace( '%%', '%' ) } ),
					el( 'strong', { text: rangeText() } )
				] ) );
				if ( ( cfg.calc.estimateNote || '' ).trim() ) {
					receipt.appendChild( el( 'p', { class: 'crm-receipt__note', text: cfg.calc.estimateNote } ) );
				}
			}
			
			// Required answers missing (e.g. no dates yet): the total is not the real price yet.
			var missing = [];
			( cfg.steps || [] ).forEach( function ( st ) {
				stepFields( st.id ).forEach( function ( f ) {
					if ( f.required && [ 'heading', 'formula', 'constant' ].indexOf( f.type ) < 0 && ! E.hasValue( f, getVal( f.key ) ) && missing.indexOf( f.label || '' ) < 0 ) { missing.push( f.label || '' ); }
				} );
			} );
			if ( missing.length ) {
				receipt.appendChild( el( 'p', { class: 'crm-receipt__pending' }, [
					( T.incomplete || 'Complete %s to see the full price.' ).replace( '%s', missing.map( function ( l ) { return '“' + l + '”'; } ).join( ', ' ) )
				] ) );
			}
			var extras = extraLines();
			if ( extras.length ) {
				receipt.appendChild( el( 'dl', { class: 'crm-extras' }, extras.reduce( function ( acc, l ) {
					return acc.concat( [ el( 'dt', { text: l.label } ), el( 'dd', { text: lineDetail( l ) } ) ] );
				}, [] ) ) );
			}
			if ( result.belowMinimum ) {
				receipt.appendChild( el( 'p', { class: 'crm-receipt__warn', id: id + '-min', role: 'status',
					text: ( T.belowMinimum || '' ).replace( '%1$s', minLabel() ).replace( '%2$s', money( result.minimumTopUp ) ) } ) );
			}
			
			summary.appendChild( el( 'div', { class: 'crm-slip' }, [ receipt ] ) );

			
			var W = cfg.whatsapp || {};
			if ( W.enabled && W.number && hasCost ) {
				summary.appendChild( el( 'a', {
					class: 'crm-btn crm-btn--ghost crm-btn--block crm-btn--wa',
					href: 'https://wa.me/' + String( W.number ).replace( /\D/g, '' ) + '?text=' + encodeURIComponent( waText() ),
					target: '_blank', rel: 'noopener',
					onclick: function () { once( 'wa' ); }
				}, [ W.buttonText ] ) );
			}
			animateTotal();
			clearTimeout( liveTimer );
			liveTimer = setTimeout( function () { liveEl.textContent = D.totalLabel + ': ' + totalText( result.total ); }, 900 );

			bar.innerHTML = '';
			bar.appendChild( el( 'span', { class: 'crm-bar__label', text: D.totalLabel } ) );
			bar.appendChild( el( 'strong', { class: 'crm-bar__value', text: totalText( result.total ) } ) );
			bar.appendChild( el( 'button', { type: 'button', class: 'crm-bar__btn', onclick: function () {
				summary.scrollIntoView( { behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' } );
			}, 'aria-label': D.summaryTitle }, [ '↓' ] ) );
		}

		/** Plain-text estimate for the WhatsApp message. */
		function waText() {
			var out = [];
			if ( cfg.whatsapp.intro ) { out.push( cfg.whatsapp.intro ); }
			if ( data.title ) { out.push( '*' + data.title + '*' ); }
			out.push( '' );
			receiptRows().forEach( function ( v ) {
				out.push( '• ' + v.label + ( v.info ? ': ' + v.right : ( v.detail ? ' (' + v.detail + ')' : '' ) + ( v.right ? ' — ' + v.right : '' ) ) );
			} );
			infoFields().forEach( function ( x ) { out.push( '• ' + x.label + ': ' + x.value ); } );
			totalsRows().forEach( function ( r ) { out.push( r[ 0 ] + ': ' + r[ 1 ] ); } );
			out.push( '*' + D.totalLabel + ': ' + totalText( result.total ) + '*' );
			if ( isRange() ) { out.push( ( T.rangeLabel || '' ).replace( '%s', E.formatNumber( cfg.calc.rangePercent, 1 ) ).replace( '%%', '%' ) + ': ' + rangeText() ); }
			out.push( '' );
			out.push( location.href.split( '#' )[ 0 ] );
			return out.join( '\n' );
		}

		/* Answers that are details, not charges: free text, addresses, dates, times. */
		function infoFields() {
			var out = [];
			fields.forEach( function ( f ) {
				var v = values[ f.key ];
				if ( [ 'text', 'textarea', 'address', 'date', 'time' ].indexOf( f.type ) < 0 || result.visible[ f.key ] === false || ! v ) { return; }
				out.push( { label: f.label, value: f.type === 'date' ? fmtDate( v ) : f.type === 'time' ? ( E.minutesOf( v ) === null ? v : fmtTime( E.minutesOf( v ) ) ) : v } );
			} );
			return out;
		}

		/* Range ends rounded to whole units (or the "round total to" step) — they are approximate anyway. */
		function rangeText() {
			var step = cfg.calc.roundTo > 0 ? cfg.calc.roundTo : 1;
			var r = function ( x ) { return Math.floor( x / step + 0.5 ) * step; };
			var s = Object.assign( {}, S, { decimals: step % 1 ? S.decimals : 0 } );
			return E.formatMoney( r( result.low ), s ) + ' – ' + E.formatMoney( r( result.high ), s );
		}

		function totalText( n ) {
			return ( result.approx ? ( D.fromLabel || '' ) + ' ' : '' ) + money( n );
		}

		function animateTotal() {
			var target = result.total;
			if ( tween ) { cancelAnimationFrame( tween ); }
			if ( reduceMotion || shownTotal === target ) {
				shownTotal = target; sTotal.textContent = totalText( target ); return;
			}
			var from = shownTotal, start = null;
			var step = function ( t ) {
				if ( start === null ) { start = t; }
				var k = Math.min( 1, ( t - start ) / 320 );
				var e = 1 - Math.pow( 1 - k, 3 );
				shownTotal = from + ( target - from ) * e;
				sTotal.textContent = totalText( shownTotal );
				if ( k < 1 ) { tween = requestAnimationFrame( step ); } else { shownTotal = target; sTotal.textContent = totalText( target ); }
			};
			tween = requestAnimationFrame( step );
		}

		/* ---------- submit ---------- */

		function submit( btn, payNow ) {
			if ( result.belowMinimum ) { return; }
			var list = panes();
			for ( var i = 0; i < list.length; i++ ) {
				if ( list[ i ].type === 'step' ) {
					// Validate hidden steps silently by rendering them only if they fail.
					var bad = stepFields( list[ i ].step.id ).some( function ( f ) { return !! fieldMsg( f ); } );
					if ( bad ) { go( i, true ); validatePane( list[ i ] ); return; }
				}
			}
			if ( ! validatePane( list[ paneIndex ] ) ) { return; }
			var msg = main.querySelector( '.crm-formmsg' );
			msg.textContent = '';

			if ( opts.preview ) { phase = 'done'; entryNumber = null; renderMain(); markChoices(); renderSummary(); return; }

			var hp = main.querySelector( '.crm-hp-input' );
			btn.disabled = true;
			btn.classList.add( 'is-busy' );
			btn.textContent = T.sending;
			var payload = { id: data.id, rev: data.rev || '', values: values, contact: contact, consent: consent, hp: hp ? hp.value : '', editor: G.editor || '', page: location.href.split( '#' )[ 0 ], captcha: captchaToken };
			
			var req = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( payload ) };
			
			fetch( G.restUrl, req ).then( function ( r ) {
				// A firewall or server error page is not JSON: show a plain message, not a parser error.
				return r.text().then( function ( t ) {
					var j = null;
					try { j = JSON.parse( t ); } catch ( e ) {}
					return { ok: r.ok && !! j, body: j || {} };
				} );
			} ).then( function ( res ) {
				if ( res.ok && res.body.ok ) {
					entryNumber = res.body.number || null;
					
					pushEvent( 'snqc_submitted', { number: entryNumber, total: result.total, currency: S.currencyCode || '' } );
					
					clearProgress();
					if ( res.body.redirect ) { location.href = res.body.redirect; return; }
					phase = 'done';
					
					renderMain(); markChoices();
					renderSummary();
					return;
				}
				var fe = res.body && res.body.data && res.body.data.fields;
				if ( fe ) {
					var stepOf = null;
					Object.keys( fe ).forEach( function ( k ) {
						errors[ k ] = fe[ k ];
						if ( k.indexOf( 'contact_' ) === 0 ) { setCError( k.slice( 8 ), fe[ k ] ); }
						else if ( stepOf === null && fieldOf( k ) ) { var sk = splitKey( k ); stepOf = ( sk ? byKey[ sk.g ] : byKey[ k ] ).step; }
					} );
					// An answer was rejected (e.g. a date that became unavailable): show it on its step.
					var at = stepOf === null ? -1 : panes().map( function ( x ) { return x.step.id; } ).indexOf( stepOf );
					if ( at > -1 ) {
						btn.disabled = false;
						btn.classList.remove( 'is-busy' );
						btn.textContent = sendLabel( payNow );
						if ( useCaptcha ) { resetCaptcha(); }
						go( at, true );
						Object.keys( fe ).forEach( function ( k ) { if ( nodes[ k ] ) { showError( k ); } } );
						return;
					}
				}
				throw new Error( ( res.body && res.body.message ) || T.error );
			} ).catch( function ( e ) {
				// A spam check token works only once.
				if ( useCaptcha ) { resetCaptcha(); }
				btn.disabled = false;
				btn.classList.remove( 'is-busy' );
				btn.textContent = sendLabel( payNow );
				var m = main.querySelector( '.crm-formmsg' );
				if ( m ) { m.textContent = e && e.message ? e.message : T.error; }
			} );
		}

		/* ---------- PDF (print) ---------- */

		/*
		 * The estimate as a real PDF file, made by the server from the current answers (nothing is saved).
		 * The browser's print dialog stays as the fallback: in previews, for scripts the PDF font does not
		 * cover, and when the server cannot answer.
		 */
		

		/* ---------- start ---------- */

		result = E.compute( cfg, values );
		shownTotal = result.total;
		if ( restoredStep ) {
			var at = panes().map( function ( x ) { return x.step.id; } ).indexOf( restoredStep );
			if ( at > -1 ) { paneIndex = at; }
		}
		
		renderMain(); markChoices();
		renderSummary();
		// Flag restored dates that are no longer available (e.g. now in the past).
		( cfg.steps || [] ).forEach( function ( st ) {
			stepFields( st.id ).forEach( function ( f ) {
				var m = f.type === 'date' || f.type === 'daterange' ? dateMsg( f, getVal( f.key ) ) : f.type === 'time' ? timeMsg( f.key, getVal( f.key ) ) : '';
				if ( m ) { errors[ f.key ] = m; showError( f.key ); }
			} );
		} );

		if ( live ) {
			if ( 'IntersectionObserver' in window ) {
				var seen = new IntersectionObserver( function ( en ) {
					if ( en[ 0 ].isIntersecting ) { once( 'view' ); seen.disconnect(); }
				} );
				seen.observe( host );
			} else {
				once( 'view' );
			}
		}

		return {
			getValues: function () { return values; },
			getResult: function () { return result; }
		};
	}

	function boot() {
		var list = document.querySelectorAll( '[data-snqc]:not(.snqc--ready)' );
		Array.prototype.forEach.call( list, function ( root ) {
			var s = root.querySelector( 'script.snqc-data' );
			if ( ! s ) { return; }
			try { mount( root, JSON.parse( s.textContent ) ); } catch ( e ) { if ( window.console ) { console.error( 'Quote Calculator:', e ); } }
		} );
	}

	window.Snqc = { mount: mount, styleVars: styleVars, boot: boot };

	if ( document.readyState === 'loading' ) { document.addEventListener( 'DOMContentLoaded', boot ); } else { boot(); }
} )();
