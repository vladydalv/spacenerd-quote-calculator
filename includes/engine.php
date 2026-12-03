<?php

/**
 * Calculation engine — PHP mirror of assets/js/engine.js.
 *
 * Used to recalculate submissions on the server so totals can't be faked.
 *
 * @package Spacenerd_Quote_Calculator
 */
defined( 'ABSPATH' ) || exit;
/**
 * Safe expression parser/evaluator (no eval).
 */
final class SNQC_Expression {
    const COMPARE = array(
        '==',
        '!=',
        '<',
        '<=',
        '>',
        '>='
    );

    const FUNCS = array(
        'min',
        'max',
        'round',
        'ceil',
        'floor',
        'abs',
        'sqrt',
        'if'
    );

    /** @var array */
    private $tk = array();

    /** @var int */
    private $p = 0;

    /** @var array Parsed AST cache. */
    private static $cache = array();

    /**
     * Half-up rounding identical to JS.
     *
     * @param float $x Value.
     * @param int   $d Decimals.
     * @return float
     */
    public static function round_to( $x, $d ) {
        $f = pow( 10, max( 0, min( 10, (int) floor( $d ) ) ) );
        return floor( $x * $f + 0.5 ) / $f;
    }

    /**
     * Coerce to finite float.
     *
     * @param mixed $x Value.
     * @return float
     */
    public static function num( $x ) {
        if ( is_bool( $x ) ) {
            return ( $x ? 1.0 : 0.0 );
        }
        $x = ( is_numeric( $x ) ? (float) $x : 0.0 );
        return ( is_finite( $x ) ? $x : 0.0 );
    }

    /**
     * Evaluate a formula string.
     *
     * @param string $formula Formula.
     * @param array  $vars    Variables.
     * @return float
     */
    public static function calc( $formula, array $vars ) {
        $key = (string) $formula;
        if ( !array_key_exists( $key, self::$cache ) ) {
            try {
                $parser = new self();
                self::$cache[$key] = $parser->parse( $key );
            } catch ( Exception $e ) {
                self::$cache[$key] = null;
            }
        }
        return self::num( self::evaluate( self::$cache[$key], $vars ) );
    }

    /**
     * Tokenize.
     *
     * @param string $s Source.
     * @return array
     * @throws Exception On invalid input.
     */
    private function tokenize( $s ) {
        $out = array();
        $i = 0;
        $len = strlen( $s );
        while ( $i < $len ) {
            $c = $s[$i];
            if ( ctype_space( $c ) ) {
                $i++;
                continue;
            }
            $rest = substr( $s, $i );
            if ( preg_match( '/^(\\d+(\\.\\d+)?|\\.\\d+)/', $rest, $m ) ) {
                $out[] = array('n', (float) $m[0]);
                $i += strlen( $m[0] );
                continue;
            }
            if ( preg_match( '/^[A-Za-z_][A-Za-z0-9_]*/', $rest, $m ) ) {
                $out[] = array('i', $m[0]);
                $i += strlen( $m[0] );
                continue;
            }
            $two = substr( $s, $i, 2 );
            if ( in_array( $two, array(
                '==',
                '!=',
                '<=',
                '>=',
                '&&',
                '||'
            ), true ) ) {
                $out[] = array('o', $two);
                $i += 2;
                continue;
            }
            if ( false !== strpos( '+-*/%^()<>!?:,', $c ) ) {
                $out[] = array('o', $c);
                $i++;
                continue;
            }
            throw new Exception('Unexpected character');
        }
        return $out;
    }

    /**
     * Parse to AST.
     *
     * @param string $src Source.
     * @return array|null
     * @throws Exception On syntax error.
     */
    public function parse( $src ) {
        $this->tk = $this->tokenize( (string) $src );
        $this->p = 0;
        if ( !$this->tk ) {
            return null;
        }
        $ast = $this->ternary();
        if ( $this->p < count( $this->tk ) ) {
            throw new Exception('Unexpected token');
        }
        return $ast;
    }

    private function is( $v ) {
        return isset( $this->tk[$this->p] ) && 'o' === $this->tk[$this->p][0] && $v === $this->tk[$this->p][1];
    }

    private function expect( $v ) {
        if ( !$this->is( $v ) ) {
            throw new Exception('Expected ' . esc_html( $v ));
        }
        $this->p++;
    }

    private function ternary() {
        $c = $this->logic_or();
        if ( $this->is( '?' ) ) {
            $this->p++;
            $a = $this->ternary();
            $this->expect( ':' );
            return array(
                'k' => '?',
                'c' => $c,
                'a' => $a,
                'b' => $this->ternary(),
            );
        }
        return $c;
    }

    private function logic_or() {
        $l = $this->logic_and();
        while ( $this->is( '||' ) ) {
            $this->p++;
            $l = array(
                'k' => '||',
                'l' => $l,
                'r' => $this->logic_and(),
            );
        }
        return $l;
    }

    private function logic_and() {
        $l = $this->cmp();
        while ( $this->is( '&&' ) ) {
            $this->p++;
            $l = array(
                'k' => '&&',
                'l' => $l,
                'r' => $this->cmp(),
            );
        }
        return $l;
    }

    private function cmp() {
        $l = $this->add();
        while ( isset( $this->tk[$this->p] ) && 'o' === $this->tk[$this->p][0] && in_array( $this->tk[$this->p][1], self::COMPARE, true ) ) {
            $o = $this->tk[$this->p++][1];
            $l = array(
                'k' => $o,
                'l' => $l,
                'r' => $this->add(),
            );
        }
        return $l;
    }

    private function add() {
        $l = $this->mul();
        while ( $this->is( '+' ) || $this->is( '-' ) ) {
            $o = $this->tk[$this->p++][1];
            $l = array(
                'k' => $o,
                'l' => $l,
                'r' => $this->mul(),
            );
        }
        return $l;
    }

