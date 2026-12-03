<?php

/**
 * Calculator config: defaults, sanitizing, loading.
 *
 * Config is stored as JSON in the `_snqc_config` post meta.
 *
 * @package Spacenerd_Quote_Calculator
 */
defined( 'ABSPATH' ) || exit;
const SNQC_META = '_snqc_config';
/**
 * Colour settings of the Appearance tab.
 *
 * @return string[]
 */
function snqc_design_colors() {
    return array(
        'accent',
        'accentText',
        'text',
        'muted',
        'background',
        'surface',
        'border',
        'danger',
        'btnBg',
        'btnText',
        'btnHover',
        'fieldBg',
        'fieldText',
        'fieldBorder',
        'selectedBg',
        'summaryBg',
        'summaryText',
        'totalColor'
    );
}

/**
 * Field types.
 *
 * @return string[]
 */
function snqc_field_types() {
    return array(
        'number',
        'slider',
        'select',
        'radio',
        'checkbox',
        'imagechoice',
        'quantity',
        'toggle',
        'daterange',
        'date',
        'time',
        'text',
        'textarea',
        'address',
        'file',
        'formula',
        'constant',
        'heading',
        'group'
    );
}

/**
 * Default config (everything except fields/steps content).
 *
 * @return array
 */
function snqc_default_config() {
    return array(
        'template' => '',
        'settings' => array_merge( array(
            'useGlobal' => true,
        ), snqc_format_defaults() ),
        'calc'     => array(
            'totalFormula'    => '',
            'minimum'         => 0,
            'minimumMode'     => 'topup',
            'roundTo'         => 0,
            'taxMode'         => 'none',
            'taxRate'         => 0,
            'taxLabel'        => __( 'VAT', 'spacenerd-quote-calculator' ),
            'rangePercent'    => 0,
            'estimateNote'    => __( 'This is an estimate. The final price may vary.', 'spacenerd-quote-calculator' ),
            'smallOrderBelow' => 0,
            'smallOrderFee'   => 0,
            'smallOrderLabel' => __( 'Small order fee', 'spacenerd-quote-calculator' ),
        ),
        'display'  => array(
            'layout'           => 'side',
            'summaryTitle'     => __( 'Your estimate', 'spacenerd-quote-calculator' ),
            'totalLabel'       => __( 'Total', 'spacenerd-quote-calculator' ),
            'subtotalLabel'    => __( 'Subtotal', 'spacenerd-quote-calculator' ),
            'minimumNote'      => __( 'Top-up to minimum order', 'spacenerd-quote-calculator' ),
            'fromLabel'        => __( 'from', 'spacenerd-quote-calculator' ),
            'tbdLabel'         => __( 'to be confirmed', 'spacenerd-quote-calculator' ),
            'tbdNote'          => __( 'Items marked “to be confirmed” are priced after we see the job.', 'spacenerd-quote-calculator' ),
            'showBreakdown'    => true,
            'showOptionPrices' => true,
            'nextText'         => __( 'Next', 'spacenerd-quote-calculator' ),
            'backText'         => __( 'Back', 'spacenerd-quote-calculator' ),
            'ctaText'          => __( 'Request a quote', 'spacenerd-quote-calculator' ),
            'saveProgress'     => true,
        ),
        'form'     => array(
            'enabled'        => true,
            'title'          => __( 'Your details', 'spacenerd-quote-calculator' ),
            'intro'          => '',
            'fields'         => array(
                'name'    => array(
                    'show'     => true,
                    'required' => true,
                    'label'    => __( 'Name', 'spacenerd-quote-calculator' ),
                ),
                'email'   => array(
                    'show'     => true,
                    'required' => true,
                    'label'    => __( 'Email', 'spacenerd-quote-calculator' ),
                ),
                'phone'   => array(
                    'show'     => true,
                    'required' => false,
                    'label'    => __( 'Phone', 'spacenerd-quote-calculator' ),
                ),
                'message' => array(
                    'show'     => true,
                    'required' => false,
                    'label'    => __( 'Message', 'spacenerd-quote-calculator' ),
                ),
            ),
            'extra'          => array(),
            'consent'        => false,
            'consentText'    => __( 'I agree to the processing of my personal data.', 'spacenerd-quote-calculator' ),
            'buttonText'     => __( 'Send request', 'spacenerd-quote-calculator' ),
            'successTitle'   => __( 'Thank you!', 'spacenerd-quote-calculator' ),
            'successMessage' => __( 'Your request has been sent. We will get back to you shortly.', 'spacenerd-quote-calculator' ),
            'redirectUrl'    => '',
        ),
        'payment'  => array(
            'mode'           => 'none',
            'provider'       => 'stripe',
            'depositPercent' => 30,
            'optional'       => false,
            'buttonText'     => __( 'Continue to payment', 'spacenerd-quote-calculator' ),
            'paidTitle'      => __( 'Payment received', 'spacenerd-quote-calculator' ),
            'paidMessage'    => __( 'Thank you! Your payment was successful and your request is confirmed.', 'spacenerd-quote-calculator' ),
        ),
        'email'    => array(
            'fromName'         => '',
            'fromEmail'        => '',
            'adminEnabled'     => true,
            'to'               => '',
            'subject'          => __( 'New estimate request: {calculator}', 'spacenerd-quote-calculator' ),
            'adminIntro'       => '',
            'customerEnabled'  => false,
            'customerSubject'  => __( 'Your estimate from {site}', 'spacenerd-quote-calculator' ),
            'customerIntro'    => __( 'Thank you for your request. Here is a summary of your estimate.', 'spacenerd-quote-calculator' ),
            'customerOutro'    => '',
            'customerSummary'  => true,
            'customerCalendar' => true,
            'showLogo'         => true,
            'replyText'        => __( "Hello {name},\n\nThank you for your request. Here is our quote.\n\n{site}", 'spacenerd-quote-calculator' ),
        ),
        'whatsapp' => array(
            'enabled'    => false,
            'number'     => '',
            'buttonText' => __( 'Send via WhatsApp', 'spacenerd-quote-calculator' ),
            'intro'      => __( 'Hello! I would like a quote for:', 'spacenerd-quote-calculator' ),
        ),
        'hooks'    => array(
            'webhookUrl'    => '',
            'webhookSecret' => '',
        ),
        'promo'    => array(
            'enabled' => false,
            'label'   => __( 'Promo code', 'spacenerd-quote-calculator' ),
            'codes'   => array(),
        ),
        'pdf'      => array(
            'enabled'      => true,
            'attach'       => true,
            'show'         => 'end',
            'buttonText'   => __( 'Download PDF', 'spacenerd-quote-calculator' ),
            'title'        => __( 'Estimate', 'spacenerd-quote-calculator' ),
            'company'      => '',
            'logoId'       => 0,
            'logoUrl'      => '',
            'footer'       => '',
            'estimateNote' => true,
        ),
        'design'   => array_merge( array_fill_keys( snqc_design_colors(), '' ), array(
            'radius'        => 14,
            'gap'           => 20,
            'columnGap'     => '',
            'fontSize'      => '',
            'fontFamily'    => '',
            'customCss'     => '',
            'headingWeight' => '',
            'btnStyle'      => 'filled',
            'btnCase'       => 'normal',
            'btnWidth'      => 'auto',
            'btnRadius'     => '',
            'btnHeight'     => '',
            'fieldRadius'   => '',
            'fieldHeight'   => '',
            'summaryEdge'   => 'zigzag',
            'summaryShadow' => 'soft',
        ) ),
        'steps'    => array(array(
            'id'          => 'step_1',
            'title'       => __( 'Options', 'spacenerd-quote-calculator' ),
            'description' => '',
            'conditions'  => array(
                'enabled' => false,
                'action'  => 'show',
                'match'   => 'all',
                'rules'   => array(),
            ),
        )),
        'fields'   => array(),
    );
}

