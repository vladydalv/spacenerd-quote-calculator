<?php

/**
 * REST API: request submission + calculator list for the block editor.
 *
 * @package Spacenerd_Quote_Calculator
 */
defined( 'ABSPATH' ) || exit;
/**
 * Register routes.
 */
function snqc_rest_routes() {
    register_rest_route( 'snqc/v1', '/submit', array(
        'methods'             => 'POST',
        'callback'            => 'snqc_rest_submit',
        'permission_callback' => '__return_true',
    ) );
    register_rest_route( 'snqc/v1', '/calculators', array(
        'methods'             => 'GET',
        'callback'            => 'snqc_rest_list',
        'permission_callback' => static function () {
            return current_user_can( 'edit_pages' );
        },
    ) );
    register_rest_route( 'snqc/v1', '/calculators/(?P<id>\\d+)', array(
        'methods'             => 'GET',
        'callback'            => static function ( WP_REST_Request $req ) {
            $id = absint( $req['id'] );
            return rest_ensure_response( array(
                'id'     => $id,
                'title'  => get_the_title( $id ),
                'status' => get_post_status( $id ),
                'config' => snqc_public_config( snqc_get_config( $id ) ),
            ) );
        },
        'permission_callback' => static function ( WP_REST_Request $req ) {
            $id = absint( $req['id'] );
            return 'snqc_calc' === get_post_type( $id ) && current_user_can( 'edit_post', $id );
        },
    ) );
}

add_action( 'rest_api_init', 'snqc_rest_routes' );
/**
 * List calculators (block editor): names only; the config of the chosen one is loaded separately.
 *
 * @return WP_REST_Response
 */
function snqc_rest_list() {
    $posts = get_posts( array(
        'lang'           => '',
        'post_type'      => 'snqc_calc',
        'post_status'    => array('publish', 'draft'),
        'posts_per_page' => 200,
        'orderby'        => 'title',
        'order'          => 'ASC',
    ) );
    $out = array();
    foreach ( $posts as $p ) {
        if ( !current_user_can( 'edit_post', $p->ID ) ) {
            continue;
        }
        $out[] = array(
            'id'     => $p->ID,
            'title'  => ( $p->post_title ? $p->post_title : '#' . $p->ID ),
            'status' => $p->post_status,
            'fields' => count( snqc_get_config( $p->ID )['fields'] ),
        );
    }
    return rest_ensure_response( $out );
}

/**
 * Validate a Y-m-d date.
 *
 * @param mixed $v Value.
 * @return string
 */
function snqc_clean_date(  $v  ) {
    $v = ( is_string( $v ) ? $v : '' );
    return ( preg_match( '/^\\d{4}-\\d{2}-\\d{2}$/', $v ) && checkdate( (int) substr( $v, 5, 2 ), (int) substr( $v, 8, 2 ), (int) substr( $v, 0, 4 ) ) ? $v : '' );
}

/**
 * Sanitize submitted values against the config.
 *
 * @param array $config Config.
 * @param mixed $raw    Raw values.
 * @return array
 */
function snqc_clean_input(  array $config, $raw  ) {
    return snqc_clean_scope( $config['fields'], $raw );
}

/**
 * Clean the values of one scope of fields (the calculator, or one item of a group).
 *
 * @param array $fields Fields.
 * @param mixed $raw    Raw values.
 * @return array
 */