    private function mul() {
        $l = $this->unary();
        while ( $this->is( '*' ) || $this->is( '/' ) || $this->is( '%' ) ) {
            $o = $this->tk[$this->p++][1];
            $l = array(
                'k' => $o,
                'l' => $l,
                'r' => $this->unary(),
            );
        }
        return $l;
    }

    private function unary() {
        if ( $this->is( '-' ) || $this->is( '+' ) || $this->is( '!' ) ) {
            $o = $this->tk[$this->p++][1];
            return array(
                'k' => 'u' . $o,
                'a' => $this->unary(),
            );
        }
        return $this->pow();
    }

    private function pow() {
        $b = $this->primary();
        if ( $this->is( '^' ) ) {
            $this->p++;
            return array(
                'k' => '^',
                'l' => $b,
                'r' => $this->unary(),
            );
        }
        return $b;
    }

    private function primary() {
        if ( !isset( $this->tk[$this->p] ) ) {
            throw new Exception('Unexpected end');
        }
        $t = $this->tk[$this->p];
        if ( 'n' === $t[0] ) {
            $this->p++;
            return array(
                'k' => 'n',
                'v' => $t[1],
            );
        }
        if ( 'i' === $t[0] ) {
            $this->p++;
            if ( $this->is( '(' ) ) {
                $this->p++;
                $name = strtolower( $t[1] );
                if ( !in_array( $name, self::FUNCS, true ) ) {
                    throw new Exception('Unknown function');
                }
                $args = array();
                if ( !$this->is( ')' ) ) {
                    $args[] = $this->ternary();
                    while ( $this->is( ',' ) ) {
                        $this->p++;
                        $args[] = $this->ternary();
                    }
                }
                $this->expect( ')' );
                return array(
                    'k' => 'f',
                    'n' => $name,
                    'a' => $args,
                );
            }
            return array(
                'k' => 'v',
                'n' => $t[1],
            );
        }
        if ( $this->is( '(' ) ) {
            $this->p++;
            $e = $this->ternary();
            $this->expect( ')' );
            return $e;
        }
        throw new Exception('Unexpected token');
    }

    /**
     * Evaluate AST.
     *
     * @param array|null $n    Node.
     * @param array      $vars Variables.
     * @return float
     */
    private static function evaluate( $n, array $vars ) {
        if ( !$n ) {
            return 0.0;
        }
        switch ( $n['k'] ) {
            case 'n':
                return (float) $n['v'];
            case 'v':
                return ( isset( $vars[$n['n']] ) ? self::num( $vars[$n['n']] ) : 0.0 );
            case '?':
                return ( self::truthy( self::evaluate( $n['c'], $vars ) ) ? self::evaluate( $n['a'], $vars ) : self::evaluate( $n['b'], $vars ) );
            case 'u-':
                return -self::evaluate( $n['a'], $vars );
            case 'u+':
                return self::evaluate( $n['a'], $vars );
            case 'u!':
                return ( self::truthy( self::evaluate( $n['a'], $vars ) ) ? 0.0 : 1.0 );
            case 'f':
                $a = array();
                foreach ( $n['a'] as $arg ) {
                    $a[] = self::evaluate( $arg, $vars );
                }
                return self::num( self::call( $n['n'], $a ) );
        }
        $l = self::evaluate( $n['l'], $vars );
        $r = self::evaluate( $n['r'], $vars );
        switch ( $n['k'] ) {
            case '+':
                return $l + $r;
            case '-':
                return $l - $r;
            case '*':
                return $l * $r;
            case '/':
                return ( 0.0 === $r ? 0.0 : $l / $r );
            case '%':
                return ( 0.0 === $r ? 0.0 : fmod( $l, $r ) );
            case '^':
                return self::num( @pow( $l, $r ) );
            // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged
            case '==':
                return ( abs( $l - $r ) < 1.0E-9 ? 1.0 : 0.0 );
            case '!=':
                return ( abs( $l - $r ) < 1.0E-9 ? 0.0 : 1.0 );
            case '<':
                return ( $l < $r ? 1.0 : 0.0 );
            case '<=':
                return ( $l <= $r ? 1.0 : 0.0 );
            case '>':
                return ( $l > $r ? 1.0 : 0.0 );
            case '>=':
                return ( $l >= $r ? 1.0 : 0.0 );
            case '&&':
                return ( self::truthy( $l ) && self::truthy( $r ) ? 1.0 : 0.0 );
            case '||':
                return ( self::truthy( $l ) || self::truthy( $r ) ? 1.0 : 0.0 );
        }
        return 0.0;
    }

    /**
     * JavaScript truthiness for numbers: 0 and NaN are false.
     *
     * @param float $v Value.
     * @return bool
     */
    private static function truthy( $v ) {
        return 0.0 != $v && !is_nan( (float) $v );
        // phpcs:ignore Universal.Operators.StrictComparisons.LooseNotEqual
    }

    private static function call( $name, array $a ) {
        $a0 = ( isset( $a[0] ) ? $a[0] : 0.0 );
        switch ( $name ) {
            case 'min':
                return ( $a ? min( $a ) : 0.0 );
            case 'max':
                return ( $a ? max( $a ) : 0.0 );
            case 'round':
                return self::round_to( $a0, ( isset( $a[1] ) ? $a[1] : 0 ) );
            case 'ceil':
                return ceil( $a0 );
            case 'floor':
                return floor( $a0 );
            case 'abs':
                return abs( $a0 );
            case 'sqrt':
                return sqrt( max( 0, $a0 ) );
            case 'if':
                return ( self::truthy( $a0 ) ? ( isset( $a[1] ) ? $a[1] : 0.0 ) : (( isset( $a[2] ) ? $a[2] : 0.0 )) );
        }
        return 0.0;
    }

}

/**
 * Calculator computation.
 */
final class SNQC_Engine {
    const NUMERIC = array('number', 'slider');

    const LIMIT = 1000000000000.0;

