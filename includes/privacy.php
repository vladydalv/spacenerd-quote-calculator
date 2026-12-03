<?php

/**
 * Privacy: personal data export / erasure (Tools → Export / Erase Personal Data),
 * automatic deletion of old requests and a suggested privacy policy text.
 *
 * @package Spacenerd_Quote_Calculator
 */
defined( 'ABSPATH' ) || exit;
/**
 * Requests that belong to an email address.
 *
 * @param string $email Email.
 * @param int    $page  Page (1-based).
 * @param int    $per   Per page.
 * @return int[]
 */
function snqc_entries_by_email(  $email, $page, $per = 50  ) {
    $email = sanitize_email( $email );
    if ( !$email ) {
        return array();
    }
    return get_posts( array(
        'post_type'      => 'snqc_entry',
        'post_status'    => 'any',
        'fields'         => 'ids',
        'posts_per_page' => $per,
        'paged'          => $page,
        'orderby'        => 'ID',
        'order'          => 'ASC',
        'lang'           => '',
        'meta_query'     => array(
            // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
            array(
                'key'   => '_snqc_email',
                'value' => strtolower( $email ),
            ),
        ),
    ) );
}

/**
 * Exporter.
 *
 * @param string $email Email.
 * @param int    $page  Page.
 * @return array
 */
function snqc_privacy_export(  $email, $page = 1  ) {
    $per = 50;
    $ids = snqc_entries_by_email( $email, $page, $per );
    $data = array();
    foreach ( $ids as $id ) {
        $contact = (array) get_post_meta( $id, '_snqc_contact', true );
        $summary = (array) get_post_meta( $id, '_snqc_summary', true );
        $calc = (int) get_post_meta( $id, '_snqc_calc_id', true );
        $items = array(
            array(
                'name'  => __( 'Request number', 'spacenerd-quote-calculator' ),
                'value' => $id,
            ),
            array(
                'name'  => __( 'Date', 'spacenerd-quote-calculator' ),
                'value' => get_the_date( 'Y-m-d H:i', $id ),
            ),
            array(
                'name'  => __( 'Calculator', 'spacenerd-quote-calculator' ),
                'value' => ( $calc ? get_the_title( $calc ) : '' ),
            ),
            array(
                'name'  => __( 'Page', 'spacenerd-quote-calculator' ),
                'value' => (string) get_post_meta( $id, '_snqc_page', true ),
            )
        );
        $labels = snqc_contact_labels( snqc_get_config( $calc ) );
        foreach ( $contact as $k => $v ) {
            if ( '' !== $v ) {
                $items[] = array(
                    'name'  => ( isset( $labels[$k] ) && '' !== $labels[$k] ? $labels[$k] : $k ),
                    'value' => $v,
                );
            }
        }
        $lines = array();
        foreach ( ( isset( $summary['items'] ) ? $summary['items'] : array() ) as $it ) {
            $lines[] = $it['label'] . (( '' !== $it['detail'] ? ': ' . $it['detail'] : '' )) . (( '' !== $it['cost'] ? ' (' . $it['cost'] . ')' : '' ));
        }
        foreach ( ( isset( $summary['info'] ) ? $summary['info'] : array() ) as $i ) {
            $lines[] = $i['label'] . ': ' . $i['value'];
        }
        $items[] = array(
            'name'  => __( 'Answers', 'spacenerd-quote-calculator' ),
            'value' => implode( "\n", $lines ),
        );
        $items[] = array(
            'name'  => __( 'Total', 'spacenerd-quote-calculator' ),
            'value' => ( isset( $summary['total'] ) ? $summary['total'] : '' ),
        );
        $data[] = array(
            'group_id'    => 'snqc-requests',
            'group_label' => __( 'Calculator requests', 'spacenerd-quote-calculator' ),
            'item_id'     => 'snqc-request-' . $id,
            'data'        => $items,
        );
    }
    return array(
        'data' => $data,
        'done' => count( $ids ) < $per,
    );
}

/**
 * Eraser: requests are deleted completely, with their files.
 *
 * @param string $email Email.
 * @param int    $page  Page (unused: deleting shifts the pages).
 * @return array
 */
function snqc_privacy_erase(  $email, $page = 1  ) {
    $per = 50;
    $ids = snqc_entries_by_email( $email, 1, $per );
    $removed = false;
    foreach ( $ids as $id ) {
        if ( wp_delete_post( $id, true ) ) {
            $removed = true;
        }
    }
    return array(
        'items_removed'  => $removed,
        'items_retained' => false,
        'messages'       => array(),
        'done'           => count( $ids ) < $per,
    );
}

