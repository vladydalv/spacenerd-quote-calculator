<?php

/**
 * Email notifications: the team's notification, the customer's copy, replies and test emails.
 *
 * @package Spacenerd_Quote_Calculator
 */
defined( 'ABSPATH' ) || exit;
/**
 * Render summary as an HTML table (emails + admin view).
 *
 * @param array $summary Frozen summary.
 * @param array $contact Contact data.
 * @param array $labels  Contact labels.
 * @return string
 */
function snqc_summary_html(  array $summary, array $contact = array(), array $labels = array()  ) {
    $summary += array(
        'items'      => array(),
        'info'       => array(),
        'totals'     => array(),
        'totalLabel' => '',
        'total'      => '',
    );
    $td = 'padding:10px 12px;border-bottom:1px solid #e5e7eb;vertical-align:top;';
    $out = '<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;max-width:640px;border-collapse:collapse;font:14px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;color:#111827;">';
    foreach ( $summary['items'] as $it ) {
        $out .= '<tr><td style="' . $td . '"><strong>' . esc_html( $it['label'] ) . '</strong>' . (( '' !== $it['detail'] ? '<br><span style="color:#6b7280">' . esc_html( $it['detail'] ) . '</span>' : '' )) . '</td>';
        $out .= '<td style="' . $td . 'text-align:right;white-space:nowrap">' . esc_html( $it['cost'] ) . '</td></tr>';
    }
    foreach ( $summary['totals'] as $t ) {
        $out .= '<tr><td style="' . $td . 'color:#6b7280">' . esc_html( $t[0] ) . '</td><td style="' . $td . 'text-align:right;white-space:nowrap">' . esc_html( $t[1] ) . '</td></tr>';
    }
    $out .= '<tr><td style="padding:14px 12px;font-size:16px"><strong>' . esc_html( $summary['totalLabel'] ) . '</strong></td><td style="padding:14px 12px;text-align:right;font-size:18px;white-space:nowrap"><strong>' . esc_html( $summary['total'] ) . '</strong></td></tr>';
    if ( !empty( $summary['range'] ) ) {
        $out .= '<tr><td style="padding:0 12px 12px;color:#6b7280">' . esc_html( $summary['range'][0] ) . '</td><td style="padding:0 12px 12px;text-align:right;color:#6b7280;white-space:nowrap">' . esc_html( $summary['range'][1] ) . '</td></tr>';
    }
    if ( !empty( $summary['tbdNote'] ) ) {
        $out .= '<tr><td colspan="2" style="padding:0 12px 12px;color:#6b7280;font-size:13px">' . esc_html( $summary['tbdNote'] ) . '</td></tr>';
    }
    $out .= '</table>';
    $rows = array();
    foreach ( $summary['info'] as $i ) {
        $rows[] = array($i['label'], $i['value']);
    }
    foreach ( $contact as $k => $v ) {
        if ( '' !== $v ) {
            $rows[] = array(( isset( $labels[$k] ) && '' !== $labels[$k] ? $labels[$k] : ucfirst( $k ) ), $v);
        }
    }
    if ( $rows ) {
        $out .= '<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;max-width:640px;margin-top:20px;border-collapse:collapse;font:14px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;color:#111827;">';
        foreach ( $rows as $r ) {
            $out .= '<tr><td style="' . $td . 'width:35%;color:#6b7280">' . esc_html( $r[0] ) . '</td><td style="' . $td . '">' . nl2br( esc_html( $r[1] ) ) . '</td></tr>';
        }
        $out .= '</table>';
    }
    return $out;
}

/**
 * Mail headers: HTML + the sender address set in the calculator.
 *
 * @param array $config Config.
 * @return array
 */
function snqc_mail_headers(  array $config  ) {
    $e = $config['email'];
    $headers = array('Content-Type: text/html; charset=UTF-8');
    // Sender: use an address on the site's own domain (matching SPF/DKIM) to stay out of spam.
    if ( !empty( $e['fromEmail'] ) && is_email( $e['fromEmail'] ) ) {
        $from_name = ( '' !== $e['fromName'] ? $e['fromName'] : wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES ) );
        $headers[] = 'From: ' . (( '' !== $from_name ? '"' . $from_name . '" ' : '' )) . '<' . $e['fromEmail'] . '>';
    }
    return $headers;
}

/**
 * Send an email. A sender name without a sender address still applies (with the site's default address).
 *
 * @param string|array $to          Recipient(s).
 * @param string       $subject     Subject.
 * @param string       $body        HTML body.
 * @param array        $headers     Headers.
 * @param array        $attachments File paths.
 * @param array        $config      Calculator config.
 * @return bool
 */
function snqc_mail(
    $to,
    $subject,
    $body,
    array $headers,
    array $attachments,
    array $config
) {
    $name = $config['email']['fromName'];
    $filter = null;
    if ( '' !== $name && empty( $config['email']['fromEmail'] ) ) {
        $filter = static function () use($name) {
            return $name;
        };
        add_filter( 'wp_mail_from_name', $filter, 99 );
    }
    $sent = wp_mail(
        $to,
        $subject,
        $body,
        $headers,
        $attachments
    );
    if ( $filter ) {
        remove_filter( 'wp_mail_from_name', $filter, 99 );
    }
    return (bool) $sent;
}