    public static function is_multi( $f ) {
        return 'checkbox' === $f['type'] || 'imagechoice' === $f['type'] && !empty( $f['multiple'] );
    }

    public static function is_choice( $f ) {
        return in_array( $f['type'], array(
            'select',
            'radio',
            'checkbox',
            'imagechoice'
        ), true );
    }

    public static function has_var( $f ) {
        return self::is_numeric( $f ) || self::is_choice( $f ) || in_array( $f['type'], array(
            'toggle',
            'formula',
            'constant',
            'quantity',
            'time'
        ), true );
    }

    /**
     * Is the field a plain quantity (number, slider; a date range in Pro)?
     *
     * @param array $f Field.
     * @return bool
     */
    public static function is_numeric( $f ) {
        return in_array( $f['type'], self::NUMERIC, true );
    }

    /**
     * Options with a count each (mirror of JS qtyOf): [ [ 'option' => …, 'qty' => n ], … ].
     *
     * @param array $f Field.
     * @param mixed $v { optionId: qty }.
     * @return array
     */
    public static function qty_of( $f, $v ) {
        $out = array();
        foreach ( (array) $f['options'] as $o ) {
            $q = ( is_array( $v ) && isset( $v[$o['id']] ) ? floor( SNQC_Expression::num( $v[$o['id']] ) ) : 0 );
            if ( $q < 0 ) {
                $q = 0;
            }
            $hi = ( isset( $o['max'] ) && !self::blank( $o['max'] ) ? SNQC_Expression::num( $o['max'] ) : self::LIMIT );
            if ( $q > $hi ) {
                $q = $hi;
            }
            if ( $q > 0 ) {
                $out[] = array(
                    'option' => $o,
                    'qty'    => $q,
                );
            }
        }
        return $out;
    }

    /**
     * "from" / "to be confirmed" / fixed price of an option or switch (mirror of JS kindOf).
     *
     * @param array $o Option or field.
     * @return string
     */
    public static function kind_of( $o ) {
        return ( is_array( $o ) && isset( $o['priceKind'] ) && in_array( $o['priceKind'], array('from', 'tbd'), true ) ? $o['priceKind'] : 'fixed' );
    }

    /**
     * Minutes since midnight of "HH:MM", or null.
     *
     * @param mixed $s Time.
     * @return int|null
     */
    public static function minutes_of( $s ) {
        if ( !is_string( $s ) || !preg_match( '/^(\\d{1,2}):(\\d{2})$/', $s, $m ) || (int) $m[1] > 23 || (int) $m[2] > 59 ) {
            return null;
        }
        return (int) $m[1] * 60 + (int) $m[2];
    }

    /**
     * Opening window [from, to] in minutes for a weekday (0 = Sunday), or null when closed.
     *
     * @param array $f       Field.
     * @param int   $weekday 0-6.
     * @return array|null
     */
    public static function hours_on( $f, $weekday ) {
        $h = ( isset( $f['hours'][$weekday] ) ? $f['hours'][$weekday] : null );
        if ( !is_array( $h ) || count( $h ) < 2 ) {
            return null;
        }
        $a = self::minutes_of( $h[0] );
        $b = self::minutes_of( $h[1] );
        return ( null === $a || null === $b || $b <= $a ? null : array($a, $b) );
    }

    /**
     * Why a chosen time is not available ('' = fine): closed, early, late. Mirrors timeIssue() in engine.js.
     *
     * @param array  $f        Field.
     * @param mixed  $v        "HH:MM".
     * @param string $day      Linked date (Y-m-d) or ''.
     * @param float  $duration Hours.
     * @return string
     */
    public static function time_issue(
        $f,
        $v,
        $day = '',
        $duration = 0
    ) {
        $t = self::minutes_of( $v );
        if ( null === $t ) {
            return '';
        }
        // No opening hours set at all: any time goes.
        $set = false;
        for ($i = 0; $i < 7; $i++) {
            if ( self::hours_on( $f, $i ) ) {
                $set = true;
                break;
            }
        }
        if ( !$set ) {
            return '';
        }
        $dn = self::day_number( $day );
        $days = ( null !== $dn ? array((int) gmdate( 'w', $dn * 86400 )) : array(
            0,
            1,
            2,
            3,
            4,
            5,
            6
        ) );
        $any = false;
        $early = false;
        $late = false;
        foreach ( $days as $wd ) {
            $w = self::hours_on( $f, $wd );
            if ( !$w ) {
                continue;
            }
            $any = true;
            if ( $t < $w[0] ) {
                $early = true;
                continue;
            }
            if ( $t + (int) round( SNQC_Expression::num( $duration ) * 60 ) > $w[1] ) {
                $late = true;
                continue;
            }
            return '';
        }
        if ( !$any ) {
            return ( null !== $dn ? 'closed' : '' );
        }
        return ( $early && !$late ? 'early' : 'late' );
    }

