<?php

/**
 * Requests (entries) admin: list, view, status, CSV export.
 *
 * @package Spacenerd_Quote_Calculator
 */
defined( 'ABSPATH' ) || exit;
/**
 * Status labels.
 *
 * @return array
 */
function snqc_statuses() {
    return array(
        'new'      => __( 'New', 'spacenerd-quote-calculator' ),
        'progress' => __( 'In progress', 'spacenerd-quote-calculator' ),
        'offer'    => __( 'Quote sent', 'spacenerd-quote-calculator' ),
        'done'     => __( 'Done', 'spacenerd-quote-calculator' ),
        'rejected' => __( 'Rejected', 'spacenerd-quote-calculator' ),
    );
}

/**
 * Columns.
 *
 * @param array $cols Columns.
 * @return array
 */
function snqc_entry_columns(  $cols  ) {
    return array(
        'cb'           => $cols['cb'],
        'title'        => __( 'Request', 'spacenerd-quote-calculator' ),
        'snqc_contact' => __( 'Contact', 'spacenerd-quote-calculator' ),
        'snqc_calc'    => __( 'Calculator', 'spacenerd-quote-calculator' ),
        'snqc_total'   => __( 'Total', 'spacenerd-quote-calculator' ),
        'snqc_status'  => __( 'Status', 'spacenerd-quote-calculator' ),
        'date'         => __( 'Date', 'spacenerd-quote-calculator' ),
    );
}

add_filter( 'manage_snqc_entry_posts_columns', 'snqc_entry_columns' );
/**
 * A request without a name is titled with the email address: hide part of it in the list too.
 *
 * @param string $title   Title.
 * @param int    $post_id Post.
 * @return string
 */
function snqc_entry_list_title(  $title, $post_id = 0  ) {
    if ( !is_admin() || !$post_id || 'snqc_entry' !== get_post_type( $post_id ) || empty( snqc_integrations()['maskContacts'] ) ) {
        return $title;
    }
    $screen = ( function_exists( 'get_current_screen' ) ? get_current_screen() : null );
    if ( !$screen || 'edit-snqc_entry' !== $screen->id ) {
        return $title;
    }
    $email = (string) get_post_meta( $post_id, '_snqc_email', true );
    $title = ( '' !== $email ? str_ireplace( $email, snqc_mask( $email ), $title ) : $title );
    return esc_html( $title );
}

add_filter(
    'the_title',
    'snqc_entry_list_title',
    10,
    2
);
/**
 * Column output.
 *
 * @param string $col Column.
 * @param int    $id  Entry ID.
 */
function snqc_entry_column(  $col, $id  ) {
    switch ( $col ) {
        case 'snqc_contact':
            $c = (array) get_post_meta( $id, '_snqc_contact', true );
            if ( !empty( snqc_integrations()['maskContacts'] ) ) {
                // Partly hidden, and no mailto link: the address would be readable in it.
                echo esc_html( ( !empty( $c['email'] ) ? snqc_mask( $c['email'] ) : '' ) );
                echo ( !empty( $c['email'] ) && !empty( $c['phone'] ) ? '<br>' : '' );
                echo esc_html( ( !empty( $c['phone'] ) ? snqc_mask( $c['phone'] ) : '' ) );
                break;
            }
            if ( !empty( $c['email'] ) ) {
                printf( '<a href="mailto:%1$s">%1$s</a><br>', esc_attr( $c['email'] ) );
            }
            if ( !empty( $c['phone'] ) ) {
                echo esc_html( $c['phone'] );
            }
            break;
        case 'snqc_calc':
            $cid = (int) get_post_meta( $id, '_snqc_calc_id', true );
            echo esc_html( ( $cid ? get_the_title( $cid ) : '—' ) );
            break;
        case 'snqc_total':
            $s = (array) get_post_meta( $id, '_snqc_summary', true );
            echo '<strong>' . esc_html( ( isset( $s['total'] ) ? $s['total'] : '' ) ) . '</strong>';
            break;
        case 'snqc_status':
            $st = get_post_meta( $id, '_snqc_status', true );
            $all = snqc_statuses();
            printf( '<span class="snqc-status snqc-status--%s">%s</span>', esc_attr( $st ), esc_html( ( isset( $all[$st] ) ? $all[$st] : '' ) ) );
            $pay = array();
            if ( $pay ) {
                printf( '<br><span class="snqc-status snqc-status--%s" style="margin-top:4px">%s</span>', esc_attr( ( 'paid' === $pay[0] ? 'done' : 'progress' ) ), esc_html( $pay[1] ) );
            }
            break;
    }
}