/**
 * Email wrapper: grey background, white card, optional logo on top.
 *
 * @param string     $inner  HTML.
 * @param array|null $config Calculator config (for the logo).
 * @return string
 */
function snqc_mail_wrap(  $inner, $config = null  ) {
    $logo = '';
    if ( $config && !empty( $config['email']['showLogo'] ) && !empty( $config['pdf']['logoUrl'] ) ) {
        $logo = '<p style="margin:0 0 20px"><img src="' . esc_url( $config['pdf']['logoUrl'] ) . '" alt="' . esc_attr( $config['pdf']['company'] ) . '" style="max-height:56px;max-width:220px;height:auto"></p>';
    }
    return '<div style="background:#f3f4f6;padding:24px"><div style="background:#fff;border-radius:12px;padding:24px;max-width:640px;margin:0 auto">' . $logo . $inner . '</div></div>';
}

/**
 * Replace {placeholders}.
 *
 * @param string $s    Template.
 * @param array  $vars Values.
 * @return string
 */
function snqc_tpl(  $s, array $vars  ) {
    foreach ( $vars as $k => $v ) {
        $s = str_replace( '{' . $k . '}', $v, $s );
    }
    return $s;
}

/**
 * Placeholder values for a request.
 *
 * @param int   $entry_id Entry (0 for a test).
 * @param int   $calc_id  Calculator.
 * @param array $contact  Contact.
 * @param array $summary  Summary.
 * @return array
 */
function snqc_mail_vars(
    $entry_id,
    $calc_id,
    array $contact,
    array $summary
) {
    return array(
        'calculator' => get_post_field( 'post_title', $calc_id ),
        'site'       => wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES ),
        'total'      => ( isset( $summary['total'] ) ? $summary['total'] : '' ),
        'name'       => ( isset( $contact['name'] ) ? $contact['name'] : '' ),
        'number'     => (string) $entry_id,
        'date'       => wp_date( get_option( 'date_format' ) ),
    );
}

/**
 * Text block of an email: a paragraph with line breaks kept.
 *
 * @param string $text  Text.
 * @param string $style Extra CSS.
 * @return string
 */
function snqc_mail_text(  $text, $style = ''  ) {
    return ( '' === trim( $text ) ? '' : '<p style="font:15px/1.6 -apple-system,Segoe UI,Roboto,sans-serif;margin:0 0 16px;' . $style . '">' . nl2br( esc_html( $text ) ) . '</p>' );
}

/**
 * Send admin + customer emails for a new request.
 *
 * @param int   $entry_id Entry ID.
 * @param int   $calc_id  Calculator ID.
 * @param array $config   Config.
 * @param array $contact  Contact.
 * @param array $summary  Summary.
 * @param array $only     Limit to 'admin' and/or 'customer' (test emails); empty = what is enabled.
 * @param string $test_to Send to this address instead (test emails).
 * @param array  $skip    'admin' and/or 'customer': leave these out even when enabled.
 * @return bool Whether everything that was attempted went out.
 */
function snqc_send_emails(
    $entry_id,
    $calc_id,
    array $config,
    array $contact,
    array $summary,
    array $only = array(),
    $test_to = '',
    array $skip = array()
) {
    $e = $config['email'];
    $vars = snqc_mail_vars(
        $entry_id,
        $calc_id,
        $contact,
        $summary
    );
    $headers = snqc_mail_headers( $config );
    $pdf = '';
    $ok = true;
    if ( !in_array( 'admin', $skip, true ) && (( $only ? in_array( 'admin', $only, true ) : !empty( $e['adminEnabled'] ) )) ) {
        $to = ( $test_to ? $test_to : (( $e['to'] ? $e['to'] : get_option( 'admin_email' ) )) );
        $h = $headers;
        if ( !empty( $contact['email'] ) && is_email( $contact['email'] ) ) {
            $h[] = 'Reply-To: ' . (( !empty( $contact['name'] ) ? str_replace( array(
                "\r",
                "\n",
                '<',
                '>',
                ',',
                ';',
                '"'
            ), '', $contact['name'] ) . ' ' : '' )) . '<' . $contact['email'] . '>';
        }
        $pay = array();
        $body = snqc_mail_wrap( '<h2 style="margin:0 0 16px;font:600 20px -apple-system,Segoe UI,Roboto,sans-serif">' . esc_html( snqc_tpl( $e['subject'], $vars ) ) . '</h2>' . snqc_mail_text( snqc_tpl( $e['adminIntro'], $vars ) ) . (( $pay ? snqc_mail_text( $pay[1], 'font-weight:600;' ) : '' )) . snqc_summary_html( $summary, $contact, snqc_contact_labels( $config ) ) . (( $entry_id ? '<p style="margin-top:20px"><a href="' . esc_url( admin_url( 'post.php?action=edit&post=' . $entry_id ) ) . '">' . esc_html__( 'Open request in dashboard', 'spacenerd-quote-calculator' ) . ' #' . (int) $entry_id . '</a></p>' : '' )), $config );
        $attach = array();
        $ok = snqc_mail(
            $to,
            snqc_tpl( $e['subject'], $vars ),
            $body,
            $h,
            $attach,
            $config
        ) && $ok;
    }
    $customer = ( $test_to ? $test_to : (( isset( $contact['email'] ) ? $contact['email'] : '' )) );
    if ( !in_array( 'customer', $skip, true ) && (( $only ? in_array( 'customer', $only, true ) : !empty( $e['customerEnabled'] ) )) && is_email( $customer ) ) {
        // The customer copy carries only the estimate defined by the site owner: no visitor-typed
        // text (name, message, text fields), so the form can't be abused to mail arbitrary content.
        $vars['name'] = ( $test_to ? $vars['name'] : '' );
        $cpay = array();
        $body = snqc_mail_wrap( snqc_mail_text( snqc_tpl( $e['customerIntro'], $vars ) ) . (( $cpay ? snqc_mail_text( $cpay[1], 'font-weight:600;color:' . (( 'paid' === $cpay[0] ? '#15803d' : '#b45309' )) . ';' ) : '' )) . (( !empty( $e['customerSummary'] ) ? snqc_summary_html( array_merge( $summary, array(
            'info' => array(),
        ) ) ) : '' )) . snqc_mail_text( snqc_tpl( $e['customerOutro'], $vars ), 'margin-top:20px;' ) . (( $config['pdf']['footer'] ? '<p style="color:#6b7280;font-size:13px;margin-top:20px">' . nl2br( esc_html( $config['pdf']['footer'] ) ) . '</p>' : '' )), $config );
        // A calendar file with the chosen dates, to add them to Google, Apple or any other calendar.
        $ics = '';
        $ok = snqc_mail(
            $customer,
            snqc_tpl( $e['customerSubject'], $vars ),
            $body,
            $headers,
            array_values( array_filter( array($pdf, $ics) ) ),
            $config
        ) && $ok;
    }
    return $ok;
}