function snqc_clean_scope(  array $fields, $raw  ) {
    $raw = ( is_array( $raw ) ? $raw : array() );
    $out = array();
    foreach ( $fields as $f ) {
        $k = $f['key'];
        $v = ( isset( $raw[$k] ) ? $raw[$k] : null );
        switch ( $f['type'] ) {
            case 'number':
            case 'slider':
                $out[$k] = ( is_numeric( $v ) ? (float) $v : '' );
                break;
            case 'select':
            case 'radio':
            case 'checkbox':
            case 'imagechoice':
                $ids = array();
                foreach ( $f['options'] as $o ) {
                    $ids[] = $o['id'];
                }
                if ( SNQC_Engine::is_multi( $f ) ) {
                    $out[$k] = array_values( array_intersect( array_map( 'strval', array_filter( ( is_array( $v ) ? $v : array() ), 'is_scalar' ) ), $ids ) );
                } else {
                    $out[$k] = ( is_string( $v ) && in_array( $v, $ids, true ) ? $v : '' );
                }
                break;
            case 'quantity':
                $out[$k] = array();
                foreach ( $f['options'] as $o ) {
                    $q = ( is_array( $v ) && isset( $v[$o['id']] ) && is_numeric( $v[$o['id']] ) ? max( 0, (int) $v[$o['id']] ) : 0 );
                    if ( $q > 0 ) {
                        $out[$k][$o['id']] = $q;
                    }
                }
                break;
            case 'toggle':
                $out[$k] = !empty( $v ) && 'false' !== $v;
                break;
            case 'date':
                $out[$k] = snqc_clean_date( $v );
                break;
            case 'time':
                $out[$k] = ( is_string( $v ) && preg_match( '/^(\\d{1,2}):(\\d{2})$/', trim( $v ), $m ) && (int) $m[1] <= 23 && (int) $m[2] <= 59 ? sprintf( '%02d:%s', (int) $m[1], $m[2] ) : '' );
                break;
            case 'text':
            case 'address':
                $out[$k] = mb_substr( sanitize_text_field( (string) (( is_scalar( $v ) ? $v : '' )) ), 0, 500 );
                break;
            case 'textarea':
                $out[$k] = mb_substr( sanitize_textarea_field( (string) (( is_scalar( $v ) ? $v : '' )) ), 0, 5000 );
                break;
        }
    }
    return $out;
}

/**
 * Validation errors of one scope: required answers, dates, times, counts. Keys are field keys
 * (for group items "group.index.key").
 *
 * @param array  $fields  Fields.
 * @param array  $input   Clean values.
 * @param array  $visible Visibility from the engine (per key; items use their own).
 * @param array  $vars    Variables of the scope (for linked date / duration fields).
 * @param string $prefix  Key prefix for group items.
 * @param array  $issues  Engine issues (e.g. belowMin).
 * @param array  $groups  Per-item engine results of groups in this scope.
 * @return array
 */
function snqc_validate_scope(
    array $fields,
    array $input,
    array $visible,
    array $vars,
    $prefix,
    array $issues,
    array $groups = array()
) {
    $errors = array();
    $by_key = array();
    foreach ( $fields as $f ) {
        $by_key[$f['key']] = $f;
    }
    foreach ( $fields as $f ) {
        $k = $f['key'];
        if ( empty( $visible[$k] ) || in_array( $f['type'], array('formula', 'heading', 'constant'), true ) ) {
            continue;
        }
        $val = ( isset( $input[$k] ) ? $input[$k] : null );
        $ek = $prefix . $k;
        if ( $f['required'] && (!SNQC_Engine::has_value( $f, $val ) || in_array( $f['type'], array('number', 'slider'), true ) && '' === $val) ) {
            $errors[$ek] = __( 'This field is required.', 'spacenerd-quote-calculator' );
            continue;
        }
        if ( isset( $issues[$k] ) && 'belowMin' === $issues[$k] ) {
            /* translators: %s: minimum value with unit. */
            $errors[$ek] = sprintf( __( 'The minimum is %s.', 'spacenerd-quote-calculator' ), trim( SNQC_Engine::format_number( (float) $f['min'], 4 ) . ' ' . $f['unit'] ) );
        }
        // Available dates. One day of slack: the visitor's "today" can differ from the site's.
        if ( 'date' === $f['type'] && '' !== SNQC_Engine::date_issue(
            $f,
            $val,
            wp_date( 'Y-m-d' ),
            1
        ) ) {
            $errors[$ek] = __( 'This date is not available.', 'spacenerd-quote-calculator' );
        }
        if ( 'time' === $f['type'] && '' !== (string) $val ) {
            $day = ( $f['dateField'] && isset( $by_key[$f['dateField']], $input[$f['dateField']] ) && is_string( $input[$f['dateField']] ) ? $input[$f['dateField']] : '' );
            $dur = ( $f['durationField'] && isset( $vars[$f['durationField']] ) ? (float) $vars[$f['durationField']] : 0 );
            if ( '' !== SNQC_Engine::time_issue(
                $f,
                $val,
                $day,
                $dur
            ) ) {
                $errors[$ek] = __( 'This time is outside our opening hours.', 'spacenerd-quote-calculator' );
            }
        }
        if ( 'quantity' === $f['type'] ) {
            $n = 0;
            foreach ( SNQC_Engine::qty_of( $f, $val ) as $q ) {
                $n += $q['qty'];
                if ( $q['qty'] < (int) $q['option']['min'] ) {
                    /* translators: 1: option label, 2: minimum count. */
                    $errors[$ek] = sprintf( __( '%1$s: at least %2$d.', 'spacenerd-quote-calculator' ), $q['option']['label'], (int) $q['option']['min'] );
                }
            }
            if ( '' !== $f['minTotal'] && $n > 0 && $n < (int) $f['minTotal'] ) {
                /* translators: %d: minimum number. */
                $errors[$ek] = sprintf( __( 'At least %d in total.', 'spacenerd-quote-calculator' ), (int) $f['minTotal'] );
            }
            if ( '' !== $f['maxTotal'] && $n > (int) $f['maxTotal'] ) {
                /* translators: %d: maximum number. */
                $errors[$ek] = sprintf( __( 'At most %d in total.', 'spacenerd-quote-calculator' ), (int) $f['maxTotal'] );
            }
        }
    }
    return $errors;
}