/**
 * Defaults for a single field.
 *
 * @return array
 */
function snqc_field_defaults() {
    return array(
        'id'            => '',
        'key'           => '',
        'type'          => 'number',
        'label'         => '',
        'description'   => '',
        'help'          => '',
        'placeholder'   => '',
        'step'          => 'step_1',
        'required'      => false,
        'width'         => 'full',
        'min'           => 0,
        'max'           => 100,
        'stepSize'      => 1,
        'default'       => 0,
        'unit'          => '',
        'priceMode'     => 'none',
        'price'         => 0,
        'tiers'         => array(),
        'options'       => array(),
        'defaultOption' => '',
        'multiple'      => false,
        'columns'       => 2,
        'choiceStyle'   => 'list',
        'priceSuffix'   => '',
        'countMode'     => 'nights',
        'minAhead'      => '',
        'maxAhead'      => '',
        'closedDays'    => array(),
        'blockedDates'  => '',
        'icalUrl'       => '',
        'minLength'     => '',
        'maxLength'     => '',
        'fileTypes'     => array('image', 'pdf'),
        'maxFiles'      => 3,
        'maxSize'       => 5,
        'formula'       => '',
        'format'        => 'currency',
        'decimals'      => 2,
        'content'       => '',
        'addToTotal'    => true,
        'role'          => 'add',
        'showInSummary' => true,
        'conditions'    => array(
            'enabled' => false,
            'action'  => 'show',
            'match'   => 'all',
            'rules'   => array(),
        ),
        'minMode'       => 'clamp',
        'priceKind'     => 'fixed',
        'unitLabel'     => '',
        'minTotal'      => '',
        'maxTotal'      => '',
        'timeMode'      => 'start',
        'timeStep'      => 30,
        'hours'         => array(),
        'dateField'     => '',
        'durationField' => '',
        'periods'       => array(),
        'weekendFactor' => '',
        'weekendDays'   => array(0, 6),
        'rushDays'      => '',
        'rushFactor'    => '',
        'itemLabel'     => '',
        'single'        => false,
        'minItems'      => 1,
        'maxItems'      => 10,
        'initialItems'  => 1,
        'nameable'      => true,
        'summaryMode'   => 'each',
        'fields'        => array(),
    );
}

/**
 * Sanitize a number-or-blank value.
 *
 * @param mixed $v Value.
 * @return float|string
 */
function snqc_num_or_blank(  $v  ) {
    if ( '' === $v || null === $v ) {
        return '';
    }
    return ( is_numeric( $v ) ? (float) $v : '' );
}

/**
 * Sanitize an identifier (ids / keys).
 *
 * @param mixed $v Value.
 * @return string
 */
function snqc_ident(  $v  ) {
    $v = preg_replace( '/[^A-Za-z0-9_]/', '', (string) $v );
    return substr( (string) $v, 0, 64 );
}

/**
 * Sanitize a CSS color (hex/rgb/hsl/var) or blank.
 *
 * @param mixed $v Value.
 * @return string
 */
function snqc_color(  $v  ) {
    $v = trim( (string) $v );
    if ( preg_match( '/^(#[0-9a-fA-F]{3,8}|(rgb|rgba|hsl|hsla)\\([0-9.,%\\s\\/]+\\)|var\\(--[A-Za-z0-9_-]+\\))$/', $v ) ) {
        return $v;
    }
    return '';
}

/**
 * Recursively sanitize a group against its defaults (scalars only).
 *
 * @param array $defaults Defaults.
 * @param mixed $raw      Raw input.
 * @return array
 */
function snqc_sanitize_group(  array $defaults, $raw  ) {
    $raw = ( is_array( $raw ) ? $raw : array() );
    $out = array();
    foreach ( $defaults as $k => $def ) {
        $v = ( array_key_exists( $k, $raw ) ? $raw[$k] : $def );
        if ( is_bool( $def ) ) {
            $out[$k] = (bool) $v;
        } elseif ( is_int( $def ) ) {
            $out[$k] = (int) $v;
        } elseif ( is_float( $def ) ) {
            $out[$k] = (float) $v;
        } elseif ( is_array( $def ) ) {
            $out[$k] = snqc_sanitize_group( $def, $v );
        } else {
            $out[$k] = sanitize_textarea_field( (string) $v );
        }
    }
    return $out;
}

/**
 * Sanitize a full config.
 *
 * @param mixed $raw Raw config (array or JSON string).
 * @return array
 */