/**
 * REST: send a test email (admin or customer template) to the current user, using the
 * settings as they are in the builder right now and sample answers.
 *
 * @param WP_REST_Request $req Request.
 * @return WP_REST_Response|WP_Error
 */
function snqc_rest_test_email(  WP_REST_Request $req  ) {
    $id = absint( $req->get_param( 'id' ) );
    $config = snqc_sanitize_config( $req->get_param( 'config' ) );
    if ( $config['settings']['useGlobal'] ) {
        $config['settings'] = array_merge( snqc_global_settings(), array(
            'useGlobal' => true,
        ) );
    }
    $input = snqc_sample_input( $config );
    $result = SNQC_Engine::compute( $config, $input );
    $summary = snqc_build_summary( $config, $input, $result );
    $user = wp_get_current_user();
    $contact = array(
        'name'    => $user->display_name,
        'email'   => $user->user_email,
        'phone'   => '+1 555 123 4567',
        'message' => __( 'This is a test request from Quote Calculator.', 'spacenerd-quote-calculator' ),
    );
    $which = ( 'customer' === $req->get_param( 'which' ) ? 'customer' : 'admin' );
    if ( !snqc_send_emails(
        0,
        $id,
        $config,
        $contact,
        $summary,
        array($which),
        $user->user_email
    ) ) {
        return new WP_Error('snqc_mail', __( 'The email could not be sent. Check the mail settings of your site.', 'spacenerd-quote-calculator' ), array(
            'status' => 500,
        ));
    }
    return rest_ensure_response( array(
        'to' => $user->user_email,
    ) );
}

add_action( 'rest_api_init', static function () {
    register_rest_route( 'snqc/v1', '/test-email', array(
        'methods'             => 'POST',
        'callback'            => 'snqc_rest_test_email',
        'permission_callback' => static function ( WP_REST_Request $req ) {
            $id = absint( $req->get_param( 'id' ) );
            return $id && 'snqc_calc' === get_post_type( $id ) && current_user_can( 'edit_post', $id );
        },
    ) );
} );
/**
 * Sample answers for tests (webhook, emails): defaults, first options, dates next week.
 *
 * @param array $config Config.
 * @return array
 */
function snqc_sample_input(  array $config  ) {
    $input = array();
    foreach ( $config['fields'] as $f ) {
        if ( SNQC_Engine::is_choice( $f ) ) {
            $first = ( $f['defaultOption'] ? $f['defaultOption'] : (( $f['options'] ? $f['options'][0]['id'] : '' )) );
            $input[$f['key']] = ( SNQC_Engine::is_multi( $f ) ? array_values( array_filter( array($first) ) ) : $first );
        } elseif ( 'date' === $f['type'] ) {
            $input[$f['key']] = gmdate( 'Y-m-d', time() + 7 * DAY_IN_SECONDS );
        } elseif ( in_array( $f['type'], array('text', 'textarea'), true ) ) {
            $input[$f['key']] = __( 'Sample text', 'spacenerd-quote-calculator' );
        } elseif ( 'toggle' === $f['type'] ) {
            $input[$f['key']] = true;
        } else {
            $input[$f['key']] = $f['default'];
        }
    }
    return $input;
}
