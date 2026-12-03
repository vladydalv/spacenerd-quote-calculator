<?php
/**
 * Server render for snqc/calculator.
 *
 * @package Spacenerd_Quote_Calculator
 *
 * @var array $attributes Block attributes.
 */

defined( 'ABSPATH' ) || exit;

if ( ! empty( $attributes['calculatorId'] ) ) {
	echo snqc_render( (int) $attributes['calculatorId'], get_block_wrapper_attributes( array( 'class' => 'snqc-wrap' ) ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
}