function snqc_sanitize_config(  $raw  ) {
    if ( is_string( $raw ) ) {
        $raw = json_decode( $raw, true );
    }
    $raw = ( is_array( $raw ) ? $raw : array() );
    $d = snqc_default_config();
    $c = array();
    foreach ( array(
        'settings',
        'calc',
        'display',
        'form',
        'payment',
        'email',
        'whatsapp',
        'hooks',
        'promo',
        'pdf',
        'design'
    ) as $group ) {
        $c[$group] = snqc_sanitize_group( $d[$group], ( isset( $raw[$group] ) ? $raw[$group] : array() ) );
    }
    $c['promo']['codes'] = snqc_sanitize_promo_codes( ( isset( $raw['promo']['codes'] ) ? $raw['promo']['codes'] : array() ) );
    // The template this calculator was built from (shown as a tick in the gallery).
    $c['template'] = ( isset( $raw['template'] ) ? sanitize_key( $raw['template'] ) : '' );
    // Numeric groups need float, not int/string.
    foreach ( array(
        'minimum',
        'roundTo',
        'taxRate',
        'rangePercent',
        'smallOrderBelow',
        'smallOrderFee'
    ) as $k ) {
        $c['calc'][$k] = ( isset( $raw['calc'][$k] ) && is_numeric( $raw['calc'][$k] ) ? max( 0, (float) $raw['calc'][$k] ) : 0 );
    }
    $c['calc']['totalFormula'] = snqc_sanitize_formula( ( isset( $raw['calc']['totalFormula'] ) ? $raw['calc']['totalFormula'] : '' ) );
    $c['calc']['minimumMode'] = ( 'block' === $c['calc']['minimumMode'] ? 'block' : 'topup' );
    $c['calc']['taxMode'] = ( in_array( $c['calc']['taxMode'], array('none', 'add', 'included'), true ) ? $c['calc']['taxMode'] : 'none' );
    $c['settings'] = array_merge( array(
        'useGlobal' => !isset( $raw['settings']['useGlobal'] ) || !empty( $raw['settings']['useGlobal'] ),
    ), snqc_sanitize_format( ( isset( $raw['settings'] ) ? $raw['settings'] : array() ), $d['settings'] ) );
    // Old default wording became a summary line label.
    if ( '' === trim( $c['display']['minimumNote'] ) || 'Minimum order amount applied' === $c['display']['minimumNote'] ) {
        $c['display']['minimumNote'] = $d['display']['minimumNote'];
    }
    $c['display']['layout'] = ( in_array( $c['display']['layout'], array(
        'side',
        'left',
        'bottom',
        'center',
        'split'
    ), true ) ? $c['display']['layout'] : 'side' );
    // Request form: custom fields, consent text with a link, redirect.
    $c['form']['extra'] = snqc_sanitize_extra_fields( ( isset( $raw['form']['extra'] ) ? $raw['form']['extra'] : array() ) );
    $c['form']['consentText'] = snqc_inline_html( ( isset( $raw['form']['consentText'] ) ? $raw['form']['consentText'] : $d['form']['consentText'] ) );
    $c['form']['redirectUrl'] = esc_url_raw( trim( ( isset( $raw['form']['redirectUrl'] ) && is_string( $raw['form']['redirectUrl'] ) ? $raw['form']['redirectUrl'] : '' ) ), array('http', 'https') );
    $c['payment']['mode'] = ( in_array( $c['payment']['mode'], array('none', 'full', 'deposit'), true ) ? $c['payment']['mode'] : 'none' );
    $c['payment']['provider'] = ( in_array( $c['payment']['provider'], array('woo', 'paypal'), true ) ? $c['payment']['provider'] : 'stripe' );
    $c['payment']['depositPercent'] = max( 1, min( 99, (int) $c['payment']['depositPercent'] ) );
    $c['payment']['optional'] = !empty( $c['payment']['optional'] );
    $c['email']['fromName'] = trim( str_replace( array(
        "\r",
        "\n",
        '<',
        '>',
        '"'
    ), '', $c['email']['fromName'] ) );
    $c['email']['fromEmail'] = sanitize_email( $c['email']['fromEmail'] );
    // Calculators saved before the reply said "quote" keep the old default text: move them to the current one.
    if ( "Hello {name},\n\nThank you for your request. Here is our offer.\n\n{site}" === str_replace( "\r", '', (string) $c['email']['replyText'] ) ) {
        $c['email']['replyText'] = snqc_default_config()['email']['replyText'];
    }
    $c['email']['to'] = implode( ',', array_filter( array_map( 'sanitize_email', explode( ',', $c['email']['to'] ) ) ) );
    $c['whatsapp']['number'] = preg_replace( '/\\D/', '', $c['whatsapp']['number'] );
    // Format check only; the address itself is checked when sending (wp_safe_remote_post).
    // From the raw input: text sanitizing would strip %XX and entities from URLs and secrets.
    $c['hooks']['webhookUrl'] = snqc_webhook_url( ( isset( $raw['hooks']['webhookUrl'] ) ? $raw['hooks']['webhookUrl'] : '' ) );
    $c['hooks']['webhookSecret'] = snqc_webhook_secret( ( isset( $raw['hooks']['webhookSecret'] ) ? $raw['hooks']['webhookSecret'] : '' ) );
    $c['pdf']['logoId'] = absint( $c['pdf']['logoId'] );
    $c['pdf']['show'] = ( in_array( $c['pdf']['show'], array('always', 'end', 'sent'), true ) ? $c['pdf']['show'] : 'end' );
    $c['pdf']['logoUrl'] = esc_url_raw( ( isset( $raw['pdf']['logoUrl'] ) ? $raw['pdf']['logoUrl'] : '' ) );
    $rd = ( isset( $raw['design'] ) && is_array( $raw['design'] ) ? $raw['design'] : array() );
    foreach ( snqc_design_colors() as $k ) {
        $c['design'][$k] = snqc_color( ( isset( $rd[$k] ) ? $rd[$k] : '' ) );
    }
    $c['design']['radius'] = max( 0, min( 40, (int) $c['design']['radius'] ) );
    $c['design']['gap'] = max( 8, min( 48, (int) $c['design']['gap'] ) );
    // Optional sizes: blank = follow the defaults.
    $ranges = array(
        'columnGap'     => array(16, 160),
        'fontSize'      => array(12, 24),
        'btnRadius'     => array(0, 40),
        'btnHeight'     => array(32, 72),
        'fieldRadius'   => array(0, 40),
        'fieldHeight'   => array(32, 72),
        'headingWeight' => array(300, 900),
    );
    foreach ( $ranges as $k => $r ) {
        $v = ( isset( $rd[$k] ) && is_numeric( $rd[$k] ) ? (int) $rd[$k] : '' );
        $c['design'][$k] = ( '' === $v ? '' : max( $r[0], min( $r[1], $v ) ) );
    }
    $ff = ( isset( $rd['fontFamily'] ) && is_string( $rd['fontFamily'] ) ? $rd['fontFamily'] : '' );
    $c['design']['fontFamily'] = ( preg_match( '/^var\\(--wp--preset--font-family--[a-z0-9-]+\\)$/', $ff ) ? $ff : '' );
    // Own CSS lives inside the calculator's shadow root; a closing style tag or markup has no place in it.
    $css = ( isset( $rd['customCss'] ) && is_string( $rd['customCss'] ) ? $rd['customCss'] : '' );
    $css = preg_replace( '#</?\\s*(style|script)[^>]*>#i', '', wp_strip_all_tags( $css ) );
    $c['design']['customCss'] = mb_substr( trim( (string) $css ), 0, 20000 );
    $enum = array(
        'btnStyle'      => array('filled', 'outline'),
        'btnCase'       => array('normal', 'upper'),
        'btnWidth'      => array('auto', 'full'),
        'summaryEdge'   => array('zigzag', 'straight'),
        'summaryShadow' => array('soft', 'none'),
    );
    foreach ( $enum as $k => $allowed ) {
        $c['design'][$k] = ( isset( $rd[$k] ) && in_array( $rd[$k], $allowed, true ) ? $rd[$k] : $allowed[0] );
    }
    // Steps.
    $c['steps'] = array();
    $step_ids = array();
    if ( !empty( $raw['steps'] ) && is_array( $raw['steps'] ) ) {
        foreach ( $raw['steps'] as $s ) {
            $id = snqc_ident( ( isset( $s['id'] ) ? $s['id'] : '' ) );
            if ( !$id || in_array( $id, $step_ids, true ) ) {
                continue;
            }
            $step_ids[] = $id;
            $c['steps'][] = array(
                'id'          => $id,
                'title'       => sanitize_text_field( ( isset( $s['title'] ) ? $s['title'] : '' ) ),
                'description' => sanitize_textarea_field( ( isset( $s['description'] ) ? $s['description'] : '' ) ),
                'conditions'  => snqc_sanitize_conditions( ( isset( $s['conditions'] ) ? $s['conditions'] : array() ) ),
            );
        }
    }
    if ( !$c['steps'] ) {
        $c['steps'] = $d['steps'];
        $step_ids = array('step_1');
    }
    // Fields.
    $c['fields'] = array();
    $ids = array();
    $keys = array();
    $raw_fields = ( !empty( $raw['fields'] ) && is_array( $raw['fields'] ) ? $raw['fields'] : array() );
    foreach ( $raw_fields as $rf ) {
        $f = snqc_sanitize_field( $rf, $step_ids );
        if ( !$f || isset( $ids[$f['id']] ) ) {
            continue;
        }
        // Unique, valid formula variable name.
        $base = $f['key'];
        $n = 2;
        while ( isset( $keys[$f['key']] ) || in_array( strtolower( $f['key'] ), array(
            'subtotal',
            'min',
            'max',
            'round',
            'ceil',
            'floor',
            'abs',
            'sqrt',
            'if'
        ), true ) ) {
            $f['key'] = $base . '_' . $n++;
        }
        $ids[$f['id']] = true;
        $keys[$f['key']] = true;
        $c['fields'][] = $f;
    }
    // Drop condition rules that reference missing fields or deleted options (fields and steps alike).
    $options_by_field = array();
    foreach ( $c['fields'] as $f ) {
        $options_by_field[$f['id']] = array_column( $f['options'], 'id' );
    }
    foreach ( $c['fields'] as &$f ) {
        $f['conditions'] = snqc_prune_conditions( $f['conditions'], $f['id'], $options_by_field );
    }
    unset($f);
    foreach ( $c['steps'] as &$st ) {
        $st['conditions'] = snqc_prune_conditions( $st['conditions'], '', $options_by_field );
    }
    unset($st);
    return $c;
}

