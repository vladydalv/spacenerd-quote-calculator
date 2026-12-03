/**
 * Quote Calculator global settings page.
 *
 * @package Spacenerd_Quote_Calculator
 */
( function ( wp, A ) {
	'use strict';

	var h = wp.element.createElement;
	var useState = wp.element.useState;

	/* A button that opens the page of an outside service where a key or a setting is found. */
	function ext( label, url ) {
		return h( C.Button, { variant: 'secondary', size: 'compact', href: url, target: '_blank', rel: 'noopener noreferrer', icon: 'external', iconPosition: 'right' }, label );
	}

	function CopyButton( p ) {
		var cs = useState( false ), done = cs[ 0 ], setDone = cs[ 1 ];
		return h( C.Button, { variant: 'secondary', size: 'compact', icon: done ? 'yes' : 'admin-page', onClick: function () {
			var ok = function () { setDone( true ); setTimeout( function () { setDone( false ); }, 2000 ); };
			if ( navigator.clipboard && navigator.clipboard.writeText ) { navigator.clipboard.writeText( p.text ).then( ok, function () {} ); }
		} }, done ? __( 'Copied', 'spacenerd-quote-calculator' ) : __( 'Copy', 'spacenerd-quote-calculator' ) );
	}
	var C = wp.components;
	var __ = wp.i18n.__;
	var root = document.getElementById( 'snqc-settings-root' );
	if ( ! root || ! A ) { return; }

	function App() {
		var vs = useState( A.presets.global ), value = vs[ 0 ], setValue = vs[ 1 ];
		var is = useState( ( window.snqcSettings || {} ).integrations || { captcha: 'none', siteKey: '', secretKey: '', stats: true, retention: 0, keepData: true, ipHeader: '', roles: [] } ), integ = is[ 0 ], setInteg = is[ 1 ];
		var bs = useState( false ), busy = bs[ 0 ], setBusy = bs[ 1 ];
		
		var ns = useState( null ), notice = ns[ 0 ], setNotice = ns[ 1 ];
		var ds = useState( false ), dirty = ds[ 0 ], setDirty = ds[ 1 ];

		function setI( patch ) { setInteg( Object.assign( {}, integ, patch ) ); setDirty( true ); }
		var S = window.snqcSettings || {};
		
		
		var roles = integ.roles || [];
		

		function save() {
			setBusy( true );
			setNotice( null );
			wp.apiFetch( { path: '/wp/v2/settings', method: 'POST', data: { snqc_defaults: value, snqc_integrations: integ } } )
				.then( function ( r ) {
					setValue( r.snqc_defaults );
					setInteg( r.snqc_integrations );
					setDirty( false );
					setNotice( { status: 'success', text: __( 'Settings saved.', 'spacenerd-quote-calculator' ) } );
				} )
				.catch( function ( e ) {
					setNotice( { status: 'error', text: ( e && e.message ) || __( 'Could not save settings.', 'spacenerd-quote-calculator' ) } );
				} )
				.finally( function () { setBusy( false ); } );
		}


		// Leaving with unsaved changes asks first.
		wp.element.useEffect( function () {
			if ( ! dirty ) { return; }
			var warn = function ( e ) { e.preventDefault(); e.returnValue = ''; };
			window.addEventListener( 'beforeunload', warn );
			return function () { window.removeEventListener( 'beforeunload', warn ); };
		}, [ dirty ] );

		var TABS = [
			{ id: 'general', label: __( 'General', 'spacenerd-quote-calculator' ) },
			{ id: 'connections', label: __( 'Connections', 'spacenerd-quote-calculator' ) },
			{ id: 'privacy', label: __( 'Privacy', 'spacenerd-quote-calculator' ) }
		];
		var SERVICES = [];
		
		SERVICES = SERVICES.concat( [ 'turnstile', 'hcaptcha' ] );
		var ts = useState( function () {
			var want = ( window.location.hash || '' ).slice( 1 ).split( '/' );
			return { tab: TABS.some( function ( x ) { return x.id === want[ 0 ]; } ) ? want[ 0 ] : 'general', open: SERVICES.indexOf( want[ 1 ] ) > -1 ? want[ 1 ] : '' };
		} ), view = ts[ 0 ], setViewState = ts[ 1 ];
		function go( tab, open ) {
			setViewState( { tab: tab, open: open || '' } );
			try { window.history.replaceState( null, '', '#' + tab + ( open ? '/' + open : '' ) ); } catch ( e ) {}
			window.scrollTo( 0, 0 );
		}

		function chip( kind, text ) { return h( 'span', { className: 'ca-chip is-' + kind }, text ); }

		function card( title, desc, state, children ) {
			return h( 'section', { className: 'ca-card', key: title },
				h( 'header', { className: 'ca-card__head' },
					h( 'div', null,
						h( 'h2', { className: 'ca-card__title' }, title ),
						desc ? h( 'p', { className: 'ca-card__desc' }, desc ) : null
					),
					state || null
				),
				h( 'div', { className: 'ca-card__body' }, children )
			);
		}

		/* One numbered step of a connection guide: what to do, the button that takes you there, the field to fill. */
		function step( n, title, text, action, children ) {
			return h( 'li', { className: 'ca-step', key: n },
				h( 'span', { className: 'ca-step__n', 'aria-hidden': 'true' }, n ),
				h( 'div', { className: 'ca-step__main' },
					h( 'div', { className: 'ca-step__head' },
						h( 'h3', { className: 'ca-step__title' }, title ),
						action || null
					),
					text ? h( 'p', { className: 'ca-step__text' }, text ) : null,
					children || null
				)
			);
		}

		function captchaState( id ) {
			if ( integ.captcha !== id ) { return [ 'off', __( 'Not connected', 'spacenerd-quote-calculator' ) ]; }
			return integ.siteKey && integ.secretKey ? [ 'ok', __( 'Connected', 'spacenerd-quote-calculator' ) ] : [ 'warn', __( 'Keys missing', 'spacenerd-quote-calculator' ) ];
		}
		

		var services = {
			
			turnstile: { mark: 'T', tone: 'orange', name: 'Cloudflare Turnstile', state: captchaState( 'turnstile' ), text: __( 'An extra spam check, usually invisible to people.', 'spacenerd-quote-calculator' ) },
			hcaptcha: { mark: 'h', tone: 'blue', name: 'hCaptcha', state: captchaState( 'hcaptcha' ), text: __( 'An extra spam check with a visible challenge.', 'spacenerd-quote-calculator' ) }
		};

		/* The service's own logo when its file is in assets/img/services/, a letter otherwise. */
		function mark( id ) {
			var x = services[ id ], logo = ( S.logos || {} )[ id ];
			return logo
				? h( 'span', { className: 'ca-mark is-logo is-' + id, 'aria-hidden': 'true' }, h( 'img', { src: logo, alt: '' } ) )
				: h( 'span', { className: 'ca-mark is-' + x.tone, 'aria-hidden': 'true' }, x.mark );
		}

		function tile( id, wide ) {
			var x = services[ id ];
			var connected = x.state[ 0 ] !== 'off';
			return h( 'article', { className: 'ca-tile' + ( wide ? ' ca-tile--wide' : '' ), key: id },
				h( 'div', { className: 'ca-tile__top' },
					mark( id ),
					chip( x.state[ 0 ], x.state[ 1 ] )
				),
				h( 'h2', { className: 'ca-tile__title' }, x.name ),
				h( 'p', { className: 'ca-tile__text' }, x.text ),
				h( C.Button, { className: 'ca-tile__action', variant: connected ? 'secondary' : 'primary', __next40pxDefaultSize: true, onClick: function () { go( 'connections', id ); } },
					connected ? __( 'Manage', 'spacenerd-quote-calculator' ) : ( id === 'woo' ? __( 'How it works', 'spacenerd-quote-calculator' ) : __( 'Connect', 'spacenerd-quote-calculator' ) ) )
			);
		}

		function captchaGuide( id ) {
			var other = id === 'turnstile' ? 'hcaptcha' : 'turnstile';
			if ( integ.captcha === other && ( integ.siteKey || integ.secretKey ) ) {
				return h( 'div', { className: 'cb-stack' },
					/* translators: 1: the spam check in use now, 2: the one being opened. */
					h( C.Notice, { status: 'info', isDismissible: false }, wp.i18n.sprintf( __( '%1$s is in use now. Only one extra check works at a time: switching to %2$s removes the saved keys.', 'spacenerd-quote-calculator' ), services[ other ].name, services[ id ].name ) ),
					/* translators: %s: name of the spam check. */
					h( 'div', null, h( C.Button, { variant: 'primary', __next40pxDefaultSize: true, onClick: function () { setI( { captcha: id, siteKey: '', secretKey: '' } ); } }, wp.i18n.sprintf( __( 'Switch to %s', 'spacenerd-quote-calculator' ), services[ id ].name ) ) )
				);
			}
			return h( 'ol', { className: 'ca-steps' },
				id === 'turnstile'
					? step( 1, __( 'Create a widget for your domain', 'spacenerd-quote-calculator' ), __( 'It is free, and your site does not need to use Cloudflare otherwise.', 'spacenerd-quote-calculator' ), ext( __( 'Open Cloudflare Turnstile', 'spacenerd-quote-calculator' ), 'https://dash.cloudflare.com/?to=/:account/turnstile' ) )
					: step( 1, __( 'Add your site in hCaptcha', 'spacenerd-quote-calculator' ), __( 'The site key is on the Sites page, the secret is in the account settings.', 'spacenerd-quote-calculator' ), h( 'div', { className: 'cb-links' },
						ext( __( 'Site key', 'spacenerd-quote-calculator' ), 'https://dashboard.hcaptcha.com/sites' ),
						ext( __( 'Secret key', 'spacenerd-quote-calculator' ), 'https://dashboard.hcaptcha.com/settings' ) ) ),
				step( 2, __( 'Paste both keys', 'spacenerd-quote-calculator' ), null, null, h( 'div', { className: 'cb-grid2' },
					h( C.TextControl, { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, label: __( 'Site key', 'spacenerd-quote-calculator' ), value: integ.siteKey, onChange: function ( v ) { setI( { siteKey: v.trim() } ); } } ),
					h( C.TextControl, { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, label: __( 'Secret key', 'spacenerd-quote-calculator' ), type: 'password', autoComplete: 'off', value: integ.secretKey, onChange: function ( v ) { setI( { secretKey: v.trim() } ); } } )
				) ),
				step( 3, __( 'Turn it on', 'spacenerd-quote-calculator' ), null, null, h( 'div', { className: 'cb-stack' },
					h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Check visitors before a request is sent', 'spacenerd-quote-calculator' ), checked: integ.captcha === id, onChange: function ( v ) { setI( { captcha: v ? id : 'none' } ); } } ),
					integ.captcha === id && ( ! integ.siteKey || ! integ.secretKey ) ? h( C.Notice, { status: 'warning', isDismissible: false }, __( 'The check stays off until both keys are filled in.', 'spacenerd-quote-calculator' ) ) : null
				) )
			);
		}

		var guides = {
			
			turnstile: function () { return captchaGuide( 'turnstile' ); },
			hcaptcha: function () { return captchaGuide( 'hcaptcha' ); }
		};

		var content;
		if ( view.tab === 'connections' && view.open ) {
			var cur = services[ view.open ];
			content = h( 'div', { className: 'ca-detail' },
				h( C.Button, { className: 'ca-back', variant: 'tertiary', icon: 'arrow-left-alt2', onClick: function () { go( 'connections' ); } }, __( 'All connections', 'spacenerd-quote-calculator' ) ),
				h( 'section', { className: 'ca-card' },
					h( 'header', { className: 'ca-card__head ca-card__head--service' },
						mark( view.open ),
						h( 'div', null,
							h( 'h2', { className: 'ca-card__title' }, cur.name ),
							h( 'p', { className: 'ca-card__desc' }, cur.text )
						),
						chip( cur.state[ 0 ], cur.state[ 1 ] )
					),
					h( 'div', { className: 'ca-card__body' }, guides[ view.open ]() )
				)
			);
		} else if ( view.tab === 'connections' ) {
			content = h( 'div', { className: 'ca-tiles' }, SERVICES.map( function ( id ) { return tile( id ); } ) );
		} else if ( view.tab === 'privacy' ) {
			content = h( 'div', { className: 'ca-cards' },
				card( __( 'Who can see requests', 'spacenerd-quote-calculator' ), __( 'Requests contain personal data. Administrators always have access; tick the other roles that should see, answer and export them.', 'spacenerd-quote-calculator' ), null,
					h( 'div', { className: 'cb-stack cb-stack--tight' }, ( S.roles || [] ).map( function ( r ) {
						var on = roles.indexOf( r.slug ) > -1;
						return h( C.CheckboxControl, { key: r.slug, __nextHasNoMarginBottom: true, label: r.name, checked: on, onChange: function ( v ) {
							setI( { roles: v ? roles.concat( [ r.slug ] ) : roles.filter( function ( x ) { return x !== r.slug; } ) } );
						} } );
					} ) )
				),
				card( __( 'Personal data', 'spacenerd-quote-calculator' ), null, null,
					h( 'div', { className: 'cb-stack' },
						h( C.SelectControl, { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, label: __( 'Delete requests automatically', 'spacenerd-quote-calculator' ),
							help: __( 'Requests older than this are deleted once a day, with their files. Customers can also ask for their data under Tools → Export / Erase Personal Data.', 'spacenerd-quote-calculator' ),
							value: String( integ.retention || 0 ), options: [
								{ value: '0', label: __( 'Never — I delete them myself', 'spacenerd-quote-calculator' ) },
								{ value: '3', label: __( 'After 3 months', 'spacenerd-quote-calculator' ) },
								{ value: '6', label: __( 'After 6 months', 'spacenerd-quote-calculator' ) },
								{ value: '12', label: __( 'After 12 months', 'spacenerd-quote-calculator' ) },
								{ value: '24', label: __( 'After 2 years', 'spacenerd-quote-calculator' ) },
								{ value: '36', label: __( 'After 3 years', 'spacenerd-quote-calculator' ) }
							], onChange: function ( v ) { setI( { retention: parseInt( v, 10 ) || 0 } ); } } ),
						h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Hide part of emails and phone numbers in the list of requests', 'spacenerd-quote-calculator' ),
							help: __( 'The list shows a•••@example.com and +00 ••• ••• •78, so nothing readable ends up on a screenshot or a shared screen. Full details stay inside each request. The whole Contact column can also be switched off per user under Screen Options.', 'spacenerd-quote-calculator' ),
							checked: !! integ.maskContacts, onChange: function ( v ) { setI( { maskContacts: v } ); } } ),
						h( C.ToggleControl, { __nextHasNoMarginBottom: true, label: __( 'Keep data when the plugin is deleted', 'spacenerd-quote-calculator' ),
							help: integ.keepData !== false ? __( 'Calculators, requests, files and settings stay in the database after the plugin is deleted.', 'spacenerd-quote-calculator' ) : __( 'Deleting the plugin will permanently remove all calculators, requests, uploaded files, statistics and settings.', 'spacenerd-quote-calculator' ),
							checked: integ.keepData !== false, onChange: function ( v ) { setI( { keepData: v } ); } } )
					)
				)
			);
		} else {
			content = h( 'div', { className: 'ca-cards' },
				card( __( 'Currency & units', 'spacenerd-quote-calculator' ), __( 'Used by every calculator that has “Use global settings” turned on. Each calculator can override them.', 'spacenerd-quote-calculator' ), null,
					h( A.FormatFields, { value: value, onChange: function ( patch ) { setValue( Object.assign( {}, value, patch ) ); setDirty( true ); } } )
				),
				
				card( __( 'Request limit', 'spacenerd-quote-calculator' ), __( 'Every request form has a hidden trap field and a limit of 10 requests per hour per visitor. For more protection connect Turnstile or hCaptcha under Connections.', 'spacenerd-quote-calculator' ), null,
					h( C.SelectControl, { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, label: __( 'Read the visitor’s IP address from', 'spacenerd-quote-calculator' ),
						help: __( 'The limit of requests counts per visitor address. Behind a CDN or proxy (Cloudflare, a load balancer) all visitors can look like one address — then pick the header your proxy sets. Choose a header only if your site really is behind that proxy: otherwise visitors could fake it.', 'spacenerd-quote-calculator' ) + ' ' + __( 'Your address as the site sees it now:', 'spacenerd-quote-calculator' ) + ' ' + ( S.ip || '—' ),
						value: integ.ipHeader || '', options: [ { value: '', label: __( 'The connection itself (default)', 'spacenerd-quote-calculator' ) } ].concat( ( S.ipHeaders || [] ).map( function ( x ) { return { value: x, label: x + ( x === 'CF-Connecting-IP' ? ' (Cloudflare)' : '' ) }; } ) ),
						onChange: function ( v ) { setI( { ipHeader: v } ); } } )
				)
			);
		}

		var heads = {
			general: [ __( 'Settings', 'spacenerd-quote-calculator' ), __( 'Defaults for every calculator on this site.', 'spacenerd-quote-calculator' ) ],
			connections: [ __( 'Connections', 'spacenerd-quote-calculator' ), __( 'Services your calculators can work with. Each one opens a short step-by-step guide.', 'spacenerd-quote-calculator' ) ],
			privacy: [ __( 'Privacy', 'spacenerd-quote-calculator' ), __( 'Who sees the requests and how long they are kept.', 'spacenerd-quote-calculator' ) ]
		};

		return h( 'div', { className: 'ca' },
			h( 'header', { className: 'ca-head' },
				h( 'div', { className: 'ca-head__title' },
					h( 'h1', null, heads[ view.tab ][ 0 ] ),
					h( 'p', null, heads[ view.tab ][ 1 ] )
				),
				h( 'div', { className: 'ca-head__side' },
					h( 'div', { className: 'ca-seg', role: 'tablist', 'aria-label': __( 'Settings sections', 'spacenerd-quote-calculator' ) }, TABS.map( function ( x ) {
						return h( 'button', { key: x.id, type: 'button', role: 'tab', 'aria-selected': view.tab === x.id ? 'true' : 'false', className: 'ca-seg__item' + ( view.tab === x.id ? ' is-active' : '' ), onClick: function () { go( x.id ); } }, x.label );
					} ) ),
					h( 'span', { className: 'ca-state' + ( dirty ? ' is-dirty' : '' ), 'aria-live': 'polite' }, dirty ? __( 'Unsaved changes', 'spacenerd-quote-calculator' ) : '' ),
					h( C.Button, { className: 'ca-save', variant: 'primary', isBusy: busy, disabled: busy || ! dirty, onClick: save, __next40pxDefaultSize: true }, __( 'Save changes', 'spacenerd-quote-calculator' ) )
				)
			),
			notice && notice.status === 'error' ? h( C.Notice, { className: 'ca-error', status: 'error', onRemove: function () { setNotice( null ); } }, notice.text ) : null,
			content,
			notice && notice.status === 'success' ? h( 'div', { className: 'ca-snack' }, h( C.Snackbar, { onRemove: function () { setNotice( null ); } }, notice.text ) ) : null
		);
	}

	if ( wp.element.createRoot ) {
		wp.element.createRoot( root ).render( h( App ) );
	} else {
		wp.element.render( h( App ), root );
	}
} )( window.wp, window.SnqcAdmin );