    /**
     * Price factor of one day (mirror of JS dayFactor): [ 'factor' => f, 'labels' => [...] ].
     *
     * @param array  $f     Field.
     * @param int    $d     Day number.
     * @param string $today Y-m-d.
     * @return array
     */
    public static function day_factor( $f, $d, $today ) {
        $num = array('SNQC_Expression', 'num');
        $out = array(
            'factor' => 1.0,
            'labels' => array(),
        );
        $ts = $d * 86400;
        $md = gmdate( 'm-d', $ts );
        foreach ( ( isset( $f['periods'] ) && is_array( $f['periods'] ) ? $f['periods'] : array() ) as $p ) {
            if ( !is_array( $p ) || !preg_match( '/^\\d{2}-\\d{2}$/', ( isset( $p['from'] ) ? $p['from'] : '' ) ) || !preg_match( '/^\\d{2}-\\d{2}$/', ( isset( $p['to'] ) ? $p['to'] : '' ) ) ) {
                continue;
            }
            $hit = ( $p['from'] <= $p['to'] ? $md >= $p['from'] && $md <= $p['to'] : $md >= $p['from'] || $md <= $p['to'] );
            $fx = $num( ( isset( $p['factor'] ) ? $p['factor'] : 1 ) );
            if ( $hit && $fx > 0 && abs( $fx - 1 ) > 1.0E-9 ) {
                $out['factor'] *= $fx;
                $out['labels'][] = ( isset( $p['label'] ) ? (string) $p['label'] : '' );
            }
        }
        $wf = ( isset( $f['weekendFactor'] ) ? $f['weekendFactor'] : '' );
        $wd = ( isset( $f['weekendDays'] ) && is_array( $f['weekendDays'] ) ? $f['weekendDays'] : array(0, 6) );
        if ( !self::blank( $wf ) && $num( $wf ) > 0 && abs( $num( $wf ) - 1 ) > 1.0E-9 && in_array( (int) gmdate( 'w', $ts ), array_map( 'intval', $wd ), true ) ) {
            $out['factor'] *= $num( $wf );
            $out['labels'][] = 'weekend';
        }
        $t = self::day_number( $today );
        $rd = ( isset( $f['rushDays'] ) ? $f['rushDays'] : '' );
        $rf = ( isset( $f['rushFactor'] ) ? $f['rushFactor'] : '' );
        if ( null !== $t && !self::blank( $rd ) && $num( $rd ) > 0 && $num( $rf ) > 0 && abs( $num( $rf ) - 1 ) > 1.0E-9 && $d - $t < $num( $rd ) ) {
            $out['factor'] *= $num( $rf );
            $out['labels'][] = 'rush';
        }
        return $out;
    }

    /**
     * Role of a field's number: add | multiply | formula (mirror of JS roleOf).
     *
     * @param array $f Field.
     * @return string
     */
    public static function role_of( $f ) {
        if ( (self::is_choice( $f ) || 'toggle' === $f['type']) && isset( $f['role'] ) && in_array( $f['role'], array('add', 'multiply', 'formula'), true ) ) {
            return $f['role'];
        }
        return ( false === $f['addToTotal'] ? 'formula' : 'add' );
    }

    /**
     * Multiplier of a 'multiply' field.
     *
     * @param array $f Field.
     * @param mixed $v Value.
     * @return float
     */
    private static function factor_of( $f, $v ) {
        if ( 'toggle' === $f['type'] ) {
            return ( $v && 'tbd' !== self::kind_of( $f ) ? SNQC_Expression::num( $f['price'] ) : 1.0 );
        }
        $p = 1.0;
        foreach ( self::selected_options( $f, $v ) as $o ) {
            // An option without a price yet changes nothing; it is listed as "to be confirmed" instead.
            if ( 'tbd' !== self::kind_of( $o ) ) {
                $p *= SNQC_Expression::num( $o['price'] );
            }
        }
        return $p;
    }

    private static function blank( $v ) {
        return '' === $v || null === $v;
    }

    public static function selected_options( $f, $v ) {
        if ( self::is_multi( $f ) ) {
            $ids = ( is_array( $v ) ? $v : array() );
        } else {
            $ids = ( is_string( $v ) && '' !== $v ? array($v) : array() );
        }
        $out = array();
        $seen = array();
        foreach ( $ids as $id ) {
            foreach ( (array) $f['options'] as $o ) {
                if ( $o['id'] === $id && !isset( $seen[$id] ) ) {
                    $out[] = $o;
                    $seen[$id] = true;
                }
            }
        }
        return $out;
    }

    private static function day_number( $s ) {
        if ( !preg_match( '/^(\\d{4})-(\\d{2})-(\\d{2})$/', (string) $s, $m ) ) {
            return null;
        }
        return (int) round( gmmktime(
            0,
            0,
            0,
            (int) $m[2],
            (int) $m[3],
            (int) $m[1]
        ) / 86400 );
    }

    /**
     * Blocked dates as [from, to] day numbers.
     *
     * @param array $f Field.
     * @return array
     */
    private static function blocked_ranges( $f ) {
        $out = array();
        foreach ( preg_split( '/[\\r\\n,;]+/', ( isset( $f['blockedDates'] ) ? (string) $f['blockedDates'] : '' ) ) as $line ) {
            if ( !preg_match( '/^\\s*(\\d{4}-\\d{2}-\\d{2})\\s*(?:(?:\\.\\.|–|—|-)\\s*(\\d{4}-\\d{2}-\\d{2}))?\\s*$/u', $line, $m ) ) {
                continue;
            }
            $a = self::day_number( $m[1] );
            $b = ( !empty( $m[2] ) ? self::day_number( $m[2] ) : $a );
            if ( null !== $a && null !== $b ) {
                $out[] = array(min( $a, $b ), max( $a, $b ));
            }
        }
        return $out;
    }

    /**
     * Why a chosen date is not available ('' = fine). Mirrors dateIssue() in engine.js.
     *
     * @param array  $f     Field.
     * @param mixed  $v     Value.
     * @param string $today Y-m-d.
     * @param int    $slack Extra days of tolerance (time zones).
     * @return string
     */
    public static function date_issue(
        $f,
        $v,
        $today,
        $slack = 0
    ) {
        $f = array_merge( array(
            'minAhead'  => '',
            'maxAhead'  => '',
            'minLength' => '',
            'maxLength' => '',
            'countMode' => 'nights',
        ), $f );
        $t = self::day_number( $today );
        if ( null === $t ) {
            return '';
        }
        $blocked = self::blocked_ranges( $f );
        $closed = ( isset( $f['closedDays'] ) && is_array( $f['closedDays'] ) ? $f['closedDays'] : array() );
        $edge = static function ( $d ) use(
            $f,
            $t,
            $slack,
            $closed
        ) {
            // Empty = from today: a quote is for work that has not happened yet.
            if ( $d < $t + (( self::blank( $f['minAhead'] ) ? 0 : (float) $f['minAhead'] )) - $slack ) {
                return 'early';
            }
            if ( !self::blank( $f['maxAhead'] ) && $d > $t + (float) $f['maxAhead'] + $slack ) {
                return 'late';
            }
            if ( in_array( (int) gmdate( 'w', $d * 86400 ), $closed, true ) ) {
                return 'closed';
            }
            return '';
        };
        $hits = static function ( $a, $b ) use($blocked) {
            foreach ( $blocked as $r ) {
                if ( $r[0] <= $b && $r[1] >= $a ) {
                    return true;
                }
            }
            return false;
        };
        if ( 'date' === $f['type'] ) {
            $d = self::day_number( ( is_string( $v ) ? $v : '' ) );
            if ( null === $d ) {
                return '';
            }
            $e = $edge( $d );
            return ( '' !== $e ? $e : (( $hits( $d, $d ) ? 'blocked' : '' )) );
        }
        return '';
    }