/**
 * Sanitize a conditions block (fields and steps share the shape).
 *
 * @param mixed $rc Raw.
 * @return array
 */
function snqc_sanitize_conditions(  $rc  ) {
    $rc = ( is_array( $rc ) ? $rc : array() );
    $out = array(
        'enabled' => !empty( $rc['enabled'] ),
        'action'  => ( isset( $rc['action'] ) && 'hide' === $rc['action'] ? 'hide' : 'show' ),
        'match'   => ( isset( $rc['match'] ) && 'any' === $rc['match'] ? 'any' : 'all' ),
        'rules'   => array(),
    );
    $ops = array(
        'is',
        'isnot',
        'on',
        'off',
        'empty',
        'notempty',
        'eq',
        'neq',
        'gt',
        'gte',
        'lt',
        'lte'
    );
    if ( !empty( $rc['rules'] ) && is_array( $rc['rules'] ) ) {
        foreach ( array_slice( $rc['rules'], 0, 20 ) as $r ) {
            if ( !is_array( $r ) || empty( $r['field'] ) || empty( $r['op'] ) || !in_array( $r['op'], $ops, true ) ) {
                continue;
            }
            $out['rules'][] = array(
                'field' => snqc_ident( $r['field'] ),
                'op'    => $r['op'],
                'value' => sanitize_text_field( ( isset( $r['value'] ) ? (string) $r['value'] : '' ) ),
            );
        }
    }
    return $out;
}

/**
 * Keep only rules that point at existing fields (and options); never at the field itself.
 *
 * @param array  $c       Conditions.
 * @param string $self_id Own field id ('' for a step).
 * @param array  $options Field id => option ids.
 * @return array
 */
function snqc_prune_conditions(  array $c, $self_id, array $options  ) {
    $c['rules'] = array_values( array_filter( $c['rules'], static function ( $r ) use($self_id, $options) {
        if ( !isset( $options[$r['field']] ) || $r['field'] === $self_id ) {
            return false;
        }
        if ( in_array( $r['op'], array('is', 'isnot'), true ) ) {
            return in_array( $r['value'], $options[$r['field']], true );
        }
        return true;
    } ) );
    if ( !$c['rules'] ) {
        $c['enabled'] = false;
    }
    return $c;
}

/**
 * Text with a few inline tags (links, bold, italics) — e.g. the consent line with a privacy policy link.
 *
 * @param mixed $v Raw.
 * @return string
 */
function snqc_inline_html(  $v  ) {
    return trim( wp_kses( ( is_string( $v ) ? preg_replace( '@<(script|style)[^>]*?>.*?</\\1>@si', '', $v ) : '' ), array(
        'a'      => array(
            'href'   => true,
            'target' => true,
            'rel'    => true,
        ),
        'strong' => array(),
        'b'      => array(),
        'em'     => array(),
        'i'      => array(),
        'br'     => array(),
    ), array(
        'http',
        'https',
        'mailto',
        'tel'
    ) ) );
}

/**
 * Custom fields of the request form.
 *
 * @param mixed $raw Raw list.
 * @return array
 */
function snqc_sanitize_extra_fields(  $raw  ) {
    $out = array();
    $ids = array();
    foreach ( array_slice( ( is_array( $raw ) ? $raw : array() ), 0, 20 ) as $x ) {
        $id = ( is_array( $x ) ? snqc_ident( ( isset( $x['id'] ) ? $x['id'] : '' ) ) : '' );
        if ( !$id || isset( $ids[$id] ) ) {
            continue;
        }
        $ids[$id] = true;
        $type = ( isset( $x['type'] ) && in_array( $x['type'], array(
            'text',
            'textarea',
            'select',
            'checkbox'
        ), true ) ? $x['type'] : 'text' );
        $options = array();
        foreach ( preg_split( '/\\r\\n|\\r|\\n/', ( isset( $x['options'] ) && is_string( $x['options'] ) ? $x['options'] : '' ) ) as $line ) {
            $line = sanitize_text_field( $line );
            if ( '' !== $line ) {
                $options[] = mb_substr( $line, 0, 120 );
            }
        }
        $out[] = array(
            'id'       => $id,
            'type'     => $type,
            'label'    => mb_substr( sanitize_text_field( ( isset( $x['label'] ) ? (string) $x['label'] : '' ) ), 0, 200 ),
            'options'  => implode( "\n", array_slice( $options, 0, 50 ) ),
            'required' => !empty( $x['required'] ),
            'half'     => !empty( $x['half'] ),
        );
    }
    return $out;
}