/**
 * Human-readable value of a summary line / info field.
 *
 * @param array $line   Line (from engine) or field+value.
 * @param array $config Config.
 * @return string
 */
function snqc_line_detail(  array $line, array $config, $fields = null  ) {
    // Lines of a group item belong to the item's own fields.
    if ( is_array( $fields ) ) {
        $config = array_merge( $config, array(
            'fields' => $fields,
        ) );
    }
    $val = static function ( $v, $unit, $decimals = 4 ) use($config) {
        if ( '¤' === $unit ) {
            return SNQC_Engine::format_money( $v, $config['settings'] );
        }
        return trim( SNQC_Engine::format_number( $v, $decimals ) . ' ' . $unit );
    };
    switch ( $line['type'] ) {
        case 'number':
        case 'slider':
            $rate = ( isset( $line['rate'] ) && null !== $line['rate'] ? ' × ' . SNQC_Engine::format_money( $line['rate'], $config['settings'] ) : '' );
            return $val( $line['value'], $line['unit'] ) . $rate;
        case 'toggle':
            return ( null !== $line['factor'] ? snqc_pct( $line['factor'] ) : __( 'Yes', 'spacenerd-quote-calculator' ) );
        case 'formula':
            $f = snqc_field_by_key( $config, $line['key'] );
            if ( 'currency' === $f['format'] ) {
                return SNQC_Engine::format_money( $line['value'], $config['settings'] );
            }
            return $val( $line['value'], $line['unit'], $f['decimals'] );
        case 'quantity':
            $parts = array();
            foreach ( (array) $line['qty'] as $q ) {
                $parts[] = $q['qty'] . ' × ' . $q['label'] . (( 'tbd' === $q['kind'] ? ' (' . $config['display']['tbdLabel'] . ')' : '' ));
            }
            return implode( ', ', $parts );
        case 'date':
            $text = snqc_date_labels( $line['options'], snqc_field_by_key( $config, $line['key'] ) );
            return $text . (( null !== $line['factor'] ? (( $text ? ' · ' : '' )) . snqc_pct( $line['factor'] ) : '' ));
    }
    $text = ( is_array( $line['options'] ) ? implode( ', ', $line['options'] ) : '' );
    if ( isset( $line['factor'] ) && null !== $line['factor'] ) {
        $text .= (( $text ? ' · ' : '' )) . snqc_pct( $line['factor'] );
    }
    return $text;
}