add_action(
    'manage_snqc_entry_posts_custom_column',
    'snqc_entry_column',
    10,
    2
);
/**
 * Remove "edit" bulk action/quick edit; keep trash.
 *
 * @param array   $actions Actions.
 * @param WP_Post $post    Post.
 * @return array
 */
function snqc_entry_row_actions(  $actions, $post  ) {
    if ( 'snqc_entry' === $post->post_type ) {
        unset($actions['inline hide-if-no-js']);
        if ( isset( $actions['edit'] ) ) {
            $actions['edit'] = '<a href="' . esc_url( get_edit_post_link( $post->ID ) ) . '">' . esc_html__( 'View', 'spacenerd-quote-calculator' ) . '</a>';
        }
    }
    return $actions;
}

add_filter(
    'post_row_actions',
    'snqc_entry_row_actions',
    10,
    2
);
add_filter( 'bulk_actions-edit-snqc_entry', static function ( $actions ) {
    unset($actions['edit']);
    return $actions;
} );
/**
 * Filters above the list: calculator + status, and export button.
 *
 * @param string $post_type Post type.
 */
function snqc_entry_filters(  $post_type  ) {
    if ( 'snqc_entry' !== $post_type ) {
        return;
    }
    // phpcs:disable WordPress.Security.NonceVerification.Recommended
    $cur = ( isset( $_GET['snqc_calc'] ) ? absint( $_GET['snqc_calc'] ) : 0 );
    $cur_st = ( isset( $_GET['snqc_status'] ) ? sanitize_key( wp_unslash( $_GET['snqc_status'] ) ) : '' );
    // phpcs:enable
    $calcs = get_posts( array(
        'lang'           => '',
        'post_type'      => 'snqc_calc',
        'posts_per_page' => 200,
        'post_status'    => 'any',
    ) );
    echo '<select name="snqc_calc"><option value="0">' . esc_html__( 'All calculators', 'spacenerd-quote-calculator' ) . '</option>';
    foreach ( $calcs as $c ) {
        printf(
            '<option value="%d" %s>%s</option>',
            (int) $c->ID,
            selected( $cur, $c->ID, false ),
            esc_html( $c->post_title )
        );
    }
    echo '</select>';
    echo '<select name="snqc_status"><option value="">' . esc_html__( 'All statuses', 'spacenerd-quote-calculator' ) . '</option>';
    foreach ( snqc_statuses() as $k => $l ) {
        printf(
            '<option value="%s" %s>%s</option>',
            esc_attr( $k ),
            selected( $cur_st, $k, false ),
            esc_html( $l )
        );
    }
    echo '</select>';
}

add_action( 'restrict_manage_posts', 'snqc_entry_filters' );
/**
 * Apply filters to the list query.
 *
 * @param WP_Query $q Query.
 */