/**
 * Labels of all contact fields (built-in + custom), keyed like the stored contact data.
 *
 * @param array $config Config.
 * @return array
 */
function snqc_contact_labels(  array $config  ) {
    $labels = array();
    foreach ( $config['form']['fields'] as $k => $cf ) {
        $labels[$k] = $cf['label'];
    }
    foreach ( $config['form']['extra'] as $x ) {
        $labels['x_' . $x['id']] = $x['label'];
    }
    return $labels;
}

/**
 * Blocked dates: one date (YYYY-MM-DD) or range (YYYY-MM-DD..YYYY-MM-DD) per line.
 *
 * @param mixed $v Raw text.
 * @return string
 */
function snqc_sanitize_blocked_dates(  $v  ) {
    $out = array();
    foreach ( preg_split( '/[\\r\\n,;]+/', ( is_string( $v ) ? $v : '' ) ) as $line ) {
        if ( preg_match( '/^\\s*(\\d{4}-\\d{2}-\\d{2})\\s*(?:(?:\\.\\.|–|—|-)\\s*(\\d{4}-\\d{2}-\\d{2}))?\\s*$/u', $line, $m ) ) {
            $out[] = $m[1] . (( !empty( $m[2] ) ? '..' . $m[2] : '' ));
        }
    }
    return implode( "\n", array_slice( $out, 0, 500 ) );
}

/**
 * Keep only characters allowed in formulas.
 *
 * @param mixed $v Formula.
 * @return string
 */
function snqc_sanitize_formula(  $v  ) {
    return substr( preg_replace( '/[^A-Za-z0-9_\\s.+\\-*\\/%^()<>=!&|?:,]/', '', (string) $v ), 0, 2000 );
}

/**
 * Sanitize a single field.
 *
 * @param mixed $rf       Raw field.
 * @param array $step_ids Valid step ids.
 * @param bool  $nested   Whether a group may carry child fields (false inside a group).
 * @return array|null
 */
