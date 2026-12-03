/**
 * Quote Calculator calculation engine.
 *
 * Safe expression parser (no eval) + calculator computation.
 * Mirrored 1:1 in includes/engine.php — keep both in sync.
 *
 * @package Spacenerd_Quote_Calculator
 */
( function ( root ) {
	'use strict';

	var COMPARE = [ '==', '!=', '<', '<=', '>', '>=' ];
	/* Formula error messages (English by default; the builder passes translations). */
	var MSG = {
		number: 'Invalid number',
		character: 'Unexpected character "%s"',
		expected: 'Expected "%s"',
		end: 'Unexpected end of formula',
		func: 'Unknown function "%s"',
		unexpected: 'Unexpected "%s"',
		variable: 'Unknown variable: %s'
	};
	function setMessages( m ) { Object.keys( m || {} ).forEach( function ( k ) { if ( MSG[ k ] !== undefined && m[ k ] ) { MSG[ k ] = String( m[ k ] ); } } ); }

	var RESERVED = [ 'subtotal', 'min', 'max', 'round', 'ceil', 'floor', 'abs', 'sqrt', 'if' ];

	var FN = {
		min: function ( a ) { return a.length ? Math.min.apply( null, a ) : 0; },
		max: function ( a ) { return a.length ? Math.max.apply( null, a ) : 0; },
		round: function ( a ) { return roundTo( a[ 0 ] || 0, a[ 1 ] || 0 ); },
		ceil: function ( a ) { return Math.ceil( a[ 0 ] || 0 ); },
		floor: function ( a ) { return Math.floor( a[ 0 ] || 0 ); },
		abs: function ( a ) { return Math.abs( a[ 0 ] || 0 ); },
		sqrt: function ( a ) { return Math.sqrt( Math.max( 0, a[ 0 ] || 0 ) ); },
		if: function ( a ) { return a[ 0 ] ? ( a[ 1 ] || 0 ) : ( a[ 2 ] || 0 ); }
	};

	/* Half-up rounding, identical to the PHP implementation. */
	function roundTo( x, d ) {
		var f = Math.pow( 10, Math.max( 0, Math.min( 10, Math.floor( d ) ) ) );
		return Math.floor( x * f + 0.5 ) / f;
	}

	function num( x ) {
		x = typeof x === 'number' ? x : parseFloat( x );
		return isFinite( x ) ? x : 0;
	}

	/* ---------- Expression parser ---------- */

	function tokenize( src ) {
		var s = String( src || '' ), i = 0, out = [], m, c, two;
		while ( i < s.length ) {
			c = s.charAt( i );
			if ( /\s/.test( c ) ) { i++; continue; }
			if ( /[0-9.]/.test( c ) ) {
				m = s.slice( i ).match( /^(\d+(\.\d+)?|\.\d+)/ );
				if ( ! m ) { throw new Error( MSG.number ); }
				out.push( { t: 'n', v: parseFloat( m[ 0 ] ) } );
				i += m[ 0 ].length;
				continue;
			}
			if ( /[A-Za-z_]/.test( c ) ) {
				m = s.slice( i ).match( /^[A-Za-z_][A-Za-z0-9_]*/ );
				out.push( { t: 'i', v: m[ 0 ] } );
				i += m[ 0 ].length;
				continue;
			}
			two = s.substr( i, 2 );
			if ( [ '==', '!=', '<=', '>=', '&&', '||' ].indexOf( two ) > -1 ) {
				out.push( { t: 'o', v: two } );
				i += 2;
				continue;
			}
			if ( '+-*/%^()<>!?:,'.indexOf( c ) > -1 ) {
				out.push( { t: 'o', v: c } );
				i++;
				continue;
			}
			throw new Error( MSG.character.replace( '%s', c ) );
		}
		return out;
	}

	function parse( src ) {
		var tk = tokenize( src ), p = 0;

		function is( v ) { return tk[ p ] && tk[ p ].t === 'o' && tk[ p ].v === v; }
		function expect( v ) {
			if ( ! is( v ) ) { throw new Error( MSG.expected.replace( '%s', v ) ); }
			p++;
		}
		function ternary() {
			var c = or();
			if ( is( '?' ) ) {
				p++;
				var a = ternary();
				expect( ':' );
				return { k: '?', c: c, a: a, b: ternary() };
			}
			return c;
		}
		function or() {
			var l = and();
			while ( is( '||' ) ) { p++; l = { k: '||', l: l, r: and() }; }
			return l;
		}
		function and() {
			var l = cmp();
			while ( is( '&&' ) ) { p++; l = { k: '&&', l: l, r: cmp() }; }
			return l;
		}
		function cmp() {
			var l = add();
			while ( tk[ p ] && tk[ p ].t === 'o' && COMPARE.indexOf( tk[ p ].v ) > -1 ) {
				var o = tk[ p++ ].v;
				l = { k: o, l: l, r: add() };
			}
			return l;
		}
		function add() {
			var l = mul();
			while ( is( '+' ) || is( '-' ) ) { var o = tk[ p++ ].v; l = { k: o, l: l, r: mul() }; }
			return l;
		}
		function mul() {
			var l = unary();
			while ( is( '*' ) || is( '/' ) || is( '%' ) ) { var o = tk[ p++ ].v; l = { k: o, l: l, r: unary() }; }
			return l;
		}
		function unary() {
			if ( is( '-' ) || is( '+' ) || is( '!' ) ) {
				var o = tk[ p++ ].v;
				return { k: 'u' + o, a: unary() };
			}
			return pow();
		}
		function pow() {
			var b = primary();
			if ( is( '^' ) ) { p++; return { k: '^', l: b, r: unary() }; }
			return b;
		}
		function primary() {
			var t = tk[ p ];
			if ( ! t ) { throw new Error( MSG.end ); }
			if ( t.t === 'n' ) { p++; return { k: 'n', v: t.v }; }
			if ( t.t === 'i' ) {
				p++;
				if ( is( '(' ) ) {
					p++;
					var name = t.v.toLowerCase(), args = [];
					if ( ! Object.prototype.hasOwnProperty.call( FN, name ) ) { throw new Error( MSG.func.replace( '%s', t.v ) ); }
					if ( ! is( ')' ) ) {
						args.push( ternary() );
						while ( is( ',' ) ) { p++; args.push( ternary() ); }
					}
					expect( ')' );
					return { k: 'f', n: name, a: args };
				}
				return { k: 'v', n: t.v };
			}
			if ( is( '(' ) ) {
				p++;
				var e = ternary();
				expect( ')' );
				return e;
			}
			throw new Error( MSG.unexpected.replace( '%s', t.v ) );
		}

		if ( ! tk.length ) { return null; }
		var ast = ternary();
		if ( p < tk.length ) { throw new Error( MSG.unexpected.replace( '%s', tk[ p ].v ) ); }
		return ast;
	}

	function evaluate( n, vars ) {
		if ( ! n ) { return 0; }
		var l, r;
		switch ( n.k ) {
			case 'n': return n.v;
			case 'v': return Object.prototype.hasOwnProperty.call( vars, n.n ) ? num( vars[ n.n ] ) : 0;
			case '?': return evaluate( n.c, vars ) ? evaluate( n.a, vars ) : evaluate( n.b, vars );
			case 'u-': return -evaluate( n.a, vars );
			case 'u+': return evaluate( n.a, vars );
			case 'u!': return evaluate( n.a, vars ) ? 0 : 1;
			case 'f': return num( FN[ n.n ]( n.a.map( function ( a ) { return evaluate( a, vars ); } ) ) );
		}
		l = evaluate( n.l, vars );
		r = evaluate( n.r, vars );
		switch ( n.k ) {
			case '+': return l + r;
			case '-': return l - r;
			case '*': return l * r;
			case '/': return r === 0 ? 0 : l / r;
			case '%': return r === 0 ? 0 : l % r;
			case '^': return num( Math.pow( l, r ) );
			case '==': return Math.abs( l - r ) < 1e-9 ? 1 : 0;
			case '!=': return Math.abs( l - r ) < 1e-9 ? 0 : 1;
			case '<': return l < r ? 1 : 0;
			case '<=': return l <= r ? 1 : 0;
			case '>': return l > r ? 1 : 0;
			case '>=': return l >= r ? 1 : 0;
			case '&&': return l && r ? 1 : 0;
			case '||': return l || r ? 1 : 0;
		}
		return 0;
	}

	var cache = new Map();
	function calc( formula, vars ) {
		var key = String( formula || '' );
		if ( ! cache.has( key ) ) {
			var ast = null;
			try { ast = parse( key ); } catch ( e ) { ast = null; }
			cache.set( key, ast );
		}
		try { return num( evaluate( cache.get( key ), vars ) ); } catch ( e ) { return 0; }
	}

	/** Returns error message or '' for a formula; lists unknown variables. */
	function validate( formula, knownVars ) {
		var ast;
		try { ast = parse( formula ); } catch ( e ) { return e.message; }
		var unknown = [];
		( function walk( n ) {
			if ( ! n ) { return; }
			if ( n.k === 'v' && knownVars && knownVars.indexOf( n.n ) === -1 && unknown.indexOf( n.n ) === -1 ) {
				unknown.push( n.n );
			}
			[ 'c', 'a', 'b', 'l', 'r' ].forEach( function ( k ) {
				if ( n[ k ] && typeof n[ k ] === 'object' && ! Array.isArray( n[ k ] ) ) { walk( n[ k ] ); }
			} );
			if ( n.k === 'f' ) { n.a.forEach( walk ); }
		} )( ast );
		return unknown.length ? MSG.variable.replace( '%s', unknown.join( ', ' ) ) : '';
	}

	/* ---------- Calculator ---------- */

	var NUMERIC = [ 'number', 'slider' ];
	var WITH_VAR = [ 'toggle', 'formula', 'constant', 'quantity', 'time' ];
	
	var SINGLE = [ 'select', 'radio' ];
	var MULTI = [ 'checkbox' ];

	function isMulti( f ) {
		return MULTI.indexOf( f.type ) > -1 || ( f.type === 'imagechoice' && !! f.multiple );
	}
	function isChoice( f ) {
		return SINGLE.indexOf( f.type ) > -1 || f.type === 'checkbox' || f.type === 'imagechoice';
	}
	function hasVar( f ) {
		return NUMERIC.indexOf( f.type ) > -1 || isChoice( f ) || WITH_VAR.indexOf( f.type ) > -1;
	}

	/* Options with a count each: { optionId: qty }. */
	function qtyOf( f, v ) {
		var out = [];
		( f.options || [] ).forEach( function ( o ) {
			var q = v && typeof v === 'object' ? Math.floor( num( v[ o.id ] ) ) : 0;
			if ( q < 0 ) { q = 0; }
			var hi = blank( o.max ) ? LIMIT : num( o.max );
			if ( q > hi ) { q = hi; }
			if ( q > 0 ) { out.push( { option: o, qty: q } ); }
		} );
		return out;
	}

	/* "from" and "to be confirmed" prices. */
	function kindOf( o ) { return o && ( o.priceKind === 'from' || o.priceKind === 'tbd' ) ? o.priceKind : 'fixed'; }

	/* Minutes since midnight of "HH:MM", or null. */
	function minutesOf( s ) {
		var m = /^(\d{1,2}):(\d{2})$/.exec( String( s || '' ) );
		if ( ! m || +m[ 1 ] > 23 || +m[ 2 ] > 59 ) { return null; }
		return +m[ 1 ] * 60 + +m[ 2 ];
	}

	/* Opening window [from, to] in minutes for a weekday (0 = Sunday), or null when closed. */
	function hoursOn( f, weekday ) {
		var h = f.hours && f.hours[ weekday ];
		if ( ! h || ! Array.isArray( h ) ) { return null; }
		var a = minutesOf( h[ 0 ] ), b = minutesOf( h[ 1 ] );
		return a === null || b === null || b <= a ? null : [ a, b ];
	}

	/**
	 * Why a chosen time is not available ('' = fine): closed, early, late. `day` is the linked date (YYYY-MM-DD) or ''.
	 * `duration` in hours is checked against closing time when given.
	 */
	function timeIssue( f, v, day, duration ) {
		var t = minutesOf( v );
		if ( t === null ) { return ''; }
		// No opening hours set at all: any time goes.
		var set = false;
		for ( var k = 0; k < 7; k++ ) { if ( hoursOn( f, k ) ) { set = true; break; } }
		if ( ! set ) { return ''; }
		var dn = dayNumber( day );
		var days = dn !== null ? [ new Date( dn * 86400000 ).getUTCDay() ] : [ 0, 1, 2, 3, 4, 5, 6 ];
		var any = false, early = false, late = false;
		for ( var i = 0; i < days.length; i++ ) {
			var w = hoursOn( f, days[ i ] );
			if ( ! w ) { continue; }
			any = true;
			if ( t < w[ 0 ] ) { early = true; continue; }
			if ( t + Math.round( num( duration ) * 60 ) > w[ 1 ] ) { late = true; continue; }
			return '';
		}
		if ( ! any ) { return dn !== null ? 'closed' : ''; }
		return early && ! late ? 'early' : 'late';
	}

	/**
	 * Price factor of one day: season periods (MM-DD ranges, may wrap the year), weekend days, and rush
	 * (fewer than N days ahead). Returns { factor, labels }.
	 */
	function dayFactor( f, d, today ) {
		var out = { factor: 1, labels: [] };
		var dt = new Date( d * 86400000 );
		var md = pad2( dt.getUTCMonth() + 1 ) + '-' + pad2( dt.getUTCDate() );
		( f.periods || [] ).forEach( function ( p ) {
			if ( ! p || ! /^\d{2}-\d{2}$/.test( p.from || '' ) || ! /^\d{2}-\d{2}$/.test( p.to || '' ) ) { return; }
			var hit = p.from <= p.to ? ( md >= p.from && md <= p.to ) : ( md >= p.from || md <= p.to );
			if ( hit && num( p.factor ) > 0 && Math.abs( num( p.factor ) - 1 ) > 1e-9 ) { out.factor *= num( p.factor ); out.labels.push( p.label || '' ); }
		} );
		if ( ! blank( f.weekendFactor ) && num( f.weekendFactor ) > 0 && Math.abs( num( f.weekendFactor ) - 1 ) > 1e-9 && ( f.weekendDays || [ 0, 6 ] ).indexOf( dt.getUTCDay() ) > -1 ) {
			out.factor *= num( f.weekendFactor ); out.labels.push( 'weekend' );
		}
		var t = dayNumber( today );
		if ( t !== null && ! blank( f.rushDays ) && num( f.rushDays ) > 0 && num( f.rushFactor ) > 0 && Math.abs( num( f.rushFactor ) - 1 ) > 1e-9 && d - t < num( f.rushDays ) ) {
			out.factor *= num( f.rushFactor ); out.labels.push( 'rush' );
		}
		return out;
	}
	function pad2( n ) { return ( n < 10 ? '0' : '' ) + n; }

	
	/**
	 * What a field's number does: 'add' (added to the total), 'multiply'
	 * (multiplies the total; choices and switches only) or 'formula' (only used in formulas).
	 */
	function roleOf( f ) {
		if ( ( isChoice( f ) || f.type === 'toggle' ) && [ 'add', 'multiply', 'formula' ].indexOf( f.role ) > -1 ) { return f.role; }
		return f.addToTotal === false ? 'formula' : 'add';
	}

	/** Multiplier of a 'multiply' field: product of selected values, 1 when nothing is selected. */
	function factorOf( f, v ) {
		if ( f.type === 'toggle' ) { return v && kindOf( f ) !== 'tbd' ? num( f.price ) : 1; }
		// An option without a price yet changes nothing; it is listed as "to be confirmed" instead.
		return selectedOptions( f, v ).reduce( function ( p, o ) { return kindOf( o ) === 'tbd' ? p : p * num( o.price ); }, 1 );
	}

	function findOption( f, id ) {
		var opts = f.options || [];
		for ( var i = 0; i < opts.length; i++ ) {
			if ( opts[ i ].id === id ) { return opts[ i ]; }
		}
		return null;
	}

	function selectedOptions( f, v ) {
		var ids = isMulti( f ) ? ( Array.isArray( v ) ? v : [] ) : ( v ? [ v ] : [] );
		var out = [];
		ids.forEach( function ( id ) {
			var o = findOption( f, id );
			if ( o && out.indexOf( o ) === -1 ) { out.push( o ); }
		} );
		return out;
	}

	function dayNumber( s ) {
		var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec( String( s || '' ) );
		return m ? Math.round( Date.UTC( +m[ 1 ], +m[ 2 ] - 1, +m[ 3 ] ) / 86400000 ) : null;
	}

	

	function blank( v ) { return v === '' || v === null || v === undefined; }

	/** Blocked dates as [from, to] day numbers. */
	function blockedRanges( f ) {
		var out = [];
		// Same format as the saved value: a date, or two dates joined by .. – — or -.
		String( f.blockedDates || '' ).split( /[\r\n,;]+/ ).forEach( function ( line ) {
			var m = /^\s*(\d{4}-\d{2}-\d{2})\s*(?:(?:\.\.|–|—|-)\s*(\d{4}-\d{2}-\d{2}))?\s*$/.exec( line );
			if ( ! m ) { return; }
			var a = dayNumber( m[ 1 ] ), b = m[ 2 ] ? dayNumber( m[ 2 ] ) : a;
			if ( a !== null && b !== null ) { out.push( [ Math.min( a, b ), Math.max( a, b ) ] ); }
		} );
		return out;
	}

	/**
	 * Why a chosen date is not available ('' = fine): early, late, closed, blocked, short, long.
	 * Mirrors SNQC_Engine::date_issue() in PHP. `today` is YYYY-MM-DD, `slack` widens the window (days).
	 */
	function dateIssue( f, v, today, slack ) {
		var t = dayNumber( today );
		slack = slack || 0;
		if ( t === null ) { return ''; }
		var blocked = blockedRanges( f );
		function edge( d ) {
			// Empty = from today: a quote is for work that has not happened yet.
			if ( d < t + ( blank( f.minAhead ) ? 0 : num( f.minAhead ) ) - slack ) { return 'early'; }
			if ( ! blank( f.maxAhead ) && d > t + num( f.maxAhead ) + slack ) { return 'late'; }
			if ( ( f.closedDays || [] ).indexOf( new Date( d * 86400000 ).getUTCDay() ) > -1 ) { return 'closed'; }
			return '';
		}
		function hits( a, b ) { return blocked.some( function ( r ) { return r[ 0 ] <= b && r[ 1 ] >= a; } ); }
		if ( f.type === 'date' ) {
			var d = dayNumber( v );
			if ( d === null ) { return ''; }
			return edge( d ) || ( hits( d, d ) ? 'blocked' : '' );
		}
		
		return '';
	}

	/** Day number → YYYY-MM-DD. */
	function dayString( d ) { return new Date( d * 86400000 ).toISOString().slice( 0, 10 ); }

	var LIMIT = 1e12; // Largest quantity / total the calculator works with.

	function rawValue( f, v ) {
		switch ( f.type ) {
			case 'number':
			case 'slider':
				var n = ( v === undefined || v === null || v === '' ) ? num( f.default ) : num( v );
				// No minimum set = not below zero; no maximum = a sane ceiling.
				var lo = f.min !== '' && f.min !== null && f.min !== undefined ? num( f.min ) : 0;
				var hi = f.max !== '' && f.max !== null && f.max !== undefined ? num( f.max ) : LIMIT;
				if ( n < lo ) { n = lo; }
				if ( n > hi ) { n = hi; }
				return n;
			
			case 'toggle':
				return v ? 1 : 0;
			case 'constant':
				return num( f.price );
			case 'quantity':
				// The variable is the number of units; the cost is key_total.
				return qtyOf( f, v ).reduce( function ( s, q ) { return s + q.qty; }, 0 );
			case 'time':
				var mins = minutesOf( v );
				return mins === null ? 0 : mins;
			
		}
		if ( isChoice( f ) ) {
			return selectedOptions( f, v ).reduce( function ( s, o ) { return s + ( kindOf( o ) === 'tbd' ? 0 : num( o.price ) ); }, 0 );
		}
		return 0;
	}

	function hasValue( f, v ) {
		if ( isChoice( f ) ) { return selectedOptions( f, v ).length > 0; }
		if ( f.type === 'toggle' ) { return !! v; }
		
		if ( f.type === 'quantity' ) { return qtyOf( f, v ).length > 0; }
		if ( f.type === 'time' ) { return minutesOf( v ) !== null; }
		if ( f.type === 'number' || f.type === 'slider' || f.type === 'constant' ) { return true; }
		return String( v === undefined || v === null ? '' : v ).trim() !== '';
	}

	/**
	 * Visibility rules are a Pro feature: the Pro script plugs its checker in as
	 * SnqcEngine.conditions = function ( conditions, byId, input, vars, vis ) { return bool; }.
	 */
	var api;
	function isVisible( f, byId, input, vars, vis ) {
		var c = f.conditions;
		if ( ! c || ! c.enabled || ! c.rules || ! c.rules.length || typeof api.conditions !== 'function' ) { return true; }
		return !! api.conditions( c, byId, input, vars, vis );
	}

	/** Price per unit behind a numeric line (for "2 h × €35"); null for flat prices. */
	function unitRate( f, x ) {
		if ( NUMERIC.indexOf( f.type ) < 0 ) { return null; }
		if ( f.priceMode === 'unit' ) { return num( f.price ); }
		if ( f.priceMode === 'tiers' ) {
			var tiers = f.tiers || [];
			for ( var i = 0; i < tiers.length; i++ ) {
				var t = tiers[ i ];
				var from = t.from === '' || t.from === null || t.from === undefined ? -Infinity : num( t.from );
				var to = t.to === '' || t.to === null || t.to === undefined ? Infinity : num( t.to );
				if ( x >= from && x <= to ) { return t.flat ? null : num( t.price ); }
			}
		}
		return null;
	}

	function numericCost( f, x ) {
		var price = num( f.price );
		switch ( f.priceMode ) {
			case 'unit': return x * price;
			case 'fixed': return x > 0 ? price : 0;
			case 'tiers':
				var tiers = f.tiers || [];
				for ( var i = 0; i < tiers.length; i++ ) {
					var t = tiers[ i ];
					var from = t.from === '' || t.from === null || t.from === undefined ? -Infinity : num( t.from );
					var to = t.to === '' || t.to === null || t.to === undefined ? Infinity : num( t.to );
					if ( x >= from && x <= to ) { return t.flat ? num( t.price ) : x * num( t.price ); }
				}
				return 0;
		}
		return 0;
	}

	/**
	 * One scope of fields (the calculator itself, or one item of a repeatable group).
	 *
	 * @param {Array}  fields   Fields of the scope.
	 * @param {Object} input    Raw values of the scope.
	 * @param {Object} outer    Variables visible from the enclosing scope (empty for the calculator).
	 * @param {Object} ctx      { today, stepVisible, steps } shared by all scopes.
	 * @return {Object} { vars, vis, costs, lines, mults, subtotal, approx, tbd, issues, groups }
	 */
	function computeScope( fields, input, outer, ctx ) {
		var byId = {}, vars = {}, vis = {}, costs = {}, groups = {}, pass, i;
		Object.keys( outer ).forEach( function ( k ) { vars[ k ] = outer[ k ]; } );

		var formulaPasses = 0;
		fields.forEach( function ( f ) {
			byId[ f.id ] = f;
			vars[ f.key ] = rawValue( f, input[ f.key ] );
			if ( f.type === 'formula' ) { formulaPasses++; }
		} );
		formulaPasses = Math.max( 2, Math.min( 25, formulaPasses ) );

		var stepOn = function ( f ) { return ! ctx.stepVisible || ! f.step || ctx.stepVisible[ f.step ] !== false; };

		// Visibility: several passes so chained conditions settle.
		for ( pass = 0; pass < 3; pass++ ) {
			// Steps first: a hidden step hides everything in it.
			if ( ctx.steps ) {
				ctx.stepVisible = {};
				ctx.steps.forEach( function ( st ) { ctx.stepVisible[ st.id ] = isVisible( st, byId, input, vars, vis ); } );
			}
			fields.forEach( function ( f ) { vis[ f.key ] = stepOn( f ) && isVisible( f, byId, input, vars, vis ); } );
			fields.forEach( function ( f ) {
				vars[ f.key ] = vis[ f.key ] ? rawValue( f, input[ f.key ] ) : 0;
				if ( f.type === 'quantity' ) {
					var qs = vis[ f.key ] ? qtyOf( f, input[ f.key ] ) : [];
					( f.options || [] ).forEach( function ( o ) { vars[ f.key + '_' + o.id ] = 0; } );
					vars[ f.key + '_total' ] = qs.reduce( function ( sum, q ) { vars[ f.key + '_' + q.option.id ] = q.qty; return sum + ( kindOf( q.option ) === 'tbd' ? 0 : q.qty * num( q.option.price ) ); }, 0 );
				}
				if ( f.type === 'date' ) {
					vars[ f.key + '_factor' ] = ! vis[ f.key ] || dayNumber( input[ f.key ] ) === null ? 1 : dayFactor( f, dayNumber( input[ f.key ] ), ctx.today ).factor;
				}
				
			} );
			
			// Formula fields: one pass per formula so chains (a uses b, b uses c…) resolve in any order.
			for ( i = 0; i < formulaPasses; i++ ) {
				fields.forEach( function ( f ) {
					if ( f.type === 'formula' ) {
						vars[ f.key ] = vis[ f.key ] ? calc( f.formula, vars ) : 0;
					}
				} );
			}
		}

		var subtotal = 0, lines = [], mults = [], approx = false, tbd = [], issues = {};
		var HIDE_ZERO = [ 'number', 'slider', 'formula', 'constant', 'toggle', 'quantity' ];
		
		fields.forEach( function ( f ) {
			if ( ! vis[ f.key ] || ( ! hasVar( f ) && f.type !== 'date' ) ) { costs[ f.key ] = 0; return; }
			var x = vars[ f.key ], v = input[ f.key ], role = roleOf( f ), cost = 0, labels = [];
			var sel = isChoice( f ) ? selectedOptions( f, v ) : [];
			var line = { key: f.key, label: f.label, type: f.type, value: x, factor: null, rate: null, options: null, range: null, unit: f.unit || '', cost: null, surcharge: 0, approx: false, tbd: false, qty: null, items: null };

			// Below the minimum in "block" mode: the number is counted as is, but the request is refused.
			if ( ( f.type === 'number' || f.type === 'slider' ) && f.minMode === 'block' && ! blank( f.min ) && input[ f.key ] !== undefined && input[ f.key ] !== '' && num( input[ f.key ] ) < num( f.min ) ) {
				issues[ f.key ] = 'belowMin';
			}

			if ( role === 'multiply' ) {
				costs[ f.key ] = 0;
				if ( ! hasValue( f, v ) ) { return; }
				var fx = factorOf( f, v );
				var mk = isChoice( f ) ? sel.map( kindOf ) : [ kindOf( f ) ];
				if ( mk.indexOf( 'tbd' ) > -1 ) { line.tbd = true; ( isChoice( f ) ? sel.filter( function ( o ) { return kindOf( o ) === 'tbd'; } ).map( function ( o ) { return f.label + ': ' + o.label; } ) : [ f.label ] ).forEach( function ( l ) { tbd.push( l ); } ); }
				if ( mk.indexOf( 'from' ) > -1 ) { approx = true; line.approx = true; }
				line.factor = fx;
				line.options = isChoice( f ) ? sel.map( function ( o ) { return o.label; } ) : null;
				mults.push( line );
				if ( f.showInSummary !== false && ( Math.abs( fx - 1 ) > 1e-9 || line.tbd ) ) { lines.push( line ); }
				return;
			}

			// A date that changes the price (season, weekend, rush) acts as a multiplier on the total.
			if ( f.type === 'date' ) {
				var dnum = dayNumber( v );
				var df = dnum === null ? { factor: 1, labels: [] } : dayFactor( f, dnum, ctx.today );
				costs[ f.key ] = 0;
				if ( Math.abs( df.factor - 1 ) > 1e-9 ) {
					line.factor = df.factor;
					line.options = df.labels;
					line.value = dnum;
					mults.push( line );
					if ( f.showInSummary !== false ) { lines.push( line ); }
				}
				return;
			}

			

			if ( f.type === 'quantity' ) {
				var qs = qtyOf( f, v );
				cost = vars[ f.key + '_total' ];
				qs.forEach( function ( q ) {
					var kind = kindOf( q.option );
					if ( kind === 'from' ) { approx = true; line.approx = true; }
					if ( kind === 'tbd' ) { tbd.push( q.option.label ); line.tbd = true; }
				} );
				costs[ f.key ] = role === 'add' ? cost : 0;
				if ( role === 'add' ) { subtotal += cost; }
				if ( f.showInSummary !== false && qs.length ) {
					line.cost = role === 'add' ? cost : null;
					line.qty = qs.map( function ( q ) { return { label: q.option.label, qty: q.qty, price: num( q.option.price ), kind: kindOf( q.option ) }; } );
					lines.push( line );
				}
				return;
			}

			var rf = null;
			
			if ( ! rf ) {
				if ( NUMERIC.indexOf( f.type ) > -1 ) { cost = numericCost( f, x ); }
				else if ( f.type === 'toggle' ) { cost = x ? num( f.price ) : 0; }
				else if ( f.type === 'time' ) { cost = 0; }
				else { cost = x; }
			}

			var kinds = isChoice( f ) ? sel.map( kindOf ) : ( f.type === 'toggle' && x ? [ kindOf( f ) ] : [] );
			if ( kinds.indexOf( 'tbd' ) > -1 ) { if ( f.type === 'toggle' ) { cost = 0; } line.tbd = true; ( isChoice( f ) ? sel.filter( function ( o ) { return kindOf( o ) === 'tbd'; } ).map( function ( o ) { return f.label + ': ' + o.label; } ) : [ f.label ] ).forEach( function ( l ) { tbd.push( l ); } ); }
			if ( kinds.indexOf( 'from' ) > -1 ) { approx = true; line.approx = true; }

			var priced = role === 'add' && f.type !== 'time' && ! ( NUMERIC.indexOf( f.type ) > -1 && ( f.priceMode || 'none' ) === 'none' );
			costs[ f.key ] = priced ? cost : 0;
			if ( priced ) { subtotal += cost; }

			var show = f.showInSummary !== false && (
				f.type === 'constant' ? priced :
				// A switch that only feeds a formula: the formula's own line already tells the story.
				f.type === 'toggle' && role === 'formula' ? false :
				// A time of day is an answer, not a charge: it is listed with the other details.
				f.type === 'time' ? false :
				( f.type === 'formula' || f.type === 'number' || f.type === 'slider' ) ? true : hasValue( f, v )
			);
			// Priced lines that cost nothing (0 children, empty date range…) are noise, unless the price is still to come.
			if ( show && priced && Math.abs( cost ) < 1e-9 && HIDE_ZERO.indexOf( f.type ) > -1 && ! line.tbd ) { show = false; }
			if ( show ) {
				line.rate = priced && ! ( rf && labels.length ) ? unitRate( f, x ) : null;
				line.options = isChoice( f ) ? sel.map( function ( o ) { return o.label; } ) : ( labels.length ? labels : null );
				line.range = rf ? v : null;
				line.cost = priced ? cost : null;
				if ( rf && Math.abs( rf.factor - 1 ) > 1e-9 ) { line.value = x; }
				lines.push( line );
			}
		} );

		// Inside a group item the multipliers (e.g. "2 coats ×1.6") apply to the item itself.
		if ( ctx.nested ) {
			mults.forEach( function ( m ) { m.surcharge = subtotal * ( m.factor - 1 ); subtotal += m.surcharge; } );
			mults = [];
		}
		return { vars: vars, vis: vis, costs: costs, lines: lines, mults: mults, subtotal: subtotal, approx: approx, tbd: tbd, issues: issues, groups: groups };
	}

	/**
	 * Compute a calculator.
	 *
	 * @param {Object} config Calculator config.
	 * @param {Object} input  Map of field key => raw value.
	 * @param {string} today  YYYY-MM-DD (for rush and seasonal prices); defaults to the browser's date.
	 * @return {Object} Result.
	 */
	function compute( config, input, today ) {
		input = input || {};
		var calcCfg = config.calc || {};
		if ( ! today ) { var dd = new Date(); today = dd.getFullYear() + '-' + pad2( dd.getMonth() + 1 ) + '-' + pad2( dd.getDate() ); }
		var ctx = { today: today, steps: ( config.steps || [] ).filter( function ( st ) { return st && st.conditions && st.conditions.enabled; } ).length ? config.steps : null, stepVisible: null };
		var sc = computeScope( config.fields || [], input, {}, ctx );
		var vars = sc.vars, subtotal = sc.subtotal, lines = sc.lines;

		vars.subtotal = subtotal;
		var total = String( calcCfg.totalFormula || '' ).trim() ? calc( calcCfg.totalFormula, vars ) : subtotal;
		// Multipliers in field order, each with the amount it adds or removes.
		sc.mults.forEach( function ( m ) { m.surcharge = total * ( m.factor - 1 ); total += m.surcharge; } );
		// A total is never negative (e.g. a discount larger than the price) nor absurdly large.
		if ( ! ( total > 0 ) ) { total = 0; }
		if ( total > LIMIT ) { total = LIMIT; }
		// A promo code checked on the server: a percentage or an amount off, never below zero.
		var discount = 0, promo = null;
		
		// Small orders: a fee below a threshold (before the minimum, which may still lift the total).
		var smallFee = 0;
		if ( num( calcCfg.smallOrderBelow ) > 0 && num( calcCfg.smallOrderFee ) > 0 && total > 0 && total < num( calcCfg.smallOrderBelow ) ) {
			smallFee = num( calcCfg.smallOrderFee );
			total += smallFee;
		}
		var minimum = num( calcCfg.minimum ), minimumApplied = false;
		var minimumTopUp = 0, belowMinimum = false;
		if ( minimum > 0 && total > 0 && total < minimum ) {
			// 'block': keep the real total and refuse requests; default 'topup': raise to the minimum.
			if ( calcCfg.minimumMode === 'block' ) { belowMinimum = true; minimumTopUp = minimum - total; }
			else { minimumTopUp = minimum - total; total = minimum; minimumApplied = true; }
		}
		var step = num( calcCfg.roundTo ), rounding = 0;
		if ( step > 0 ) { var rounded = Math.floor( total / step + 0.5 ) * step; rounding = rounded - total; total = rounded; }

		var rate = num( calcCfg.taxRate ), tax = 0, net = total, grand = total;
		if ( rate > 0 && calcCfg.taxMode === 'add' ) { tax = total * rate / 100; grand = total + tax; }
		else if ( rate > 0 && calcCfg.taxMode === 'included' ) { tax = total - total / ( 1 + rate / 100 ); net = total - tax; }

		var pct = num( calcCfg.rangePercent );
		var stepVisible = {};
		( config.steps || [] ).forEach( function ( st ) { stepVisible[ st.id ] = ! ctx.stepVisible || ctx.stepVisible[ st.id ] !== false; } );
		return {
			vars: vars,
			visible: sc.vis,
			stepVisible: stepVisible,
			costs: sc.costs,
			lines: lines,
			groups: sc.groups,
			subtotal: subtotal,
			factor: sc.mults.reduce( function ( p, m ) { return p * m.factor; }, 1 ),
			smallOrderFee: smallFee,
			discount: discount,
			promo: promo && discount > 0 ? String( promo.code || '' ) : '',
			minimumApplied: minimumApplied,
			minimumTopUp: minimumTopUp,
			rounding: rounding,
			belowMinimum: belowMinimum,
			issues: sc.issues,
			approx: sc.approx || sc.tbd.length > 0,
			tbd: sc.tbd,
			net: net,
			tax: tax,
			total: grand,
			low: pct > 0 ? grand * ( 1 - pct / 100 ) : grand,
			high: pct > 0 ? grand * ( 1 + pct / 100 ) : grand
		};
	}

	function formatMoney( n, s ) {
		s = s || {};
		var d = Math.max( 0, Math.min( 4, parseInt( s.decimals, 10 ) || 0 ) );
		var neg = n < 0;
		var fixed = roundTo( Math.abs( n ), d ).toFixed( d );
		var parts = fixed.split( '.' );
		parts[ 0 ] = parts[ 0 ].replace( /\B(?=(\d{3})+(?!\d))/g, s.thousandSep === undefined ? ',' : s.thousandSep );
		var out = parts.join( s.decimalSep || '.' );
		var c = s.currency || '';
		switch ( s.currencyPosition ) {
			case 'after': out = out + c; break;
			case 'after_space': out = out + ' ' + c; break;
			case 'before_space': out = c + ' ' + out; break;
			default: out = c + out;
		}
		return ( neg ? '−' : '' ) + out;
	}

	function formatNumber( n, decimals ) {
		var d = Math.max( 0, Math.min( 4, parseInt( decimals, 10 ) || 0 ) );
		var r = roundTo( n, d );
		return String( d ? r.toFixed( d ).replace( /\.?0+$/, '' ) : r );
	}

	api = root.SnqcEngine = {
		conditions: null,
		selectedOptions: selectedOptions,
		num: num,
		parse: parse,
		calc: calc,
		validate: validate,
		setMessages: setMessages,
		compute: compute,
		formatMoney: formatMoney,
		formatNumber: formatNumber,
		
		dateIssue: dateIssue,
		timeIssue: timeIssue,
		minutesOf: minutesOf,
		hoursOn: hoursOn,
		dayFactor: dayFactor,
		qtyOf: qtyOf,
		kindOf: kindOf,
		dayNumber: dayNumber,
		dayString: dayString,
		isChoice: isChoice,
		isMulti: isMulti,
		hasVar: hasVar,
		roleOf: roleOf,
		hasValue: hasValue,
		RESERVED: RESERVED
	};
} )( typeof window !== 'undefined' ? window : globalThis );