function snqc_entry_query(  $q  ) {
    if ( !is_admin() || !$q->is_main_query() || 'snqc_entry' !== $q->get( 'post_type' ) ) {
        return;
    }
    $meta = array();
    // phpcs:disable WordPress.Security.NonceVerification.Recommended
    if ( !empty( $_GET['snqc_calc'] ) ) {
        $meta[] = array(
            'key'   => '_snqc_calc_id',
            'value' => absint( $_GET['snqc_calc'] ),
        );
    }
    if ( !empty( $_GET['snqc_status'] ) ) {
        $meta[] = array(
            'key'   => '_snqc_status',
            'value' => sanitize_key( wp_unslash( $_GET['snqc_status'] ) ),
        );
    }
    // phpcs:enable
    if ( $meta ) {
        $q->set( 'meta_query', $meta );
    }
    // Search: by name, email, phone or any other contact detail, and by request number.
    $s = trim( (string) $q->get( 's' ) );
    if ( '' !== $s ) {
        global $wpdb;
        $like = '%' . $wpdb->esc_like( $s ) . '%';
        // phpcs:ignore WordPress.DB.DirectDatabaseQuery
        $ids = $wpdb->get_col( $wpdb->prepare(
            "SELECT DISTINCT p.ID FROM {$wpdb->posts} p LEFT JOIN {$wpdb->postmeta} m ON m.post_id = p.ID AND m.meta_key = '_snqc_contact' WHERE p.post_type = 'snqc_entry' AND ( p.post_title LIKE %s OR m.meta_value LIKE %s OR p.ID = %d ) ORDER BY p.ID DESC LIMIT 2000",
            $like,
            $like,
            absint( ltrim( $s, '#' ) )
        ) );
        $q->set( 'post__in', ( $ids ? array_map( 'intval', $ids ) : array(0) ) );
        $q->set( 's', '' );
    }
}

add_action( 'pre_get_posts', 'snqc_entry_query' );
/**
 * Entry view metaboxes.
 */
function snqc_entry_meta_boxes() {
    remove_meta_box( 'submitdiv', 'snqc_entry', 'side' );
    add_meta_box(
        'snqc-entry',
        __( 'Request details', 'spacenerd-quote-calculator' ),
        'snqc_render_entry',
        'snqc_entry',
        'normal',
        'high'
    );
    add_meta_box(
        'snqc-entry-status',
        __( 'Status', 'spacenerd-quote-calculator' ),
        'snqc_render_entry_status',
        'snqc_entry',
        'side',
        'high'
    );
    if ( function_exists( 'snqc_render_entry_reply' ) ) {
        add_meta_box(
            'snqc-entry-reply',
            __( 'Reply to the customer', 'spacenerd-quote-calculator' ),
            'snqc_render_entry_reply',
            'snqc_entry',
            'normal',
            'default'
        );
    }
    add_meta_box(
        'snqc-entry-log',
        __( 'Notes and history', 'spacenerd-quote-calculator' ),
        'snqc_render_entry_log',
        'snqc_entry',
        'side',
        'default'
    );
}

add_action( 'add_meta_boxes_snqc_entry', 'snqc_entry_meta_boxes' );
/**
 * Entry details.
 *
 * @param WP_Post $post Entry.
 */