function snqc_sanitize_field(  $rf, array $step_ids, $nested = true  ) {
    if ( !is_array( $rf ) ) {
        return null;
    }
    $def = snqc_field_defaults();
    $type = ( isset( $rf['type'] ) && in_array( $rf['type'], snqc_field_types(), true ) ? $rf['type'] : null );
    $id = snqc_ident( ( isset( $rf['id'] ) ? $rf['id'] : '' ) );
    if ( !$type || !$id ) {
        return null;
    }
    $f = $def;
    $f['id'] = $id;
    $f['type'] = $type;
    $f['label'] = sanitize_text_field( ( isset( $rf['label'] ) ? $rf['label'] : '' ) );
    $key = snqc_ident( ( isset( $rf['key'] ) ? $rf['key'] : '' ) );
    if ( !$key || !preg_match( '/^[A-Za-z_]/', $key ) ) {
        $key = 'f_' . $id;
    }
    $f['key'] = $key;
    $f['description'] = sanitize_textarea_field( ( isset( $rf['description'] ) ? $rf['description'] : '' ) );
    $f['help'] = mb_substr( sanitize_textarea_field( ( isset( $rf['help'] ) ? $rf['help'] : '' ) ), 0, 500 );
    $f['placeholder'] = sanitize_text_field( ( isset( $rf['placeholder'] ) ? $rf['placeholder'] : '' ) );
    $f['step'] = ( isset( $rf['step'] ) && in_array( $rf['step'], $step_ids, true ) ? $rf['step'] : $step_ids[0] );
    $f['required'] = !empty( $rf['required'] );
    $f['width'] = ( isset( $rf['width'] ) && 'half' === $rf['width'] ? 'half' : 'full' );
    $f['min'] = snqc_num_or_blank( ( isset( $rf['min'] ) ? $rf['min'] : $def['min'] ) );
    $f['max'] = snqc_num_or_blank( ( isset( $rf['max'] ) ? $rf['max'] : $def['max'] ) );
    $f['stepSize'] = ( isset( $rf['stepSize'] ) && is_numeric( $rf['stepSize'] ) && $rf['stepSize'] > 0 ? (float) $rf['stepSize'] : 1 );
    $f['default'] = ( isset( $rf['default'] ) && is_numeric( $rf['default'] ) ? (float) $rf['default'] : 0 );
    $f['unit'] = sanitize_text_field( ( isset( $rf['unit'] ) ? $rf['unit'] : '' ) );
    $f['priceMode'] = ( isset( $rf['priceMode'] ) && in_array( $rf['priceMode'], array(
        'none',
        'unit',
        'fixed',
        'tiers'
    ), true ) ? $rf['priceMode'] : 'none' );
    $f['price'] = ( isset( $rf['price'] ) && is_numeric( $rf['price'] ) ? (float) $rf['price'] : 0 );
    $f['multiple'] = !empty( $rf['multiple'] );
    $f['priceSuffix'] = mb_substr( sanitize_text_field( ( isset( $rf['priceSuffix'] ) ? $rf['priceSuffix'] : '' ) ), 0, 30 );
    $f['columns'] = ( isset( $rf['columns'] ) ? max( 1, min( 6, (int) $rf['columns'] ) ) : (( 'imagechoice' === $type ? 3 : 2 )) );
    $f['choiceStyle'] = ( isset( $rf['choiceStyle'] ) && 'buttons' === $rf['choiceStyle'] ? 'buttons' : 'list' );
    $f['countMode'] = ( isset( $rf['countMode'] ) && 'days' === $rf['countMode'] ? 'days' : 'nights' );
    // Date limits: days ahead of today, closed weekdays (0 = Sunday), blocked dates, stay length.
    foreach ( array(
        'minAhead',
        'maxAhead',
        'minLength',
        'maxLength'
    ) as $k ) {
        $v = snqc_num_or_blank( ( isset( $rf[$k] ) ? $rf[$k] : '' ) );
        $f[$k] = ( '' === $v ? '' : max( 0, min( 3650, (int) $v ) ) );
    }
    $f['closedDays'] = array_values( array_unique( array_filter( array_map( 'intval', ( isset( $rf['closedDays'] ) && is_array( $rf['closedDays'] ) ? $rf['closedDays'] : array() ) ), static function ( $d ) {
        return $d >= 0 && $d <= 6;
    } ) ) );
    sort( $f['closedDays'] );
    $f['blockedDates'] = snqc_sanitize_blocked_dates( ( isset( $rf['blockedDates'] ) ? $rf['blockedDates'] : '' ) );
    // Outside calendar (Google, Apple, a booking site) whose busy days are also unavailable.
    $f['icalUrl'] = ( in_array( $f['type'], array('date', 'daterange'), true ) ? snqc_ical_url( ( isset( $rf['icalUrl'] ) ? $rf['icalUrl'] : '' ) ) : '' );
    // File upload: allowed groups, how many, how large (MB).
    $types = ( isset( $rf['fileTypes'] ) && is_array( $rf['fileTypes'] ) ? array_values( array_intersect( array('image', 'pdf', 'doc'), $rf['fileTypes'] ) ) : $def['fileTypes'] );
    $f['fileTypes'] = ( $types ? $types : $def['fileTypes'] );
    $f['maxFiles'] = ( isset( $rf['maxFiles'] ) ? max( 1, min( 10, (int) $rf['maxFiles'] ) ) : $def['maxFiles'] );
    $f['maxSize'] = ( isset( $rf['maxSize'] ) ? max( 1, min( 100, (int) $rf['maxSize'] ) ) : $def['maxSize'] );
    $f['formula'] = snqc_sanitize_formula( ( isset( $rf['formula'] ) ? $rf['formula'] : '' ) );
    $f['format'] = ( isset( $rf['format'] ) && 'number' === $rf['format'] ? 'number' : 'currency' );
    $f['decimals'] = ( isset( $rf['decimals'] ) ? max( 0, min( 4, (int) $rf['decimals'] ) ) : 2 );
    $f['content'] = wp_kses_post( ( isset( $rf['content'] ) ? $rf['content'] : '' ) );
    $f['addToTotal'] = !isset( $rf['addToTotal'] ) || !empty( $rf['addToTotal'] );
    $f['showInSummary'] = !isset( $rf['showInSummary'] ) || !empty( $rf['showInSummary'] );
    // Role of the number: add to total / multiply total / use in formulas. Multiply only for choices and switches.
    // Choices and switches carry an explicit role; other fields use addToTotal.
    if ( in_array( $type, array(
        'select',
        'radio',
        'checkbox',
        'imagechoice',
        'toggle'
    ), true ) ) {
        $f['role'] = ( isset( $rf['role'] ) && in_array( $rf['role'], array('add', 'multiply', 'formula'), true ) ? $rf['role'] : (( $f['addToTotal'] ? 'add' : 'formula' )) );
        $f['addToTotal'] = 'add' === $f['role'];
    } else {
        $f['role'] = ( $f['addToTotal'] ? 'add' : 'formula' );
    }
    $f['tiers'] = array();
    if ( !empty( $rf['tiers'] ) && is_array( $rf['tiers'] ) ) {
        foreach ( array_slice( $rf['tiers'], 0, 50 ) as $t ) {
            $f['tiers'][] = array(
                'from'  => snqc_num_or_blank( ( isset( $t['from'] ) ? $t['from'] : '' ) ),
                'to'    => snqc_num_or_blank( ( isset( $t['to'] ) ? $t['to'] : '' ) ),
                'price' => ( isset( $t['price'] ) && is_numeric( $t['price'] ) ? (float) $t['price'] : 0 ),
                'flat'  => !empty( $t['flat'] ),
            );
        }
    }
    $f['options'] = array();
    $opt_ids = array();
    if ( !empty( $rf['options'] ) && is_array( $rf['options'] ) ) {
        foreach ( array_slice( $rf['options'], 0, 100 ) as $o ) {
            $oid = snqc_ident( ( isset( $o['id'] ) ? $o['id'] : '' ) );
            if ( !$oid || isset( $opt_ids[$oid] ) ) {
                continue;
            }
            $opt_ids[$oid] = true;
            $f['options'][] = array(
                'id'          => $oid,
                'label'       => sanitize_text_field( ( isset( $o['label'] ) ? $o['label'] : '' ) ),
                'description' => sanitize_text_field( ( isset( $o['description'] ) ? $o['description'] : '' ) ),
                'price'       => ( isset( $o['price'] ) && is_numeric( $o['price'] ) ? (float) $o['price'] : 0 ),
                'priceKind'   => ( isset( $o['priceKind'] ) && in_array( $o['priceKind'], array('fixed', 'from', 'tbd'), true ) ? $o['priceKind'] : 'fixed' ),
                'min'         => ( isset( $o['min'] ) && is_numeric( $o['min'] ) ? max( 0, (int) $o['min'] ) : 0 ),
                'max'         => ( isset( $o['max'] ) && is_numeric( $o['max'] ) && '' !== $o['max'] ? max( 0, (int) $o['max'] ) : '' ),
                'imageId'     => ( isset( $o['imageId'] ) ? absint( $o['imageId'] ) : 0 ),
                'imageUrl'    => esc_url_raw( ( isset( $o['imageUrl'] ) ? $o['imageUrl'] : '' ) ),
            );
        }
    }
    $f['defaultOption'] = ( isset( $rf['defaultOption'] ) && is_string( $rf['defaultOption'] ) && isset( $opt_ids[$rf['defaultOption']] ) ? $rf['defaultOption'] : '' );
    $f['conditions'] = snqc_sanitize_conditions( ( isset( $rf['conditions'] ) ? $rf['conditions'] : array() ) );
    // Numbers below the minimum: clamp silently or refuse the request.
    $f['minMode'] = ( isset( $rf['minMode'] ) && 'block' === $rf['minMode'] ? 'block' : 'clamp' );
    // Switches with a "from" price or no price yet.
    $f['priceKind'] = ( isset( $rf['priceKind'] ) && in_array( $rf['priceKind'], array('fixed', 'from', 'tbd'), true ) ? $rf['priceKind'] : 'fixed' );
    // Options with a count each.
    $f['unitLabel'] = mb_substr( sanitize_text_field( ( isset( $rf['unitLabel'] ) ? $rf['unitLabel'] : '' ) ), 0, 40 );
    foreach ( array('minTotal', 'maxTotal') as $k ) {
        $v = snqc_num_or_blank( ( isset( $rf[$k] ) ? $rf[$k] : '' ) );
        $f[$k] = ( '' === $v ? '' : max( 0, min( 100000, (int) $v ) ) );
    }
    // Time of day: start time or slots, opening hours per weekday, links to a date and a duration field.
    $f['timeMode'] = ( isset( $rf['timeMode'] ) && 'slot' === $rf['timeMode'] ? 'slot' : 'start' );
    $f['timeStep'] = ( isset( $rf['timeStep'] ) && in_array( (int) $rf['timeStep'], array(
        5,
        10,
        15,
        20,
        30,
        60,
        90,
        120
    ), true ) ? (int) $rf['timeStep'] : 30 );
    $f['hours'] = array();
    $time = static function ( $v ) {
        return ( is_string( $v ) && preg_match( '/^(\\d{1,2}):(\\d{2})$/', trim( $v ), $m ) && (int) $m[1] <= 23 && (int) $m[2] <= 59 ? sprintf( '%02d:%s', (int) $m[1], $m[2] ) : '' );
    };
    if ( 'time' === $type ) {
        $raw_hours = ( isset( $rf['hours'] ) && is_array( $rf['hours'] ) ? $rf['hours'] : array() );
        for ($d = 0; $d <= 6; $d++) {
            $h = ( isset( $raw_hours[$d] ) ? $raw_hours[$d] : null );
            if ( is_array( $h ) && isset( $h[0], $h[1] ) && '' !== $time( $h[0] ) && '' !== $time( $h[1] ) ) {
                $f['hours'][$d] = array($time( $h[0] ), $time( $h[1] ));
            } else {
                $f['hours'][$d] = null;
            }
        }
    }
    $f['dateField'] = snqc_ident( ( isset( $rf['dateField'] ) ? $rf['dateField'] : '' ) );
    $f['durationField'] = snqc_ident( ( isset( $rf['durationField'] ) ? $rf['durationField'] : '' ) );
    // Dates that change the price: seasons (MM-DD..MM-DD × factor), weekends, short notice.
    $f['periods'] = array();
    $md = static function ( $v ) {
        return ( is_string( $v ) && preg_match( '/^(\\d{2})-(\\d{2})$/', trim( $v ), $m ) && (int) $m[1] >= 1 && (int) $m[1] <= 12 && (int) $m[2] >= 1 && (int) $m[2] <= 31 ? $m[1] . '-' . $m[2] : '' );
    };
    if ( !empty( $rf['periods'] ) && is_array( $rf['periods'] ) ) {
        foreach ( array_slice( $rf['periods'], 0, 12 ) as $pr ) {
            if ( !is_array( $pr ) || '' === $md( ( isset( $pr['from'] ) ? $pr['from'] : '' ) ) || '' === $md( ( isset( $pr['to'] ) ? $pr['to'] : '' ) ) ) {
                continue;
            }
            $f['periods'][] = array(
                'label'  => mb_substr( sanitize_text_field( ( isset( $pr['label'] ) ? $pr['label'] : '' ) ), 0, 60 ),
                'from'   => $md( $pr['from'] ),
                'to'     => $md( $pr['to'] ),
                'factor' => ( isset( $pr['factor'] ) && is_numeric( $pr['factor'] ) && $pr['factor'] > 0 ? round( (float) $pr['factor'], 4 ) : 1 ),
            );
        }
    }
    $wf = snqc_num_or_blank( ( isset( $rf['weekendFactor'] ) ? $rf['weekendFactor'] : '' ) );
    $f['weekendFactor'] = ( '' === $wf || $wf <= 0 ? '' : round( (float) $wf, 4 ) );
    $f['weekendDays'] = array_values( array_unique( array_filter( array_map( 'intval', ( isset( $rf['weekendDays'] ) && is_array( $rf['weekendDays'] ) ? $rf['weekendDays'] : array(0, 6) ) ), static function ( $d ) {
        return $d >= 0 && $d <= 6;
    } ) ) );
    sort( $f['weekendDays'] );
    $rd = snqc_num_or_blank( ( isset( $rf['rushDays'] ) ? $rf['rushDays'] : '' ) );
    $f['rushDays'] = ( '' === $rd ? '' : max( 0, min( 365, (int) $rd ) ) );
    $rfx = snqc_num_or_blank( ( isset( $rf['rushFactor'] ) ? $rf['rushFactor'] : '' ) );
    $f['rushFactor'] = ( '' === $rfx || $rfx <= 0 ? '' : round( (float) $rfx, 4 ) );
    // Repeatable group: a label for one item, how many, and the fields of each item (no groups inside groups).
    $f['itemLabel'] = mb_substr( sanitize_text_field( ( isset( $rf['itemLabel'] ) ? $rf['itemLabel'] : '' ) ), 0, 60 );
    // "One item only": its fields show as plain form fields, so exactly one item, always.
    $f['single'] = 'group' === $type && !empty( $rf['single'] );
    $f['maxItems'] = ( $f['single'] ? 1 : (( isset( $rf['maxItems'] ) ? max( 1, min( 50, (int) $rf['maxItems'] ) ) : 10 )) );
    $f['minItems'] = ( $f['single'] ? 1 : (( isset( $rf['minItems'] ) ? max( 0, min( $f['maxItems'], (int) $rf['minItems'] ) ) : min( 1, $f['maxItems'] ) )) );
    $f['initialItems'] = ( isset( $rf['initialItems'] ) ? max( $f['minItems'], min( $f['maxItems'], (int) $rf['initialItems'] ) ) : max( $f['minItems'], min( 1, $f['maxItems'] ) ) );
    $f['nameable'] = !isset( $rf['nameable'] ) || !empty( $rf['nameable'] );
    $f['summaryMode'] = ( isset( $rf['summaryMode'] ) && 'total' === $rf['summaryMode'] ? 'total' : 'each' );
    $f['fields'] = array();
    if ( 'group' === $type && $nested && !empty( $rf['fields'] ) && is_array( $rf['fields'] ) ) {
        $kid_ids = array();
        $kid_keys = array();
        foreach ( array_slice( $rf['fields'], 0, 30 ) as $kid_raw ) {
            if ( !is_array( $kid_raw ) || isset( $kid_raw['type'] ) && in_array( $kid_raw['type'], array('group', 'file'), true ) ) {
                continue;
            }
            $kid = snqc_sanitize_field( $kid_raw, $step_ids, false );
            if ( !$kid || isset( $kid_ids[$kid['id']] ) ) {
                continue;
            }
            $kid['step'] = $f['step'];
            $base = $kid['key'];
            $n = 2;
            while ( isset( $kid_keys[$kid['key']] ) || in_array( strtolower( $kid['key'] ), array(
                'subtotal',
                'min',
                'max',
                'round',
                'ceil',
                'floor',
                'abs',
                'sqrt',
                'if'
            ), true ) ) {
                $kid['key'] = $base . '_' . $n++;
            }
            $kid_ids[$kid['id']] = true;
            $kid_keys[$kid['key']] = true;
            $f['fields'][] = $kid;
        }
        // Child conditions may only look at siblings.
        $sibling_opts = array();
        foreach ( $f['fields'] as $kid ) {
            $sibling_opts[$kid['id']] = array_column( $kid['options'], 'id' );
        }
        foreach ( $f['fields'] as &$kid ) {
            $kid['conditions'] = snqc_prune_conditions( $kid['conditions'], $kid['id'], $sibling_opts );
        }
        unset($kid);
    }
    return $f;
}