add_filter( 'wp_privacy_personal_data_exporters', static function ( $list ) {
    $list['snqc'] = array(
        'exporter_friendly_name' => __( 'Quote Calculator requests', 'spacenerd-quote-calculator' ),
        'callback'               => 'snqc_privacy_export',
    );
    return $list;
} );
add_filter( 'wp_privacy_personal_data_erasers', static function ( $list ) {
    $list['snqc'] = array(
        'eraser_friendly_name' => __( 'Quote Calculator requests', 'spacenerd-quote-calculator' ),
        'callback'             => 'snqc_privacy_erase',
    );
    return $list;
} );
/**
 * Suggested text for the site's privacy policy (Settings → Privacy → Policy guide).
 */
function snqc_privacy_policy_text() {
    if ( !function_exists( 'wp_add_privacy_policy_content' ) ) {
        return;
    }
    $months = (int) snqc_integrations()['retention'];
    $text = '<p>' . __( 'When you send a request through a price calculator on this site, we store the answers you chose, the estimate, the contact details you entered, any files you uploaded and the page you sent it from. We use them only to reply to your request.', 'spacenerd-quote-calculator' ) . '</p>';
    /* translators: %d: number of months. */
    $kept = _n(
        'Requests are deleted automatically %d month after they were sent.',
        'Requests are deleted automatically %d months after they were sent.',
        $months,
        'spacenerd-quote-calculator'
    );
    $text .= '<p>' . (( $months ? sprintf( $kept, $months ) : __( 'Requests are kept until we delete them or you ask us to.', 'spacenerd-quote-calculator' ) )) . '</p>';
    $text .= '<p>' . __( 'If enabled on the calculator, your answers (not your contact details) are kept in your own browser for up to 30 days so you can continue later. You can clear them with “Start over”.', 'spacenerd-quote-calculator' ) . '</p>';
    $text .= '<p>' . __( 'The calculators count anonymous visits per day without cookies. For spam protection, your IP address is kept for up to one hour in a non-reversible (hashed) form.', 'spacenerd-quote-calculator' ) . '</p>';
    $text .= '<p>' . __( 'If you pay online, the payment is made on the page of the payment service (Stripe, or the payment methods of our shop). Your card details never reach this site. We store only the payment status, the amount and the payment reference next to your request. The payment service receives the amount, the request number and your email address.', 'spacenerd-quote-calculator' ) . '</p>';
    $text .= '<p>' . __( 'If your request has a date, it can appear in our private work calendar (for example Google Calendar or Apple Calendar) together with your name, contact details and the estimate. The calendar address is secret and known only to us. Dates that are already taken are read from our calendar without any of your data being sent.', 'spacenerd-quote-calculator' ) . '</p>';
    $text .= '<p>' . __( 'If a spam check is switched on (Cloudflare Turnstile or hCaptcha), that service receives your IP address and browser details to tell people from bots.', 'spacenerd-quote-calculator' ) . '</p>';
    wp_add_privacy_policy_content( 'Spacenerd Quote Calculator', wp_kses_post( wpautop( $text, false ) ) );
}

add_action( 'admin_init', 'snqc_privacy_policy_text' );
/* ---------- retention ---------- */
/**
 * Daily: delete requests older than the retention period (in batches).
 */
function snqc_retention_run() {
    $months = (int) snqc_integrations()['retention'];
    if ( $months < 1 ) {
        return;
    }
    // Up to 1,000 a day, in batches, and never longer than about 20 seconds.
    $start = time();
    for ($batch = 0; $batch < 5 && time() - $start < 20; $batch++) {
        $ids = get_posts( array(
            'post_type'      => 'snqc_entry',
            'post_status'    => 'any',
            'fields'         => 'ids',
            'posts_per_page' => 200,
            'no_found_rows'  => true,
            'lang'           => '',
            'date_query'     => array(array(
                'before' => gmdate( 'Y-m-d H:i:s', strtotime( '-' . $months . ' months' ) ),
                'column' => 'post_date_gmt',
            )),
        ) );
        foreach ( $ids as $id ) {
            wp_delete_post( $id, true );
        }
        if ( count( $ids ) < 200 ) {
            break;
        }
    }
}

add_action( 'snqc_retention', 'snqc_retention_run' );
/**
 * Keep the daily event scheduled.
 */
function snqc_retention_schedule() {
    if ( !wp_next_scheduled( 'snqc_retention' ) ) {
        wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', 'snqc_retention' );
    }
}

add_action( 'admin_init', 'snqc_retention_schedule' );