    private static function raw_value( $f, $v ) {
        $num = array('SNQC_Expression', 'num');
        switch ( $f['type'] ) {
            case 'number':
            case 'slider':
                $n = ( null === $v || '' === $v ? $num( $f['default'] ) : $num( $v ) );
                $lo = ( !self::blank( $f['min'] ) ? $num( $f['min'] ) : 0.0 );
                $hi = ( !self::blank( $f['max'] ) ? $num( $f['max'] ) : self::LIMIT );
                if ( $n < $lo ) {
                    $n = $lo;
                }
                if ( $n > $hi ) {
                    $n = $hi;
                }
                return $n;
            case 'toggle':
                return ( $v ? 1.0 : 0.0 );
            case 'constant':
                return $num( $f['price'] );
            case 'quantity':
                $s = 0.0;
                foreach ( self::qty_of( $f, $v ) as $q ) {
                    $s += $q['qty'];
                }
                return $s;
            case 'time':
                $m = self::minutes_of( $v );
                return ( null === $m ? 0.0 : (float) $m );
        }
        if ( self::is_choice( $f ) ) {
            $s = 0.0;
            foreach ( self::selected_options( $f, $v ) as $o ) {
                $s += ( 'tbd' === self::kind_of( $o ) ? 0.0 : $num( $o['price'] ) );
            }
            return $s;
        }
        return 0.0;
    }

    public static function has_value( $f, $v ) {
        if ( self::is_choice( $f ) ) {
            return count( self::selected_options( $f, $v ) ) > 0;
        }
        if ( 'toggle' === $f['type'] ) {
            return (bool) $v;
        }
        if ( 'quantity' === $f['type'] ) {
            return count( self::qty_of( $f, $v ) ) > 0;
        }
        if ( 'time' === $f['type'] ) {
            return null !== self::minutes_of( $v );
        }
        if ( in_array( $f['type'], array('number', 'slider', 'constant'), true ) ) {
            return true;
        }
        return is_scalar( $v ) && '' !== trim( (string) $v );
    }

    /**
     * Visibility rules are a Pro feature: the Pro version plugs its checker in here.
     * callable( array $conditions, array $by_id, array $input, array $vars, array $vis ): bool
     *
     * @var callable|null
     */
    public static $conditions = null;

    private static function is_visible(
        $f,
        $by_id,
        $input,
        $vars,
        $vis
    ) {
        $c = ( isset( $f['conditions'] ) ? $f['conditions'] : array() );
        if ( empty( $c['enabled'] ) || empty( $c['rules'] ) || !self::$conditions ) {
            return true;
        }
        return (bool) call_user_func(
            self::$conditions,
            $c,
            $by_id,
            $input,
            $vars,
            $vis
        );
    }

    /**
     * Price per unit behind a numeric line (mirror of JS unitRate).
     *
     * @param array $f Field.
     * @param float $x Value.
     * @return float|null
     */
    private static function unit_rate( $f, $x ) {
        if ( !self::is_numeric( $f ) ) {
            return null;
        }
        if ( 'unit' === $f['priceMode'] ) {
            return SNQC_Expression::num( $f['price'] );
        }
        if ( 'tiers' === $f['priceMode'] ) {
            foreach ( (array) $f['tiers'] as $t ) {
                $from = ( self::blank( $t['from'] ) ? -INF : SNQC_Expression::num( $t['from'] ) );
                $to = ( self::blank( $t['to'] ) ? INF : SNQC_Expression::num( $t['to'] ) );
                if ( $x >= $from && $x <= $to ) {
                    return ( !empty( $t['flat'] ) ? null : SNQC_Expression::num( $t['price'] ) );
                }
            }
        }
        return null;
    }

    private static function numeric_cost( $f, $x ) {
        $price = SNQC_Expression::num( $f['price'] );
        switch ( $f['priceMode'] ) {
            case 'unit':
                return $x * $price;
            case 'fixed':
                return ( $x > 0 ? $price : 0.0 );
            case 'tiers':
                foreach ( (array) $f['tiers'] as $t ) {
                    $from = ( self::blank( $t['from'] ) ? -INF : SNQC_Expression::num( $t['from'] ) );
                    $to = ( self::blank( $t['to'] ) ? INF : SNQC_Expression::num( $t['to'] ) );
                    if ( $x >= $from && $x <= $to ) {
                        return ( !empty( $t['flat'] ) ? SNQC_Expression::num( $t['price'] ) : $x * SNQC_Expression::num( $t['price'] ) );
                    }
                }
                return 0.0;
        }
        return 0.0;
    }