/**
 * Load a calculator config.
 *
 * @param int  $post_id Calculator ID.
 * @param bool $resolve Apply global currency/unit settings when the calculator uses them.
 * @return array
 */
function snqc_get_config(  $post_id, $resolve = true  ) {
    // Sanitizing is not free: once per calculator and request (the raw value is the cache key).
    static $cache = array();
    $raw = get_post_meta( $post_id, SNQC_META, true );
    $key = md5( ( is_string( $raw ) ? $raw : (string) wp_json_encode( $raw ) ) );
    if ( !isset( $cache[$key] ) ) {
        $cache[$key] = snqc_sanitize_config( ( $raw ? $raw : array() ) );
    }
    $config = $cache[$key];
    if ( $resolve && $config['settings']['useGlobal'] ) {
        $config['settings'] = array_merge( snqc_global_settings(), array(
            'useGlobal' => true,
        ) );
    }
    // A calculator that takes payment sells at the exact price: no "likely range" next to it.
    if ( $resolve && snqc_config_sells( $config ) ) {
        $config['calc']['rangePercent'] = 0;
    }
    return $config;
}

/**
 * Does the calculator take an online payment after the request?
 *
 * @param array $config Config.
 * @return bool
 */
function snqc_config_sells(  array $config  ) {
    return !empty( $config['form']['enabled'] ) && isset( $config['payment']['mode'] ) && 'none' !== $config['payment']['mode'];
}

