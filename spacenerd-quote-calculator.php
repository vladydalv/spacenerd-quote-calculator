<?php

/**
 * Plugin Name:       Spacenerd Quote Calculator
 * Description:       Cost calculator builder: price formulas, step-by-step forms, a live estimate and requests by email.
 * Version:           1.0.8
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * Author:            Vlad Zelinskyi
 * Author URI:        https://www.spacenerd.space/
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       spacenerd-quote-calculator
 *
 *
 * @package Spacenerd_Quote_Calculator
 */
defined( 'ABSPATH' ) || exit;
// The free and Pro versions share this file: activating one deactivates the other.
if ( function_exists( 'snqc_fs' ) ) {
    snqc_fs()->set_basename( false, __FILE__ );
} else {
    if ( !function_exists( 'snqc_fs' ) ) {
        /**
         * Freemius SDK instance (licensing, updates of the Pro version, opt-in usage data).
         *
         * @return Freemius
         */
        function snqc_fs() {
            global $snqc_fs;
            if ( !isset( $snqc_fs ) ) {
                require_once dirname( __FILE__ ) . '/vendor/freemius/start.php';
                $snqc_fs = fs_dynamic_init( array(
                    'id'               => '45100',
                    'slug'             => 'spacenerd-quote-calculator',
                    'premium_slug'     => 'spacenerd-quote-calculator-premium',
                    'type'             => 'plugin',
                    'public_key'       => 'pk_cf1b4c1a28b6d733b0956cfe15d89',
                    'is_premium'       => false,
                    'premium_suffix'   => 'Pro',
                    'has_addons'       => false,
                    'has_paid_plans'   => true,
                    'is_org_compliant' => true,
                    'menu'             => array(
                        'slug'    => 'edit.php?post_type=snqc_calc',
                        'support' => false,
                    ),
                    'is_live'          => true,
                ) );
            }
            return $snqc_fs;
        }

        snqc_fs();
        // The opt-in and account screens show the Quote Calculator mark instead of a generic plug.
        snqc_fs()->add_filter( 'plugin_icon', static function () {
            return dirname( __FILE__ ) . '/assets/img/snqc.svg';
        } );
        // Pro is sold per year only: show the yearly price, not a monthly breakdown.
        snqc_fs()->add_filter( 'pricing/show_annual_in_monthly', '__return_false' );
        do_action( 'snqc_fs_loaded' );
    }
    define( 'SNQC_VERSION', '1.0.8' );
    define( 'SNQC_FILE', __FILE__ );
    define( 'SNQC_DIR', plugin_dir_path( __FILE__ ) );
    define( 'SNQC_URL', plugin_dir_url( __FILE__ ) );
    require_once SNQC_DIR . 'includes/engine.php';
    require_once SNQC_DIR . 'includes/presets.php';
    require_once SNQC_DIR . 'includes/config.php';
    require_once SNQC_DIR . 'includes/settings.php';
    require_once SNQC_DIR . 'includes/post-types.php';
    require_once SNQC_DIR . 'includes/builder.php';
    require_once SNQC_DIR . 'includes/render.php';
    require_once SNQC_DIR . 'includes/rest.php';
    require_once SNQC_DIR . 'includes/entries.php';
    require_once SNQC_DIR . 'includes/email.php';
    require_once SNQC_DIR . 'includes/integrations.php';
    require_once SNQC_DIR . 'includes/multilingual.php';
    require_once SNQC_DIR . 'includes/privacy.php';
    require_once SNQC_DIR . 'includes/admin-ui.php';
    require_once SNQC_DIR . 'includes/review.php';
    require_once SNQC_DIR . 'includes/upsell.php';
    register_activation_hook( __FILE__, static function () {
        snqc_register_post_types();
        if ( function_exists( 'snqc_stats_install' ) ) {
            snqc_stats_install();
        }
        snqc_sync_caps();
        flush_rewrite_rules();
    } );
    register_deactivation_hook( __FILE__, static function () {
        wp_clear_scheduled_hook( 'snqc_retention' );
    } );
    require_once SNQC_DIR . 'includes/uninstall.php';
    snqc_fs()->add_action( 'after_uninstall', 'snqc_uninstall' );
}