    /**
     * One scope of fields: the calculator itself, or one item of a repeatable group (mirror of JS computeScope).
     *
     * @param array $fields Fields of the scope.
     * @param array $input  Raw values of the scope.
     * @param array $outer  Variables visible from the enclosing scope.
     * @param array $ctx    [ 'today' => Y-m-d, 'steps' => steps with conditions or null ] — stepVisible is written back.
     * @return array
     */
    private static function compute_scope(
        array $fields,
        array $input,
        array $outer,
        array &$ctx
    ) {
        $num = array('SNQC_Expression', 'num');
        $by_id = array();
        $vars = $outer;
        $vis = array();
        $costs = array();
        $groups = array();
        $formula_passes = 0;
        foreach ( $fields as $f ) {
            $by_id[$f['id']] = $f;
            $vars[$f['key']] = self::raw_value( $f, ( isset( $input[$f['key']] ) ? $input[$f['key']] : null ) );
            if ( 'formula' === $f['type'] ) {
                $formula_passes++;
            }
        }
        $formula_passes = max( 2, min( 25, $formula_passes ) );
        $steps = ( !empty( $ctx['steps'] ) ? $ctx['steps'] : null );
        for ($pass = 0; $pass < 3; $pass++) {
            if ( $steps ) {
                $ctx['stepVisible'] = array();
                foreach ( $steps as $st ) {
                    $ctx['stepVisible'][$st['id']] = self::is_visible(
                        $st,
                        $by_id,
                        $input,
                        $vars,
                        $vis
                    );
                }
            }
            foreach ( $fields as $f ) {
                $on = empty( $ctx['stepVisible'] ) || empty( $f['step'] ) || !isset( $ctx['stepVisible'][$f['step']] ) || false !== $ctx['stepVisible'][$f['step']];
                $vis[$f['key']] = $on && self::is_visible(
                    $f,
                    $by_id,
                    $input,
                    $vars,
                    $vis
                );
            }
            foreach ( $fields as $f ) {
                $v = ( isset( $input[$f['key']] ) ? $input[$f['key']] : null );
                $vars[$f['key']] = ( $vis[$f['key']] ? self::raw_value( $f, $v ) : 0.0 );
                if ( 'quantity' === $f['type'] ) {
                    foreach ( (array) $f['options'] as $o ) {
                        $vars[$f['key'] . '_' . $o['id']] = 0.0;
                    }
                    $sum = 0.0;
                    foreach ( ( $vis[$f['key']] ? self::qty_of( $f, $v ) : array() ) as $q ) {
                        $vars[$f['key'] . '_' . $q['option']['id']] = (float) $q['qty'];
                        $sum += ( 'tbd' === self::kind_of( $q['option'] ) ? 0.0 : $q['qty'] * $num( $q['option']['price'] ) );
                    }
                    $vars[$f['key'] . '_total'] = $sum;
                }
                if ( 'date' === $f['type'] ) {
                    $dn = ( $vis[$f['key']] ? self::day_number( ( is_string( $v ) ? $v : '' ) ) : null );
                    $vars[$f['key'] . '_factor'] = ( null === $dn ? 1.0 : self::day_factor( $f, $dn, $ctx['today'] )['factor'] );
                }
            }
            for ($i = 0; $i < $formula_passes; $i++) {
                foreach ( $fields as $f ) {
                    if ( 'formula' === $f['type'] ) {
                        $vars[$f['key']] = ( $vis[$f['key']] ? SNQC_Expression::calc( $f['formula'], $vars ) : 0.0 );
                    }
                }
            }
        }
        $subtotal = 0.0;
        $lines = array();
        $mults = array();
        $approx = false;
        $tbd = array();
        $issues = array();
        $hide_zero = array(
            'number',
            'slider',
            'formula',
            'constant',
            'toggle',
            'quantity'
        );
        foreach ( $fields as $f ) {
            if ( !$vis[$f['key']] || !self::has_var( $f ) && 'date' !== $f['type'] ) {
                $costs[$f['key']] = 0.0;
                continue;
            }
            $x = $vars[$f['key']];
            $v = ( isset( $input[$f['key']] ) ? $input[$f['key']] : null );
            $role = self::role_of( $f );
            $cost = 0.0;
            $labels = array();
            $sel = ( self::is_choice( $f ) ? self::selected_options( $f, $v ) : array() );
            $names = null;
            if ( self::is_choice( $f ) ) {
                $names = array();
                foreach ( $sel as $o ) {
                    $names[] = $o['label'];
                }
            }
            $line = array(
                'key'       => $f['key'],
                'label'     => $f['label'],
                'type'      => $f['type'],
                'value'     => $x,
                'factor'    => null,
                'rate'      => null,
                'options'   => null,
                'range'     => null,
                'unit'      => ( isset( $f['unit'] ) ? $f['unit'] : '' ),
                'cost'      => null,
                'surcharge' => 0.0,
                'approx'    => false,
                'tbd'       => false,
                'qty'       => null,
                'items'     => null,
            );
            if ( in_array( $f['type'], array('number', 'slider'), true ) && isset( $f['minMode'] ) && 'block' === $f['minMode'] && !self::blank( $f['min'] ) && null !== $v && '' !== $v && $num( $v ) < $num( $f['min'] ) ) {
                $issues[$f['key']] = 'belowMin';
            }
            if ( 'multiply' === $role ) {
                $costs[$f['key']] = 0.0;
                if ( !self::has_value( $f, $v ) ) {
                    continue;
                }
                $fx = self::factor_of( $f, $v );
                $mk = array();
                if ( self::is_choice( $f ) ) {
                    foreach ( $sel as $o ) {
                        $mk[] = self::kind_of( $o );
                    }
                } else {
                    $mk[] = self::kind_of( $f );
                }
                if ( in_array( 'tbd', $mk, true ) ) {
                    $line['tbd'] = true;
                    if ( self::is_choice( $f ) ) {
                        foreach ( $sel as $o ) {
                            if ( 'tbd' === self::kind_of( $o ) ) {
                                $tbd[] = $f['label'] . ': ' . $o['label'];
                            }
                        }
                    } else {
                        $tbd[] = $f['label'];
                    }
                }
                if ( in_array( 'from', $mk, true ) ) {
                    $approx = true;
                    $line['approx'] = true;
                }
                $line['factor'] = $fx;
                $line['options'] = $names;
                $show = false !== $f['showInSummary'] && (abs( $fx - 1 ) > 1.0E-9 || $line['tbd']);
                $mults[] = array(
                    'fx'   => $fx,
                    'line' => ( $show ? count( $lines ) : null ),
                );
                if ( $show ) {
                    $lines[] = $line;
                }
                continue;
            }
            if ( 'date' === $f['type'] ) {
                $dn = self::day_number( ( is_string( $v ) ? $v : '' ) );
                $df = ( null === $dn ? array(
                    'factor' => 1.0,
                    'labels' => array(),
                ) : self::day_factor( $f, $dn, $ctx['today'] ) );
                $costs[$f['key']] = 0.0;
                if ( abs( $df['factor'] - 1 ) > 1.0E-9 ) {
                    $line['factor'] = $df['factor'];
                    $line['options'] = $df['labels'];
                    $line['value'] = (float) $dn;
                    $show = false !== $f['showInSummary'];
                    $mults[] = array(
                        'fx'   => $df['factor'],
                        'line' => ( $show ? count( $lines ) : null ),
                    );
                    if ( $show ) {
                        $lines[] = $line;
                    }
                }
                continue;
            }
            if ( 'quantity' === $f['type'] ) {
                $qs = self::qty_of( $f, $v );
                $cost = $vars[$f['key'] . '_total'];
                foreach ( $qs as $q ) {
                    $kind = self::kind_of( $q['option'] );
                    if ( 'from' === $kind ) {
                        $approx = true;
                        $line['approx'] = true;
                    }
                    if ( 'tbd' === $kind ) {
                        $tbd[] = $q['option']['label'];
                        $line['tbd'] = true;
                    }
                }
                $costs[$f['key']] = ( 'add' === $role ? $cost : 0.0 );
                if ( 'add' === $role ) {
                    $subtotal += $cost;
                }
                if ( false !== $f['showInSummary'] && $qs ) {
                    $line['cost'] = ( 'add' === $role ? $cost : null );
                    $line['qty'] = array();
                    foreach ( $qs as $q ) {
                        $line['qty'][] = array(
                            'label' => $q['option']['label'],
                            'qty'   => $q['qty'],
                            'price' => $num( $q['option']['price'] ),
                            'kind'  => self::kind_of( $q['option'] ),
                        );
                    }
                    $lines[] = $line;
                }
                continue;
            }
            $rf = null;
            if ( !$rf ) {
                if ( self::is_numeric( $f ) ) {
                    $cost = self::numeric_cost( $f, $x );
                } elseif ( 'toggle' === $f['type'] ) {
                    $cost = ( $x ? $num( $f['price'] ) : 0.0 );
                } elseif ( 'time' === $f['type'] ) {
                    $cost = 0.0;
                } else {
                    $cost = $x;
                }
            }
            $kinds = array();
            if ( self::is_choice( $f ) ) {
                foreach ( $sel as $o ) {
                    $kinds[] = self::kind_of( $o );
                }
            } elseif ( 'toggle' === $f['type'] && $x ) {
                $kinds[] = self::kind_of( $f );
            }
            if ( in_array( 'tbd', $kinds, true ) ) {
                if ( 'toggle' === $f['type'] ) {
                    $cost = 0.0;
                }
                $line['tbd'] = true;
                if ( self::is_choice( $f ) ) {
                    foreach ( $sel as $o ) {
                        if ( 'tbd' === self::kind_of( $o ) ) {
                            $tbd[] = $f['label'] . ': ' . $o['label'];
                        }
                    }
                } else {
                    $tbd[] = $f['label'];
                }
            }
            if ( in_array( 'from', $kinds, true ) ) {
                $approx = true;
                $line['approx'] = true;
            }
            $priced = 'add' === $role && 'time' !== $f['type'] && !(self::is_numeric( $f ) && 'none' === $f['priceMode']);
            $costs[$f['key']] = ( $priced ? $cost : 0.0 );
            if ( $priced ) {
                $subtotal += $cost;
            }
            if ( 'constant' === $f['type'] ) {
                $show = $priced;
            } elseif ( 'toggle' === $f['type'] && 'formula' === $role || 'time' === $f['type'] ) {
                $show = false;
            } else {
                $show = in_array( $f['type'], array('formula', 'number', 'slider'), true ) || self::has_value( $f, $v );
            }
            if ( $show && $priced && abs( $cost ) < 1.0E-9 && in_array( $f['type'], $hide_zero, true ) && !$line['tbd'] ) {
                $show = false;
            }
            if ( $show && false !== $f['showInSummary'] ) {
                $line['rate'] = ( $priced && !($rf && $labels) ? self::unit_rate( $f, $x ) : null );
                $line['options'] = ( self::is_choice( $f ) ? $names : (( $labels ? $labels : null )) );
                $line['range'] = ( $rf ? $v : null );
                $line['cost'] = ( $priced ? $cost : null );
                $lines[] = $line;
            }
        }
        // Inside a group item the multipliers (e.g. "2 coats ×1.6") apply to the item itself.
        if ( !empty( $ctx['nested'] ) ) {
            foreach ( $mults as $m ) {
                $sur = $subtotal * ($m['fx'] - 1);
                $subtotal += $sur;
                if ( null !== $m['line'] ) {
                    $lines[$m['line']]['surcharge'] = $sur;
                }
            }
            $mults = array();
        }
        return array(
            'vars'     => $vars,
            'vis'      => $vis,
            'costs'    => $costs,
            'lines'    => $lines,
            'mults'    => $mults,
            'subtotal' => $subtotal,
            'approx'   => $approx,
            'tbd'      => $tbd,
            'issues'   => $issues,
            'groups'   => $groups,
        );
    }