/**
 * Names of the date rules that applied ("High season, weekend, short notice").
 *
 * @param mixed $labels Labels from the engine.
 * @param array $f      Field.
 * @return string
 */
function snqc_date_labels(  $labels, array $f  ) {
    $out = array();
    foreach ( ( is_array( $labels ) ? $labels : array() ) as $l ) {
        if ( 'weekend' === $l ) {
            $out[] = __( 'weekend', 'spacenerd-quote-calculator' );
        } elseif ( 'rush' === $l ) {
            $out[] = __( 'short notice', 'spacenerd-quote-calculator' );
        } elseif ( '' !== $l ) {
            $out[] = $l;
        }
    }
    return implode( ', ', $out );
}

/**
 * Multiplier as a percentage: 1.25 → "+25%".
 *
 * @param float $fx Factor.
 * @return string
 */
function snqc_pct(  $fx  ) {
    $d = ((float) $fx - 1) * 100;
    return (( $d >= 0 ? '+' : '−' )) . SNQC_Engine::format_number( abs( $d ), 1 ) . '%';
}

/**
 * Field by key.
 *
 * @param array  $config Config.
 * @param string $key    Key.
 * @return array
 */
function snqc_field_by_key(  array $config, $key  ) {
    foreach ( $config['fields'] as $f ) {
        if ( $f['key'] === $key ) {
            return $f;
        }
    }
    return snqc_field_defaults();
}

/**
 * Format Y-m-d using site date format.
 *
 * @param string $d Date.
 * @return string
 */
function snqc_date(  $d  ) {
    $ts = ( $d ? strtotime( $d . ' 00:00:00 UTC' ) : false );
    return ( $ts ? wp_date( get_option( 'date_format' ), $ts, new DateTimeZone('UTC') ) : '' );
}

/**
 * Build a frozen, formatted summary for storage, email and export.
 *
 * @param array $config Config.
 * @param array $input  Clean input.
 * @param array $result Engine result.
 * @return array
 */