function snqc_render_entry(  $post  ) {
    $summary = (array) get_post_meta( $post->ID, '_snqc_summary', true );
    $contact = (array) get_post_meta( $post->ID, '_snqc_contact', true );
    $calc_id = (int) get_post_meta( $post->ID, '_snqc_calc_id', true );
    $page = get_post_meta( $post->ID, '_snqc_page', true );
    $cfg = snqc_get_config( $calc_id );
    $labels = snqc_contact_labels( $cfg );
    // Facts of the request as label / value rows: number and date, where it came from, the payment.
    $rows = array();
    $rows[] = array(__( 'Request', 'spacenerd-quote-calculator' ), '<strong>#' . (int) $post->ID . '</strong> <span class="snqc-facts__muted">' . esc_html( get_the_date( '', $post ) . ' ' . get_the_time( '', $post ) ) . '</span>');
    if ( $calc_id ) {
        $rows[] = array(__( 'Calculator', 'spacenerd-quote-calculator' ), '<a href="' . esc_url( get_edit_post_link( $calc_id ) ) . '">' . esc_html( get_the_title( $calc_id ) ) . '</a>');
    }
    if ( $page ) {
        $path = (string) wp_parse_url( $page, PHP_URL_PATH );
        $rows[] = array(__( 'Page', 'spacenerd-quote-calculator' ), '<a href="' . esc_url( $page ) . '" target="_blank" rel="noopener">' . esc_html( ( '' !== trim( $path, '/' ) ? $path : $page ) ) . '</a>');
    }
    $lang = get_post_meta( $post->ID, '_snqc_lang', true );
    if ( $lang ) {
        $rows[] = array(__( 'Language', 'spacenerd-quote-calculator' ), esc_html( strtoupper( $lang ) ));
    }
    $pay = array();
    if ( $pay ) {
        $data = snqc_payment_get( $post->ID );
        $cell = '<span class="snqc-status snqc-status--' . esc_attr( ( 'paid' === $pay[0] ? 'done' : 'progress' ) ) . '">' . esc_html( $pay[1] ) . '</span>';
        $order = (int) get_post_meta( $post->ID, '_snqc_woo_order', true );
        $wco = ( $order && function_exists( 'wc_get_order' ) ? wc_get_order( $order ) : null );
        if ( $wco ) {
            /* translators: %s: order number. */
            $cell .= ' <a href="' . esc_url( $wco->get_edit_order_url() ) . '">' . esc_html( sprintf( __( 'WooCommerce order #%s', 'spacenerd-quote-calculator' ), $wco->get_order_number() ) ) . '</a>';
        } elseif ( !empty( $data['ref'] ) ) {
            $cell .= ' <span class="snqc-facts__muted">' . esc_html( (( isset( $data['provider'] ) && 'paypal' === $data['provider'] ? 'PayPal' : 'Stripe' )) . ' · ' . $data['ref'] ) . '</span>';
        }
        $rows[] = array(__( 'Payment', 'spacenerd-quote-calculator' ), $cell);
    }
    echo '<dl class="snqc-facts">';
    foreach ( $rows as $row ) {
        // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built from escaped parts above.
        echo '<dt>' . esc_html( $row[0] ) . '</dt><dd>' . $row[1] . '</dd>';
    }
    echo '</dl>';
    if ( !empty( $summary['items'] ) || !empty( $summary['total'] ) ) {
        // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- every value is escaped inside.
        echo snqc_summary_html( $summary, $contact, $labels );
    }
}

/**
 * Status box.
 *
 * @param WP_Post $post Entry.
 */
function snqc_render_entry_status(  $post  ) {
    $st = get_post_meta( $post->ID, '_snqc_status', true );
    wp_nonce_field( 'snqc_entry_status', 'snqc_entry_nonce' );
    echo '<select name="snqc_status" class="widefat">';
    foreach ( snqc_statuses() as $k => $l ) {
        printf(
            '<option value="%s" %s>%s</option>',
            esc_attr( $k ),
            selected( $st, $k, false ),
            esc_html( $l )
        );
    }
    echo '</select><p><button type="submit" class="button button-primary">' . esc_html__( 'Save status', 'spacenerd-quote-calculator' ) . '</button> ';
    echo '<a class="submitdelete" style="color:#b32d2e;margin-left:8px" href="' . esc_url( get_delete_post_link( $post->ID ) ) . '">' . esc_html__( 'Move to Trash', 'spacenerd-quote-calculator' ) . '</a></p>';
}

/**
 * Save status, note and reply (one form, one nonce).
 *
 * @param int $post_id Entry ID.
 */
function snqc_save_entry_status(  $post_id  ) {
    if ( !isset( $_POST['snqc_entry_nonce'] ) || !wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['snqc_entry_nonce'] ) ), 'snqc_entry_status' ) ) {
        return;
    }
    if ( !current_user_can( 'edit_post', $post_id ) ) {
        return;
    }
    if ( isset( $_POST['snqc_status'] ) ) {
        snqc_set_status( $post_id, sanitize_key( wp_unslash( $_POST['snqc_status'] ) ) );
    }
    $note = ( isset( $_POST['snqc_note'] ) ? trim( sanitize_textarea_field( wp_unslash( $_POST['snqc_note'] ) ) ) : '' );
    if ( '' !== $note ) {
        snqc_log_add( $post_id, 'note', mb_substr( $note, 0, 5000 ) );
    }
}

/**
 * Change the status and log it.
 *
 * @param int    $post_id Entry.
 * @param string $st      Status key.
 */