    /**
     * Compute a calculator.
     *
     * @param array  $config Sanitized config.
     * @param array  $input  Sanitized input (key => value).
     * @param string $today  Y-m-d in the site's time zone (rush and seasonal prices).
     * @return array
     */
    public static function compute( array $config, array $input, $today = '' ) {
        $cc = $config['calc'];
        $today = ( $today ? $today : (( function_exists( 'wp_date' ) ? wp_date( 'Y-m-d' ) : gmdate( 'Y-m-d' ) )) );
        $with = array();
        foreach ( ( isset( $config['steps'] ) ? $config['steps'] : array() ) as $st ) {
            if ( !empty( $st['conditions']['enabled'] ) ) {
                $with[] = $st;
            }
        }
        $ctx = array(
            'today'       => $today,
            'steps'       => ( $with ? $config['steps'] : null ),
            'stepVisible' => null,
        );
        $sc = self::compute_scope(
            $config['fields'],
            $input,
            array(),
            $ctx
        );
        $vars = $sc['vars'];
        $subtotal = $sc['subtotal'];
        $lines = $sc['lines'];
        $vars['subtotal'] = $subtotal;
        $total = ( '' !== trim( $cc['totalFormula'] ) ? SNQC_Expression::calc( $cc['totalFormula'], $vars ) : $subtotal );
        $factor = 1.0;
        foreach ( $sc['mults'] as $m ) {
            $factor *= $m['fx'];
            $sur = $total * ($m['fx'] - 1);
            $total += $sur;
            if ( null !== $m['line'] ) {
                $lines[$m['line']]['surcharge'] = $sur;
            }
        }
        // A total is never negative (e.g. a discount larger than the price) nor absurdly large.
        if ( !($total > 0) ) {
            $total = 0.0;
        }
        if ( $total > self::LIMIT ) {
            $total = self::LIMIT;
        }
        // A promo code checked before compute(): a percentage or an amount off, never below zero.
        $discount = 0.0;
        $promo = null;
        $small_fee = 0.0;
        $below = ( isset( $cc['smallOrderBelow'] ) ? (float) $cc['smallOrderBelow'] : 0.0 );
        $fee = ( isset( $cc['smallOrderFee'] ) ? (float) $cc['smallOrderFee'] : 0.0 );
        if ( $below > 0 && $fee > 0 && $total > 0 && $total < $below ) {
            $small_fee = $fee;
            $total += $fee;
        }
        $minimum = (float) $cc['minimum'];
        $min_applied = false;
        $top_up = 0.0;
        $below_minimum = false;
        if ( $minimum > 0 && $total > 0 && $total < $minimum ) {
            $top_up = $minimum - $total;
            if ( isset( $cc['minimumMode'] ) && 'block' === $cc['minimumMode'] ) {
                $below_minimum = true;
            } else {
                $total = $minimum;
                $min_applied = true;
            }
        }
        $step = (float) $cc['roundTo'];
        $rounding = 0.0;
        if ( $step > 0 ) {
            $rounded = floor( $total / $step + 0.5 ) * $step;
            $rounding = $rounded - $total;
            $total = $rounded;
        }
        $rate = (float) $cc['taxRate'];
        $tax = 0.0;
        $net = $total;
        $grand = $total;
        if ( $rate > 0 && 'add' === $cc['taxMode'] ) {
            $tax = $total * $rate / 100;
            $grand = $total + $tax;
        } elseif ( $rate > 0 && 'included' === $cc['taxMode'] ) {
            $tax = $total - $total / (1 + $rate / 100);
            $net = $total - $tax;
        }
        $pct = (float) $cc['rangePercent'];
        $step_visible = array();
        foreach ( ( isset( $config['steps'] ) ? $config['steps'] : array() ) as $st ) {
            $step_visible[$st['id']] = empty( $ctx['stepVisible'] ) || !isset( $ctx['stepVisible'][$st['id']] ) || false !== $ctx['stepVisible'][$st['id']];
        }
        return array(
            'vars'           => $vars,
            'visible'        => $sc['vis'],
            'stepVisible'    => $step_visible,
            'costs'          => $sc['costs'],
            'lines'          => $lines,
            'groups'         => $sc['groups'],
            'subtotal'       => $subtotal,
            'factor'         => $factor,
            'smallOrderFee'  => $small_fee,
            'discount'       => $discount,
            'promo'          => ( $promo && $discount > 0 && isset( $promo['code'] ) ? (string) $promo['code'] : '' ),
            'minimumApplied' => $min_applied,
            'minimumTopUp'   => $top_up,
            'rounding'       => $rounding,
            'belowMinimum'   => $below_minimum,
            'issues'         => $sc['issues'],
            'approx'         => $sc['approx'] || count( $sc['tbd'] ) > 0,
            'tbd'            => $sc['tbd'],
            'net'            => $net,
            'tax'            => $tax,
            'total'          => $grand,
            'low'            => ( $pct > 0 ? $grand * (1 - $pct / 100) : $grand ),
            'high'           => ( $pct > 0 ? $grand * (1 + $pct / 100) : $grand ),
        );
    }

    /**
     * Format money with calculator settings.
     *
     * @param float $n Amount.
     * @param array $s Settings.
     * @return string
     */
    public static function format_money( $n, $s ) {
        $d = max( 0, min( 4, (int) $s['decimals'] ) );
        $out = number_format(
            SNQC_Expression::round_to( abs( $n ), $d ),
            $d,
            $s['decimalSep'],
            $s['thousandSep']
        );
        $c = $s['currency'];
        switch ( $s['currencyPosition'] ) {
            case 'after':
                $out = $out . $c;
                break;
            case 'after_space':
                $out = $out . " " . $c;
                break;
            case 'before_space':
                $out = $c . " " . $out;
                break;
            default:
                $out = $c . $out;
        }
        return (( $n < 0 ? '−' : '' )) . $out;
    }

    public static function format_number( $n, $decimals = 2 ) {
        $d = max( 0, min( 4, (int) $decimals ) );
        $r = SNQC_Expression::round_to( $n, $d );
        return ( $d ? rtrim( rtrim( number_format(
            $r,
            $d,
            '.',
            ''
        ), '0' ), '.' ) : (string) (int) $r );
    }

}