function snqc_build_summary(  array $config, array $input, array $result  ) {
    $money = static function ( $n ) use($config) {
        return SNQC_Engine::format_money( $n, $config['settings'] );
    };
    $items = array();
    $info = array();
    $from = $config['display']['fromLabel'];
    $tbd_l = $config['display']['tbdLabel'];
    $amount = static function ( $line, $cost ) use($money, $from, $tbd_l) {
        if ( !empty( $line['tbd'] ) && abs( (float) $cost ) < 0.004 ) {
            return $tbd_l;
        }
        return (( !empty( $line['approx'] ) || !empty( $line['tbd'] ) ? $from . ' ' : '' )) . $money( $cost );
    };
    foreach ( $result['lines'] as $line ) {
        $lf = snqc_field_by_key( $config, $line['key'] );
        // Helper results (not charges) go to the info list, not among the costs.
        if ( 'formula' === $line['type'] && null === $line['cost'] && 'currency' === $lf['format'] ) {
            $info[] = array(
                'label' => $line['label'],
                'value' => snqc_line_detail( $line, $config ),
            );
            continue;
        }
        if ( null !== $line['factor'] ) {
            $sur = (float) $line['surcharge'];
            $items[] = array(
                'label'  => $line['label'],
                'detail' => snqc_line_detail( $line, $config ),
                'cost'   => ( abs( $sur ) > 0.004 ? (( $sur > 0 ? '+' : '−' )) . $money( abs( $sur ) ) : snqc_pct( $line['factor'] ) ),
            );
            continue;
        }
        // A chosen option that costs nothing ("Our office", "Standard") is an answer, not a "€0.00" charge.
        if ( null !== $line['cost'] && empty( $line['tbd'] ) && abs( (float) $line['cost'] ) < 0.004 && in_array( $line['type'], array(
            'radio',
            'select',
            'checkbox',
            'imagechoice'
        ), true ) ) {
            $line['cost'] = null;
        }
        $plain = 'formula' === $line['type'] && 'currency' === $lf['format'] || 'constant' === $line['type'] || 'toggle' === $line['type'];
        $items[] = array(
            'label'  => $line['label'],
            'detail' => ( null !== $line['cost'] && $plain ? '' : snqc_line_detail( $line, $config ) ),
            'cost'   => ( null === $line['cost'] ? ( !empty( $line['tbd'] ) ? $tbd_l : '' ) : $amount( $line, $line['cost'] ) ),
        );
    }
    if ( (float) $result['smallOrderFee'] > 0 ) {
        /* translators: %s: amount. */
        $below = __( 'for orders under %s', 'spacenerd-quote-calculator' );
        $items[] = array(
            'label'  => $config['calc']['smallOrderLabel'],
            'detail' => sprintf( $below, $money( (float) $config['calc']['smallOrderBelow'] ) ),
            'cost'   => $money( $result['smallOrderFee'] ),
        );
    }
    foreach ( $config['fields'] as $f ) {
        if ( in_array( $f['type'], array(
            'text',
            'textarea',
            'address',
            'date',
            'time'
        ), true ) && !empty( $result['visible'][$f['key']] ) && '' !== $input[$f['key']] ) {
            $info[] = array(
                'label' => $f['label'],
                'value' => ( 'date' === $f['type'] ? snqc_date( $input[$f['key']] ) : $input[$f['key']] ),
            );
        }
    }
    $c = $config['calc'];
    $totals = array();
    if ( $result['minimumApplied'] ) {
        $min_label = $money( (float) $c['minimum'] );
        if ( 'add' === $c['taxMode'] && (float) $c['taxRate'] > 0 ) {
            /* translators: %s: tax name, e.g. VAT. */
            $min_label .= ' ' . sprintf( __( 'excl. %s', 'spacenerd-quote-calculator' ), $c['taxLabel'] );
        }
        $totals[] = array($config['display']['minimumNote'] . ' (' . $min_label . ')', '+' . $money( $result['minimumTopUp'] ));
    }
    if ( abs( (float) $result['rounding'] ) > 0.004 ) {
        $totals[] = array(__( 'Rounding', 'spacenerd-quote-calculator' ), (( $result['rounding'] > 0 ? '+' : '−' )) . $money( abs( $result['rounding'] ) ));
    }
    if ( (float) $c['taxRate'] > 0 ) {
        if ( 'add' === $c['taxMode'] ) {
            $totals[] = array($config['display']['subtotalLabel'], $money( $result['net'] ));
            $totals[] = array($c['taxLabel'] . ' ' . SNQC_Engine::format_number( $c['taxRate'], 2 ) . '%', $money( $result['tax'] ));
        } elseif ( 'included' === $c['taxMode'] ) {
            /* translators: 1: tax label, 2: rate. */
            $totals[] = array(sprintf( __( 'incl. %1$s %2$s%%', 'spacenerd-quote-calculator' ), $c['taxLabel'], SNQC_Engine::format_number( $c['taxRate'], 2 ) ), $money( $result['tax'] ));
        }
    }
    $total_str = (( !empty( $result['approx'] ) ? $from . ' ' : '' )) . $money( $result['total'] );
    $range = null;
    if ( $result['low'] !== $result['high'] ) {
        $step = ( (float) $c['roundTo'] > 0 ? (float) $c['roundTo'] : 1.0 );
        $whole = array_merge( $config['settings'], array(
            'decimals' => ( fmod( $step, 1.0 ) ? $config['settings']['decimals'] : 0 ),
        ) );
        $r = static function ( $x ) use($step) {
            return floor( $x / $step + 0.5 ) * $step;
        };
        /* translators: %s: percentage, e.g. 10. */
        $likely = __( 'Likely range ±%s%%', 'spacenerd-quote-calculator' );
        $range = array(sprintf( $likely, SNQC_Engine::format_number( (float) $c['rangePercent'], 1 ) ), SNQC_Engine::format_money( $r( $result['low'] ), $whole ) . ' – ' . SNQC_Engine::format_money( $r( $result['high'] ), $whole ));
    }
    return array(
        'items'          => $items,
        'info'           => $info,
        'totals'         => $totals,
        'totalLabel'     => $config['display']['totalLabel'],
        'total'          => $total_str,
        'range'          => $range,
        'minimumApplied' => $result['minimumApplied'],
        'approx'         => !empty( $result['approx'] ),
        'tbd'            => array_values( array_unique( (array) $result['tbd'] ) ),
        'tbdNote'        => ( $result['tbd'] ? $config['display']['tbdNote'] : '' ),
    );
}