/**
 * Currency / number format / unit system defaults (Euro, metric).
 *
 * @return array
 */
function snqc_format_defaults() {
    return array(
        'currencyCode'     => 'EUR',
        'currency'         => '€',
        'currencyPosition' => 'before_space',
        'decimals'         => 2,
        'thousandSep'      => '.',
        'decimalSep'       => ',',
        'unitSystem'       => 'metric',
    );
}

/**
 * Sanitize a currency / format / unit system group.
 *
 * @param mixed $raw      Raw values.
 * @param array $defaults Fallbacks.
 * @return array
 */
function snqc_sanitize_format(  $raw, array $defaults  ) {
    $raw = ( is_array( $raw ) ? $raw : array() );
    $get = static function ( $k ) use($raw, $defaults) {
        return ( isset( $raw[$k] ) && is_scalar( $raw[$k] ) ? $raw[$k] : $defaults[$k] );
    };
    $code = strtoupper( preg_replace( '/[^A-Za-z]/', '', (string) $get( 'currencyCode' ) ) );
    return array(
        'currencyCode'     => substr( $code, 0, 3 ),
        'currency'         => mb_substr( sanitize_text_field( (string) $get( 'currency' ) ), 0, 8 ),
        'currencyPosition' => ( in_array( $get( 'currencyPosition' ), array(
            'before',
            'after',
            'before_space',
            'after_space'
        ), true ) ? $get( 'currencyPosition' ) : 'before' ),
        'decimals'         => max( 0, min( 4, (int) $get( 'decimals' ) ) ),
        'thousandSep'      => mb_substr( str_replace( array(
            '<',
            '>',
            '&',
            '"'
        ), '', (string) $get( 'thousandSep' ) ), 0, 2 ),
        'decimalSep'       => mb_substr( str_replace( array(
            '<',
            '>',
            '&',
            '"'
        ), '', (string) $get( 'decimalSep' ) ), 0, 2 ),
        'unitSystem'       => ( 'imperial' === $get( 'unitSystem' ) ? 'imperial' : 'metric' ),
    );
}

/**
 * Global (site-wide) currency / unit settings.
 *
 * @return array
 */
function snqc_global_settings() {
    return snqc_sanitize_format( get_option( 'snqc_defaults', array() ), snqc_format_defaults() );
}

/**
 * Config safe to expose publicly (no email settings).
 *
 * @param array $config Config.
 * @return array
 */
function snqc_public_config(  array $config  ) {
    unset($config['email'], $config['hooks']);
    // Busy days of connected calendars become unavailable dates; the calendar addresses stay on the server.
    if ( function_exists( 'snqc_ical_apply' ) ) {
        $config = snqc_ical_apply( $config );
    }
    /**
     * Own CSS of one calculator, added inside its shadow root after the plugin styles.
     *
     * @param string $css    CSS from the Appearance tab.
     * @param array  $config Calculator config.
     */
    $config['design']['customCss'] = (string) apply_filters( 'snqc_calculator_css', $config['design']['customCss'], $config );
    // The codes stay on the server: the browser only learns whether codes are accepted at all.
    $config['promo']['enabled'] = !empty( $config['promo']['enabled'] ) && !empty( $config['promo']['codes'] );
    unset($config['promo']['codes']);
    // Payment is offered only when its provider is really set up.
    if ( function_exists( 'snqc_payment_provider' ) && !snqc_payment_provider( $config ) ) {
        $config['payment']['mode'] = 'none';
    }
    return $config;
}

/**
 * Short fingerprint of a calculator's saved config: lets the server notice a visitor
 * sending a request from a cached page with outdated prices.
 *
 * @param int $post_id Calculator.
 * @return string
 */
function snqc_config_rev(  $post_id  ) {
    $raw = get_post_meta( $post_id, SNQC_META, true );
    return substr( md5( (( is_string( $raw ) ? $raw : (string) wp_json_encode( $raw ) )) . wp_json_encode( snqc_global_settings() ) ), 0, 10 );
}

/**
 * Sanitize a calendar address. webcal:// is the same file over https.
 *
 * @param mixed $url Raw.
 * @return string
 */
function snqc_ical_url(  $url  ) {
    $url = ( is_string( $url ) ? trim( $url ) : '' );
    $url = preg_replace( '#^webcals?://#i', 'https://', $url );
    return substr( esc_url_raw( $url, array('http', 'https') ), 0, 1000 );
}

/**
 * Promo codes: code (A–Z, 0–9, - and _), percent or fixed amount, last day, number of uses.
 *
 * @param mixed $raw Codes.
 * @return array
 */
function snqc_sanitize_promo_codes(  $raw  ) {
    $out = array();
    $seen = array();
    foreach ( ( is_array( $raw ) ? array_slice( $raw, 0, 200 ) : array() ) as $r ) {
        if ( !is_array( $r ) ) {
            continue;
        }
        $code = ( isset( $r['code'] ) && is_scalar( $r['code'] ) ? strtoupper( substr( preg_replace( '/[^A-Za-z0-9_-]/', '', (string) $r['code'] ), 0, 40 ) ) : '' );
        if ( '' === $code || isset( $seen[$code] ) ) {
            continue;
        }
        $seen[$code] = true;
        $kind = ( isset( $r['kind'] ) && 'fixed' === $r['kind'] ? 'fixed' : 'percent' );
        $value = ( isset( $r['value'] ) && is_numeric( $r['value'] ) ? max( 0, (float) $r['value'] ) : 0 );
        $until = ( isset( $r['until'] ) && is_string( $r['until'] ) && preg_match( '/^\\d{4}-\\d{2}-\\d{2}$/', $r['until'] ) ? $r['until'] : '' );
        $out[] = array(
            'code'  => $code,
            'kind'  => $kind,
            'value' => ( 'percent' === $kind ? min( 100, $value ) : $value ),
            'until' => $until,
            'limit' => ( isset( $r['limit'] ) && is_numeric( $r['limit'] ) ? max( 0, (int) $r['limit'] ) : 0 ),
        );
    }
    return $out;
}