function snqc_set_status(  $post_id, $st  ) {
    $old = get_post_meta( $post_id, '_snqc_status', true );
    if ( isset( snqc_statuses()[$st] ) && $st !== $old ) {
        update_post_meta( $post_id, '_snqc_status', $st );
        delete_transient( 'snqc_new_count' );
        snqc_log_add( $post_id, 'status', $st );
    }
}

/**
 * Add a line to the entry's history.
 *
 * @param int    $post_id Entry.
 * @param string $type    created|status|note|reply.
 * @param string $text    Text.
 */
function snqc_log_add(  $post_id, $type, $text  ) {
    $log = get_post_meta( $post_id, '_snqc_log', true );
    $log = ( is_array( $log ) ? $log : array() );
    $log[] = array(
        't'    => time(),
        'u'    => get_current_user_id(),
        'type' => $type,
        'text' => $text,
    );
    update_post_meta( $post_id, '_snqc_log', array_slice( $log, -200 ) );
}

/**
 * One-time admin notice for the current user.
 *
 * @param string $status success|error.
 * @param string $text   Text.
 */
function snqc_flash(  $status, $text  ) {
    set_transient( 'snqc_flash_' . get_current_user_id(), array($status, $text), 120 );
}

/**
 * Show the one-time notice.
 */
function snqc_flash_notice() {
    $key = 'snqc_flash_' . get_current_user_id();
    $n = get_transient( $key );
    if ( is_array( $n ) ) {
        delete_transient( $key );
        printf( '<div class="notice notice-%s is-dismissible"><p>%s</p></div>', esc_attr( ( 'error' === $n[0] ? 'error' : 'success' ) ), esc_html( $n[1] ) );
    }
}

add_action( 'admin_notices', 'snqc_flash_notice' );
/**
 * Notes and history box.
 *
 * @param WP_Post $post Entry.
 */
function snqc_render_entry_log(  $post  ) {
    $log = get_post_meta( $post->ID, '_snqc_log', true );
    $log = ( is_array( $log ) ? array_reverse( $log ) : array() );
    $statuses = snqc_statuses();
    echo '<p><label for="snqc-note" class="screen-reader-text">' . esc_html__( 'Internal note', 'spacenerd-quote-calculator' ) . '</label>';
    echo '<textarea id="snqc-note" name="snqc_note" class="widefat" rows="3" placeholder="' . esc_attr__( 'Internal note — the customer never sees it', 'spacenerd-quote-calculator' ) . '"></textarea></p>';
    echo '<p><button type="submit" class="button">' . esc_html__( 'Add note', 'spacenerd-quote-calculator' ) . '</button></p>';
    if ( !$log ) {
        echo '<p class="description">' . esc_html__( 'Notes, status changes and replies will appear here.', 'spacenerd-quote-calculator' ) . '</p>';
        return;
    }
    echo '<ol class="snqc-log">';
    foreach ( $log as $l ) {
        $user = ( !empty( $l['u'] ) ? get_userdata( $l['u'] ) : null );
        switch ( $l['type'] ) {
            case 'created':
                $what = __( 'Request received', 'spacenerd-quote-calculator' );
                break;
            case 'status':
                /* translators: %s: status name. */
                $what = sprintf( __( 'Status: %s', 'spacenerd-quote-calculator' ), ( isset( $statuses[$l['text']] ) ? $statuses[$l['text']] : $l['text'] ) );
                break;
            case 'reply':
                /* translators: %s: email subject. */
                $what = sprintf( __( 'Reply sent: %s', 'spacenerd-quote-calculator' ), $l['text'] );
                break;
            case 'paid':
                /* translators: %s: amount and payment reference. */
                $what = sprintf( __( 'Payment received: %s', 'spacenerd-quote-calculator' ), $l['text'] );
                break;
            default:
                $what = '';
        }
        echo '<li class="snqc-log__item snqc-log__item--' . esc_attr( $l['type'] ) . '">';
        echo '<span class="snqc-log__meta">' . esc_html( wp_date( get_option( 'date_format' ) . ' ' . get_option( 'time_format' ), (int) $l['t'] ) . (( $user ? ' · ' . $user->display_name : '' )) ) . '</span>';
        echo ( 'note' === $l['type'] ? '<span class="snqc-log__note">' . nl2br( esc_html( $l['text'] ) ) . '</span>' : '<span>' . esc_html( $what ) . '</span>' );
        echo '</li>';
    }
    echo '</ol>';
}