/**
 * Client IP (for rate limiting only; stored hashed).
 *
 * @return string
 */
function snqc_ip() {
    $ip = ( isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '' );
    // Behind a proxy or CDN every visitor shares the proxy's address: read the header chosen in the settings.
    $header = snqc_integrations()['ipHeader'];
    $map = snqc_ip_headers();
    if ( $header && !empty( $_SERVER[$map[$header]] ) ) {
        $first = trim( explode( ',', sanitize_text_field( wp_unslash( $_SERVER[$map[$header]] ) ) )[0] );
        if ( filter_var( $first, FILTER_VALIDATE_IP ) ) {
            $ip = $first;
        }
    }
    /**
     * Filter the client IP used for rate limiting (e.g. behind a proxy or CDN).
     *
     * @param string $ip Client IP.
     */
    return (string) apply_filters( 'snqc_client_ip', $ip );
}

/**
 * Handle a request submission.
 *
 * @param WP_REST_Request $req Request.
 * @return WP_REST_Response|WP_Error
 */
function snqc_rest_submit(  WP_REST_Request $req  ) {
    // With files the form is sent as multipart: the answers come as one JSON field.
    $payload = $req->get_param( 'payload' );
    if ( is_string( $payload ) && strlen( $payload ) < 500000 ) {
        $data = json_decode( $payload, true );
        $keys = array(
            'id',
            'values',
            'contact',
            'consent',
            'hp',
            'page',
            'captcha',
            'rev'
        );
        foreach ( ( is_array( $data ) ? $data : array() ) as $k => $v ) {
            if ( in_array( $k, $keys, true ) ) {
                $req->set_param( $k, $v );
            }
        }
    }
    $id = absint( $req->get_param( 'id' ) );
    $post = ( $id ? get_post( $id ) : null );
    if ( !$post || 'snqc_calc' !== $post->post_type || 'publish' !== $post->post_status ) {
        return new WP_Error('snqc_not_found', __( 'Calculator not found.', 'spacenerd-quote-calculator' ), array(
            'status' => 404,
        ));
    }
    // With the busy days of connected calendars, checked again right now.
    $config = snqc_get_config( $id );
    if ( empty( $config['form']['enabled'] ) ) {
        return new WP_Error('snqc_disabled', __( 'Requests are disabled for this calculator.', 'spacenerd-quote-calculator' ), array(
            'status' => 400,
        ));
    }
    // Honeypot: pretend success for bots.
    $hp = $req->get_param( 'hp' );
    if ( null !== $hp && (!is_scalar( $hp ) || '' !== (string) $hp) ) {
        return rest_ensure_response( array(
            'ok' => true,
        ) );
    }
    // Rate limit: 10 requests per hour per IP.
    // Fixed one-hour window per IP: the window does not slide with each request.
    $rl_key = 'snqc_rl_' . md5( snqc_ip() . wp_salt() );
    $rl = get_transient( $rl_key );
    $rl = ( is_array( $rl ) && isset( $rl['n'], $rl['t'] ) && $rl['t'] > time() - HOUR_IN_SECONDS ? $rl : array(
        'n' => 0,
        't' => time(),
    ) );
    if ( $rl['n'] >= (int) apply_filters( 'snqc_rate_limit', 10 ) ) {
        return new WP_Error('snqc_rate', __( 'Too many requests. Please try again later.', 'spacenerd-quote-calculator' ), array(
            'status' => 429,
        ));
    }
    // Rejected attempts count too, with more room: a script can't keep the server busy with invalid requests.
    $at_key = 'snqc_ra_' . md5( snqc_ip() . wp_salt() );
    $at = (int) get_transient( $at_key );
    if ( $at >= 6 * (int) apply_filters( 'snqc_rate_limit', 10 ) ) {
        return new WP_Error('snqc_rate', __( 'Too many requests. Please try again later.', 'spacenerd-quote-calculator' ), array(
            'status' => 429,
        ));
    }
    set_transient( $at_key, $at + 1, HOUR_IN_SECONDS );
    // The page may come from a cache made before prices were changed: ask for a reload instead of
    // silently saving a total the visitor did not see.
    $rev = $req->get_param( 'rev' );
    if ( is_string( $rev ) && '' !== $rev && snqc_config_rev( $id ) !== $rev ) {
        return new WP_Error('snqc_outdated', __( 'This calculator was updated a moment ago. Please reload the page and try again.', 'spacenerd-quote-calculator' ), array(
            'status' => 409,
        ));
    }
    $input = snqc_clean_input( $config, $req->get_param( 'values' ) );
    $result = SNQC_Engine::compute( $config, $input );
    // Validate required visible fields, dates, times and counts.
    $errors = snqc_validate_scope(
        $config['fields'],
        $input,
        $result['visible'],
        $result['vars'],
        '',
        $result['issues'],
        $result['groups']
    );
    // Contact fields.
    $raw_contact = (array) $req->get_param( 'contact' );
    $contact = array();
    foreach ( $config['form']['fields'] as $k => $cf ) {
        if ( empty( $cf['show'] ) ) {
            continue;
        }
        $v = ( isset( $raw_contact[$k] ) && is_scalar( $raw_contact[$k] ) ? (string) $raw_contact[$k] : '' );
        $v = ( 'message' === $k ? sanitize_textarea_field( $v ) : sanitize_text_field( $v ) );
        if ( 'email' === $k && '' !== $v && !is_email( $v ) ) {
            $errors['contact_' . $k] = __( 'Please enter a valid email address.', 'spacenerd-quote-calculator' );
        }
        if ( !empty( $cf['required'] ) && '' === $v ) {
            $errors['contact_' . $k] = __( 'This field is required.', 'spacenerd-quote-calculator' );
        }
        $contact[$k] = mb_substr( $v, 0, ( 'message' === $k ? 5000 : 200 ) );
    }
    foreach ( $config['form']['extra'] as $x ) {
        $k = 'x_' . $x['id'];
        $v = ( isset( $raw_contact[$k] ) ? $raw_contact[$k] : '' );
        if ( 'checkbox' === $x['type'] ) {
            $v = ( !empty( $v ) && 'false' !== $v ? __( 'Yes', 'spacenerd-quote-calculator' ) : '' );
        } elseif ( 'select' === $x['type'] ) {
            $v = ( is_string( $v ) && in_array( $v, explode( "\n", $x['options'] ), true ) ? $v : '' );
        } else {
            $v = ( is_scalar( $v ) ? (string) $v : '' );
            $v = mb_substr( ( 'textarea' === $x['type'] ? sanitize_textarea_field( $v ) : sanitize_text_field( $v ) ), 0, ( 'textarea' === $x['type'] ? 5000 : 500 ) );
        }
        if ( $x['required'] && '' === $v ) {
            $errors['contact_' . $k] = __( 'This field is required.', 'spacenerd-quote-calculator' );
        }
        $contact[$k] = $v;
    }
    if ( !empty( $config['form']['consent'] ) && !$req->get_param( 'consent' ) ) {
        $errors['contact_consent'] = __( 'This field is required.', 'spacenerd-quote-calculator' );
    }
    if ( !empty( $result['belowMinimum'] ) ) {
        /* translators: %s: minimum order amount. */
        $minimum = __( 'The minimum order is %s.', 'spacenerd-quote-calculator' );
        return new WP_Error('snqc_minimum', sprintf( $minimum, SNQC_Engine::format_money( (float) $config['calc']['minimum'], $config['settings'] ) ), array(
            'status' => 422,
        ));
    }
    if ( !$errors && snqc_captcha_public() ) {
        // Every spam check costs a call to the provider: count attempts, not only successes.
        $rl['n']++;
        set_transient( $rl_key, $rl, max( 60, $rl['t'] + HOUR_IN_SECONDS - time() ) );
        if ( !snqc_verify_captcha( $req->get_param( 'captcha' ) ) ) {
            return new WP_Error('snqc_captcha', __( 'The spam check failed. Please try again.', 'spacenerd-quote-calculator' ), array(
                'status' => 403,
            ));
        }
    }
    if ( $errors ) {
        return new WP_Error('snqc_invalid', __( 'Please check the highlighted fields.', 'spacenerd-quote-calculator' ), array(
            'status' => 422,
            'fields' => $errors,
        ));
    }
    if ( !snqc_captcha_public() ) {
        $rl['n']++;
        set_transient( $rl_key, $rl, max( 60, $rl['t'] + HOUR_IN_SECONDS - time() ) );
    }
    $summary = snqc_build_summary( $config, $input, $result );
    $title = ( !empty( $contact['name'] ) ? $contact['name'] : (( !empty( $contact['email'] ) ? $contact['email'] : __( 'Request', 'spacenerd-quote-calculator' ) )) );
    $entry_id = wp_insert_post( array(
        'post_type'   => 'snqc_entry',
        'post_status' => 'publish',
        'post_title'  => $title . ' — ' . get_post_field( 'post_title', $id ),
    ), true );
    if ( is_wp_error( $entry_id ) ) {
        return new WP_Error('snqc_save', __( 'Could not save the request.', 'spacenerd-quote-calculator' ), array(
            'status' => 500,
        ));
    }
    update_post_meta( $entry_id, '_snqc_calc_id', $id );
    update_post_meta( $entry_id, '_snqc_contact', $contact );
    update_post_meta( $entry_id, '_snqc_email', ( isset( $contact['email'] ) ? strtolower( $contact['email'] ) : '' ) );
    update_post_meta( $entry_id, '_snqc_summary', $summary );
    update_post_meta( $entry_id, '_snqc_input', $input );
    update_post_meta( $entry_id, '_snqc_total', $result['total'] );
    update_post_meta( $entry_id, '_snqc_status', 'new' );
    $token = wp_generate_password( 32, false );
    update_post_meta( $entry_id, '_snqc_token', $token );
    delete_transient( 'snqc_new_count' );
    update_post_meta( $entry_id, '_snqc_lang', snqc_post_language( $id ) );
    $page = $req->get_param( 'page' );
    // Only pages of this site are kept (the address comes from the browser).
    update_post_meta( $entry_id, '_snqc_page', ( is_scalar( $page ) ? wp_validate_redirect( esc_url_raw( (string) $page ), '' ) : '' ) );
    // Online payment: the visitor continues to Stripe or to the WooCommerce pay page.
    $pay_url = '';
    $pay_error = '';
    $due = 0.0;
    // When an online payment follows, the customer's copy waits for it: sent now it would say "awaiting payment"
    // to someone who pays a minute later. snqc_payment_mark_paid() sends it.
    if ( $pay_url ) {
        update_post_meta( $entry_id, '_snqc_customer_copy', 1 );
    }
    snqc_send_emails(
        $entry_id,
        $id,
        $config,
        $contact,
        $summary,
        array(),
        '',
        ( $pay_url ? array('customer') : array() )
    );
    snqc_log_add( $entry_id, 'created', '' );
    do_action(
        'snqc_submitted',
        $entry_id,
        $id,
        $contact,
        $summary,
        $result
    );
    $response = array(
        'ok'       => true,
        'number'   => $entry_id,
        'pdf'      => '',
        'ics'      => '',
        'cal'      => array(),
        'pay'      => $pay_url,
        'payError' => $pay_error,
        'redirect' => ( $pay_url || $pay_error ? '' : $config['form']['redirectUrl'] ),
    );
    return rest_ensure_response( $response );
}