add_action( 'save_post_snqc_entry', 'snqc_save_entry_status' );
/**
 * Number of new requests (cached; cleared when a request arrives or changes status).
 *
 * @return int
 */
function snqc_new_count() {
    $n = get_transient( 'snqc_new_count' );
    if ( false === $n ) {
        $q = new WP_Query(array(
            'post_type'      => 'snqc_entry',
            'post_status'    => 'publish',
            'meta_key'       => '_snqc_status',
            'meta_value'     => 'new',
            'fields'         => 'ids',
            'posts_per_page' => 1,
        ));
        $n = (int) $q->found_posts;
        set_transient( 'snqc_new_count', $n, 10 * MINUTE_IN_SECONDS );
    }
    return (int) $n;
}

add_action( 'deleted_post', static function () {
    delete_transient( 'snqc_new_count' );
} );
add_action( 'trashed_post', static function () {
    delete_transient( 'snqc_new_count' );
} );
/**
 * Count of new requests in the menu.
 */
function snqc_menu_badge() {
    global $submenu, $menu;
    if ( !current_user_can( 'snqc_requests' ) ) {
        return;
    }
    $n = snqc_new_count();
    if ( !$n ) {
        return;
    }
    $badge = ' <span class="awaiting-mod count-' . $n . '"><span class="pending-count">' . $n . '</span></span>';
    $parent = 'edit.php?post_type=snqc_calc';
    if ( isset( $submenu[$parent] ) ) {
        foreach ( $submenu[$parent] as &$item ) {
            if ( 'edit.php?post_type=snqc_entry' === $item[2] ) {
                $item[0] .= $badge;
            }
        }
        unset($item);
    }
    foreach ( $menu as &$m ) {
        if ( $parent === $m[2] ) {
            $m[0] .= $badge;
        }
    }
    unset($m);
}

add_action( 'admin_menu', 'snqc_menu_badge', 99 );
/**
 * Small admin styles for status pills / entry view.
 */
function snqc_entry_styles() {
    $screen = get_current_screen();
    if ( !$screen || 'snqc_entry' !== $screen->post_type ) {
        return;
    }
    wp_add_inline_style( 'common', '.snqc-status{display:inline-block;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:600;background:#f0f0f1}' . '.snqc-status--new{background:#dbeafe;color:#1e40af}.snqc-status--progress{background:#fef3c7;color:#92400e}' . '.snqc-status--done{background:#d1fae5;color:#065f46}.snqc-status--rejected{background:#fee2e2;color:#991b1b}' . '.snqc-status--offer{background:#ede9fe;color:#5b21b6}' . '.snqc-files__title{margin:20px 0 8px}.snqc-files{margin:0}.snqc-files li{margin:0 0 6px}' . '.snqc-reply label strong{display:block;margin-bottom:4px}' . '.snqc-log{margin:12px 0 0;padding:0;list-style:none;max-height:420px;overflow:auto}' . '.snqc-log__item{position:relative;margin:0;padding:0 0 12px 16px;border-left:2px solid #dcdcde}' . '.snqc-log__item:before{content:"";position:absolute;left:-5px;top:4px;width:8px;height:8px;border-radius:50%;background:#8c8f94}' . '.snqc-log__item--note:before{background:#dba617}.snqc-log__item--reply:before{background:#7c3aed}.snqc-log__item--status:before{background:#2271b1}.snqc-log__item--paid:before{background:#00a32a}' . '.snqc-log__meta{display:block;color:#646970;font-size:12px}' . '.snqc-log__note{display:block;margin-top:4px;padding:6px 8px;background:#fcf9e8;border-radius:4px;white-space:normal}' . '.snqc-entry-meta{color:#50575e;margin:4px 0 16px}#post-body-content #titlediv{display:none}' );
}

add_action( 'admin_enqueue_scripts', 'snqc_entry_styles' );