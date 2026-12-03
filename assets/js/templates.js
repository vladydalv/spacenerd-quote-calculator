/**
 * Quote Calculator starter templates.
 *
 * Every price lives in an editable place — an option, a price per unit or a
 * “Fixed amount” field — so a template works after the admin types in their prices.
 *
 * @package Spacenerd_Quote_Calculator
 */
( function ( wp ) {
	'use strict';

	var __ = wp.i18n.__;

	window.SnqcTemplates = function ( fieldDefaults ) {
		function F( o ) {
			var f = JSON.parse( JSON.stringify( fieldDefaults ) );
			var cond = o.cond, match = o.match;
			delete o.cond;
			delete o.match;
			Object.assign( f, o );
			if ( ! o.step ) { f.step = 's1'; }
			if ( cond ) { f.conditions = { enabled: true, action: 'show', match: match || 'all', rules: cond }; }
			if ( [ 'select', 'radio', 'checkbox', 'imagechoice', 'toggle' ].indexOf( f.type ) > -1 ) {
				f.role = o.role || 'add';
				f.addToTotal = f.role === 'add';
			}
			return f;
		}
		function O( id, label, price, desc, kind ) { return { id: id, label: label, price: price, description: desc || '', imageId: 0, imageUrl: '', priceKind: kind || 'fixed', min: '', max: '' }; }
		/* Option of a quantity field: price per unit, optional smallest/largest count. */
		function Q( id, label, price, desc, min, max ) { var o = O( id, label, price, desc ); o.min = min === undefined ? '' : min; o.max = max === undefined ? '' : max; return o; }
		/* Opening hours Mon–Sun: the same window every day listed, closed otherwise. */
		function hours( open, close, days ) {
			var out = [ null, null, null, null, null, null, null ];
			( days || [ 1, 2, 3, 4, 5 ] ).forEach( function ( d ) { out[ d ] = [ open, close ]; } );
			return out;
		}
		function steps() {
			return [].slice.call( arguments ).map( function ( t, i ) { return { id: 's' + ( i + 1 ), title: t, description: '' }; } );
		}
		function is( field, value ) { return { field: field, op: 'is', value: value }; }
		function on( field ) { return { field: field, op: 'on', value: '' }; }
		var VAT = __( 'VAT', 'spacenerd-quote-calculator' );

		return [
			/* ================= Simple ================= */
			{
				id: 'hourly', cat: 'universal', icon: 'clock',
				title: __( 'Hourly service', 'spacenerd-quote-calculator' ),
				desc: __( 'Job type with its own rate, hours, urgency, weekend surcharge, call-out fee, materials to confirm', 'spacenerd-quote-calculator' ),
				build: function () {
					return {
						steps: steps( __( 'Job', 'spacenerd-quote-calculator' ), __( 'Date and place', 'spacenerd-quote-calculator' ) ),
						calc: { minimum: 60 },
						fields: [
							F( { id: 'f_job', key: 'rate', type: 'radio', label: __( 'Type of job', 'spacenerd-quote-calculator' ), required: true, role: 'formula', priceSuffix: __( '/ hour', 'spacenerd-quote-calculator' ), defaultOption: 'o_general', columns: 2, options: [
								O( 'o_general', __( 'General repairs', 'spacenerd-quote-calculator' ), 35, __( 'Furniture, shelves, small fixes', 'spacenerd-quote-calculator' ) ),
								O( 'o_plumb', __( 'Plumbing', 'spacenerd-quote-calculator' ), 45, __( 'Taps, toilets, leaks', 'spacenerd-quote-calculator' ) ),
								O( 'o_elec', __( 'Electrical', 'spacenerd-quote-calculator' ), 50, __( 'Sockets, lights, switches', 'spacenerd-quote-calculator' ) ),
								O( 'o_paint', __( 'Painting touch-ups', 'spacenerd-quote-calculator' ), 32, __( 'Walls, doors, small areas', 'spacenerd-quote-calculator' ) )
							] } ),
							F( { id: 'f_hours', key: 'hours', type: 'slider', label: __( 'Estimated hours', 'spacenerd-quote-calculator' ), min: 1, max: 12, stepSize: 0.5, default: 2, unit: 'h', priceMode: 'none' } ),
							F( { id: 'f_labour', key: 'labour', type: 'formula', label: __( 'Labor', 'spacenerd-quote-calculator' ), formula: 'rate * hours', format: 'currency' } ),
							F( { id: 'f_callout', key: 'callout', type: 'constant', label: __( 'Call-out fee', 'spacenerd-quote-calculator' ), price: 25 } ),
							F( { id: 'f_mat', key: 'materials', type: 'toggle', label: __( 'Bring the materials', 'spacenerd-quote-calculator' ), description: __( 'Priced after the job, at cost.', 'spacenerd-quote-calculator' ), price: 0, priceKind: 'tbd' } ),
							F( { id: 'f_urgent', key: 'urgency', type: 'radio', label: __( 'How soon', 'spacenerd-quote-calculator' ), step: 's2', role: 'multiply', defaultOption: 'o_week', columns: 3, options: [
								O( 'o_week', __( 'Within a week', 'spacenerd-quote-calculator' ), 1 ),
								O( 'o_next', __( 'Next day', 'spacenerd-quote-calculator' ), 1.2 ),
								O( 'o_same', __( 'Same day', 'spacenerd-quote-calculator' ), 1.5 )
							] } ),
							F( { id: 'f_date', key: 'date', type: 'date', label: __( 'Date', 'spacenerd-quote-calculator' ), step: 's2', width: 'half', required: true, addToTotal: false, weekendFactor: 1.25 } ),
							F( { id: 'f_time', key: 'start', type: 'time', label: __( 'Start time', 'spacenerd-quote-calculator' ), step: 's2', width: 'half', required: true, timeMode: 'slot', timeStep: 60, dateField: 'date', durationField: 'hours', hours: hours( '08:00', '19:00', [ 1, 2, 3, 4, 5, 6 ] ) } ),
							F( { id: 'f_addr', key: 'address', type: 'address', label: __( 'Address', 'spacenerd-quote-calculator' ), step: 's2', required: true, placeholder: __( 'Street, number, city', 'spacenerd-quote-calculator' ) } )
						]
					};
				}
			},
			
			{
				id: 'packages', cat: 'universal', icon: 'products',
				title: __( 'Packages and add-ons', 'spacenerd-quote-calculator' ),
				desc: __( 'Basic / Standard / Premium, extras with quantities, delivery speed, items to confirm', 'spacenerd-quote-calculator' ),
				build: function () {
					return {
						steps: steps( __( 'Package', 'spacenerd-quote-calculator' ), __( 'Extras', 'spacenerd-quote-calculator' ) ),
						calc: {},
						fields: [
							F( { id: 'f_pkg', key: 'package', type: 'radio', label: __( 'Package', 'spacenerd-quote-calculator' ), required: true, defaultOption: 'o_std', columns: 3, options: [
								O( 'o_basic', __( 'Basic', 'spacenerd-quote-calculator' ), 290, __( 'The essentials', 'spacenerd-quote-calculator' ) ),
								O( 'o_std', __( 'Standard', 'spacenerd-quote-calculator' ), 590, __( 'Most popular', 'spacenerd-quote-calculator' ) ),
								O( 'o_prem', __( 'Premium', 'spacenerd-quote-calculator' ), 990, __( 'Everything included', 'spacenerd-quote-calculator' ), 'from' )
							] } ),
							F( { id: 'f_speed', key: 'speed', type: 'radio', label: __( 'Delivery', 'spacenerd-quote-calculator' ), role: 'multiply', defaultOption: 'o_normal', columns: 2, options: [
								O( 'o_normal', __( 'Standard', 'spacenerd-quote-calculator' ), 1, __( '2–3 weeks', 'spacenerd-quote-calculator' ) ),
								O( 'o_fast', __( 'Express', 'spacenerd-quote-calculator' ), 1.3, __( 'Within a week', 'spacenerd-quote-calculator' ) )
							] } ),
							F( { id: 'f_more', key: 'more', type: 'quantity', label: __( 'Extras with quantity', 'spacenerd-quote-calculator' ), step: 's2', options: [
								Q( 'o_rev', __( 'Extra revision round', 'spacenerd-quote-calculator' ), 60, '', '', 5 ),
								Q( 'o_page', __( 'Extra page', 'spacenerd-quote-calculator' ), 80, '', '', 20 )
							] } ),
							F( { id: 'f_addons', key: 'addons', type: 'checkbox', label: __( 'Add-ons', 'spacenerd-quote-calculator' ), step: 's2', options: [
								O( 'o_src', __( 'Source files', 'spacenerd-quote-calculator' ), 90 ),
								O( 'o_support', __( 'Three months of support', 'spacenerd-quote-calculator' ), 150 ),
								O( 'o_custom', __( 'Custom integration', 'spacenerd-quote-calculator' ), 0, __( 'We price it after a short call', 'spacenerd-quote-calculator' ), 'tbd' )
							] } )
						]
					};
				}
			},
			{
				id: 'volume', cat: 'universal', icon: 'chart-bar',
				title: __( 'Bulk order: T-shirts', 'spacenerd-quote-calculator' ),
				desc: __( 'Sizes with quantities, price per piece drops with the total, print positions, express', 'spacenerd-quote-calculator' ),
				build: function () {
					return {
						steps: steps( __( 'Options', 'spacenerd-quote-calculator' ) ),
						calc: {},
						fields: [
							F( { id: 'f_sizes', key: 'shirts', type: 'quantity', label: __( 'Sizes and quantities', 'spacenerd-quote-calculator' ), required: true, addToTotal: false, unitLabel: __( 'pc', 'spacenerd-quote-calculator' ), minTotal: 10, options: [
								Q( 'o_s', 'S', 0 ), Q( 'o_m', 'M', 0 ), Q( 'o_l', 'L', 0 ), Q( 'o_xl', 'XL', 0 ), Q( 'o_xxl', 'XXL', 0 )
							] } ),
							F( { id: 'f_tiers', key: 'tiers_note', type: 'heading', label: '', content: __( 'The price per shirt drops from 25, 50 and 100 pieces in total.', 'spacenerd-quote-calculator' ) } ),
							F( { id: 'f_color', key: 'shirt_color', type: 'radio', label: __( 'Shirt color', 'spacenerd-quote-calculator' ), role: 'formula', priceSuffix: __( '/ pc', 'spacenerd-quote-calculator' ), defaultOption: 'o_white', columns: 2, options: [
								O( 'o_white', __( 'White', 'spacenerd-quote-calculator' ), 0 ),
								O( 'o_colored', __( 'Colored', 'spacenerd-quote-calculator' ), 1.5 )
							] } ),
							F( { id: 'f_print', key: 'print', type: 'checkbox', label: __( 'Print positions', 'spacenerd-quote-calculator' ), required: true, role: 'formula', priceSuffix: __( '/ pc', 'spacenerd-quote-calculator' ), defaultOption: 'o_front', columns: 3, options: [
								O( 'o_front', __( 'Front', 'spacenerd-quote-calculator' ), 3 ),
								O( 'o_back', __( 'Back', 'spacenerd-quote-calculator' ), 3 ),
								O( 'o_sleeve', __( 'Sleeve', 'spacenerd-quote-calculator' ), 1.5 )
							] } ),
							F( { id: 'f_unit', key: 'unit_price', type: 'formula', label: __( 'Price per shirt', 'spacenerd-quote-calculator' ), formula: '(shirts >= 100 ? 5 : shirts >= 50 ? 6 : shirts >= 25 ? 7 : 8.5) + shirt_color + print', format: 'currency', addToTotal: false } ),
							F( { id: 'f_total', key: 'shirts_cost', type: 'formula', label: __( 'T-shirts', 'spacenerd-quote-calculator' ), formula: 'shirts * unit_price', format: 'currency' } ),
							F( { id: 'f_rush', key: 'rush', type: 'toggle', label: __( 'Express production', 'spacenerd-quote-calculator' ), description: __( 'Ready in 3 working days', 'spacenerd-quote-calculator' ), role: 'multiply', price: 1.25 } )
						]
					};
				}
			},
			{
				id: 'delivery', cat: 'auto', icon: 'location-alt',
				title: __( 'Delivery by distance', 'spacenerd-quote-calculator' ),
				desc: __( 'Distance × rate, vehicle, weight tiers, fragile goods, speed, both addresses and a time window', 'spacenerd-quote-calculator' ),
				build: function ( imp ) {
					return {
						steps: steps( __( 'Shipment', 'spacenerd-quote-calculator' ), __( 'Addresses and time', 'spacenerd-quote-calculator' ) ),
						calc: { minimum: 25 },
						fields: [
							F( { id: 'f_dist', key: 'distance', type: 'slider', label: __( 'Distance', 'spacenerd-quote-calculator' ), min: 1, max: imp ? 125 : 200, default: imp ? 10 : 15, unit: imp ? 'mi' : 'km', priceMode: 'unit', price: imp ? 1.9 : 1.2 } ),
							F( { id: 'f_vehicle', key: 'vehicle', type: 'radio', label: __( 'Vehicle', 'spacenerd-quote-calculator' ), role: 'multiply', defaultOption: 'o_car', columns: 3, options: [
								O( 'o_car', __( 'Car', 'spacenerd-quote-calculator' ), 1 ),
								O( 'o_van', __( 'Van', 'spacenerd-quote-calculator' ), 1.5 ),
								O( 'o_truck', __( 'Truck', 'spacenerd-quote-calculator' ), 2.5 )
							] } ),
							F( { id: 'f_weight', key: 'weight', type: 'number', label: __( 'Weight', 'spacenerd-quote-calculator' ), width: 'half', min: 1, max: imp ? 4000 : 2000, default: imp ? 20 : 10, unit: imp ? 'lb' : 'kg', priceMode: 'tiers', tiers: imp ? [
								{ from: 1, to: 45, price: 0, flat: true }, { from: 46, to: 220, price: 15, flat: true }, { from: 221, to: 1100, price: 40, flat: true }, { from: 1101, to: '', price: 80, flat: true }
							] : [
								{ from: 1, to: 20, price: 0, flat: true }, { from: 21, to: 100, price: 15, flat: true }, { from: 101, to: 500, price: 40, flat: true }, { from: 501, to: '', price: 80, flat: true }
							] } ),
							F( { id: 'f_pickup', key: 'pickup', type: 'constant', label: __( 'Pickup fee', 'spacenerd-quote-calculator' ), price: 15 } ),
							F( { id: 'f_fragile', key: 'fragile', type: 'toggle', label: __( 'Fragile goods', 'spacenerd-quote-calculator' ), price: 12 } ),
							F( { id: 'f_help', key: 'loading', type: 'toggle', label: __( 'Help with loading', 'spacenerd-quote-calculator' ), price: 30 } ),
							F( { id: 'f_speed', key: 'speed', type: 'radio', label: __( 'Speed', 'spacenerd-quote-calculator' ), role: 'multiply', defaultOption: 'o_next', columns: 2, options: [
								O( 'o_next', __( 'Next day', 'spacenerd-quote-calculator' ), 1 ),
								O( 'o_same', __( 'Same day', 'spacenerd-quote-calculator' ), 1.6 )
							] } ),
							F( { id: 'f_from', key: 'from_address', type: 'address', label: __( 'Pickup address', 'spacenerd-quote-calculator' ), step: 's2', width: 'half', required: true, placeholder: __( 'Street, number, city', 'spacenerd-quote-calculator' ) } ),
							F( { id: 'f_to', key: 'to_address', type: 'address', label: __( 'Delivery address', 'spacenerd-quote-calculator' ), step: 's2', width: 'half', required: true, placeholder: __( 'Street, number, city', 'spacenerd-quote-calculator' ) } ),
							F( { id: 'f_date', key: 'date', type: 'date', label: __( 'Pickup date', 'spacenerd-quote-calculator' ), step: 's2', width: 'half', required: true, addToTotal: false } ),
							F( { id: 'f_window', key: 'window', type: 'time', label: __( 'Pickup window', 'spacenerd-quote-calculator' ), step: 's2', width: 'half', required: true, timeMode: 'slot', timeStep: 120, dateField: 'date', hours: hours( '08:00', '20:00', [ 1, 2, 3, 4, 5, 6 ] ) } )
						]
					};
				}
			},
			{
				id: 'lessons', cat: 'education', icon: 'welcome-learn-more',
				title: __( 'Courses and tutoring', 'spacenerd-quote-calculator' ),
				desc: __( 'Subject and level, lesson packs with a discount, format, preferred days, start date, free trial', 'spacenerd-quote-calculator' ),
				build: function () {
					return {
						steps: steps( __( 'Course', 'spacenerd-quote-calculator' ), __( 'Schedule', 'spacenerd-quote-calculator' ) ),
						calc: {},
						fields: [
							F( { id: 'f_subject', key: 'rate', type: 'radio', label: __( 'Subject', 'spacenerd-quote-calculator' ), required: true, role: 'formula', priceSuffix: __( '/ lesson', 'spacenerd-quote-calculator' ), defaultOption: 'o_lang', columns: 3, options: [
								O( 'o_lang', __( 'Languages', 'spacenerd-quote-calculator' ), 28 ),
								O( 'o_math', __( 'Math', 'spacenerd-quote-calculator' ), 30 ),
								O( 'o_music', __( 'Music', 'spacenerd-quote-calculator' ), 35, __( 'Piano, guitar, voice', 'spacenerd-quote-calculator' ) )
							] } ),
							F( { id: 'f_level', key: 'level', type: 'radio', label: __( 'Level', 'spacenerd-quote-calculator' ), role: 'multiply', defaultOption: 'o_beg', columns: 3, options: [
								O( 'o_beg', __( 'Beginner', 'spacenerd-quote-calculator' ), 1 ),
								O( 'o_mid', __( 'Intermediate', 'spacenerd-quote-calculator' ), 1.1 ),
								O( 'o_exam', __( 'Exam preparation', 'spacenerd-quote-calculator' ), 1.25 )
							] } ),
							F( { id: 'f_lessons', key: 'lessons', type: 'slider', label: __( 'Number of lessons', 'spacenerd-quote-calculator' ), min: 1, max: 40, default: 10, priceMode: 'none', description: __( '10% off from 10 lessons, 15% off from 20.', 'spacenerd-quote-calculator' ) } ),
							F( { id: 'f_cost', key: 'course', type: 'formula', label: __( 'Lessons', 'spacenerd-quote-calculator' ), formula: 'rate * lessons * (lessons >= 20 ? 0.85 : lessons >= 10 ? 0.9 : 1)', format: 'currency' } ),
							F( { id: 'f_format', key: 'format', type: 'radio', label: __( 'Format', 'spacenerd-quote-calculator' ), role: 'multiply', defaultOption: 'o_ind', columns: 3, options: [
								O( 'o_ind', __( 'Individual', 'spacenerd-quote-calculator' ), 1 ),
								O( 'o_grp', __( 'Small group', 'spacenerd-quote-calculator' ), 0.6 ),
								O( 'o_online', __( 'Online', 'spacenerd-quote-calculator' ), 0.9 )
							] } ),
							F( { id: 'f_days', key: 'days', type: 'checkbox', label: __( 'Preferred days', 'spacenerd-quote-calculator' ), step: 's2', role: 'formula', priceSuffix: '', columns: 3, options: [
								O( 'o_mon', __( 'Monday', 'spacenerd-quote-calculator' ), 0 ), O( 'o_tue', __( 'Tuesday', 'spacenerd-quote-calculator' ), 0 ), O( 'o_wed', __( 'Wednesday', 'spacenerd-quote-calculator' ), 0 ),
								O( 'o_thu', __( 'Thursday', 'spacenerd-quote-calculator' ), 0 ), O( 'o_fri', __( 'Friday', 'spacenerd-quote-calculator' ), 0 ), O( 'o_sat', __( 'Saturday', 'spacenerd-quote-calculator' ), 0 )
							] } ),
							F( { id: 'f_start', key: 'start', type: 'date', label: __( 'First lesson', 'spacenerd-quote-calculator' ), step: 's2', width: 'half', required: true, addToTotal: false } ),
							F( { id: 'f_trial', key: 'trial', type: 'toggle', label: __( 'Start with a free trial lesson', 'spacenerd-quote-calculator' ), step: 's2', role: 'formula', price: 0 } )
						]
					};
				}
			},
			{
				id: 'tickets', cat: 'events', icon: 'tickets-alt',
				title: __( 'Tickets', 'spacenerd-quote-calculator' ),
				desc: __( 'Ticket types with quantities, visit date and entry time, guided tour', 'spacenerd-quote-calculator' ),
				build: function () {
					return {
						steps: steps( __( 'Options', 'spacenerd-quote-calculator' ) ),
						calc: {},
						fields: [
							F( { id: 'f_tickets', key: 'tickets', type: 'quantity', label: __( 'Tickets', 'spacenerd-quote-calculator' ), required: true, unitLabel: __( 'ticket', 'spacenerd-quote-calculator' ), maxTotal: 30, options: [
								Q( 'o_adult', __( 'Adult', 'spacenerd-quote-calculator' ), 18 ), Q( 'o_child', __( 'Child (4–12)', 'spacenerd-quote-calculator' ), 9 ), Q( 'o_senior', __( 'Senior', 'spacenerd-quote-calculator' ), 12 ), Q( 'o_under', __( 'Under 4', 'spacenerd-quote-calculator' ), 0, __( 'Free', 'spacenerd-quote-calculator' ) )
							] } ),
							F( { id: 'f_date', key: 'date', type: 'date', label: __( 'Visit date', 'spacenerd-quote-calculator' ), width: 'half', required: true, addToTotal: false, weekendFactor: 1.15 } ),
							F( { id: 'f_slot', key: 'slot', type: 'time', label: __( 'Entry time', 'spacenerd-quote-calculator' ), width: 'half', required: true, timeMode: 'slot', timeStep: 60, dateField: 'date', hours: hours( '10:00', '17:00', [ 0, 1, 2, 3, 4, 5, 6 ] ) } ),
							F( { id: 'f_tour', key: 'tour', type: 'toggle', label: __( 'Guided tour', 'spacenerd-quote-calculator' ), price: 25 } )
						]
					};
				}
			},
			

			

			
			

			/* ================= Medium ================= */
			
			
			
			
			
			{
				id: 'detailing', cat: 'auto', icon: 'art',
				title: __( 'Car detailing', 'spacenerd-quote-calculator' ),
				desc: __( 'Package × car size, extra services', 'spacenerd-quote-calculator' ),
				build: function () {
					return {
						steps: steps( __( 'Options', 'spacenerd-quote-calculator' ) ),
						calc: {},
						fields: [
							F( { id: 'f_size', key: 'car', type: 'radio', label: __( 'Car size', 'spacenerd-quote-calculator' ), role: 'multiply', defaultOption: 'o_sedan', columns: 4, options: [
								O( 'o_small', __( 'Small', 'spacenerd-quote-calculator' ), 1 ), O( 'o_sedan', __( 'Sedan', 'spacenerd-quote-calculator' ), 1.15 ), O( 'o_suv', __( 'SUV', 'spacenerd-quote-calculator' ), 1.35 ), O( 'o_van', __( 'Van', 'spacenerd-quote-calculator' ), 1.6 )
							] } ),
							F( { id: 'f_pkg', key: 'package', type: 'radio', label: __( 'Package', 'spacenerd-quote-calculator' ), required: true, defaultOption: 'o_full', options: [
								O( 'o_ext', __( 'Exterior wash', 'spacenerd-quote-calculator' ), 35 ), O( 'o_full', __( 'Interior and exterior', 'spacenerd-quote-calculator' ), 90 ), O( 'o_det', __( 'Full detailing', 'spacenerd-quote-calculator' ), 220 )
							] } ),
							F( { id: 'f_extras', key: 'extras', type: 'checkbox', label: __( 'Extra services', 'spacenerd-quote-calculator' ), options: [
								O( 'o_cer', __( 'Ceramic coating', 'spacenerd-quote-calculator' ), 350 ), O( 'o_head', __( 'Headlight restoration', 'spacenerd-quote-calculator' ), 60 ), O( 'o_pet', __( 'Pet hair removal', 'spacenerd-quote-calculator' ), 40 ), O( 'o_eng', __( 'Engine bay cleaning', 'spacenerd-quote-calculator' ), 50 )
							] } )
						]
					};
				}
			},
			{
				id: 'translation', cat: 'creative', icon: 'translation',
				title: __( 'Translation', 'spacenerd-quote-calculator' ),
				desc: __( 'Words × rate, language pair, subject, deadline', 'spacenerd-quote-calculator' ),
				build: function () {
					return {
						steps: steps( __( 'Options', 'spacenerd-quote-calculator' ) ),
						calc: { minimum: 30 },
						fields: [
							F( { id: 'f_words', key: 'words', type: 'number', label: __( 'Number of words', 'spacenerd-quote-calculator' ), min: 100, max: 100000, stepSize: 100, default: 1000, priceMode: 'unit', price: 0.09 } ),
							F( { id: 'f_pair', key: 'pair', type: 'radio', label: __( 'Language pair', 'spacenerd-quote-calculator' ), role: 'multiply', defaultOption: 'o_common', options: [
								O( 'o_common', __( 'Common languages', 'spacenerd-quote-calculator' ), 1, __( 'e.g. English, Spanish, German, French', 'spacenerd-quote-calculator' ) ),
								O( 'o_less', __( 'Less common', 'spacenerd-quote-calculator' ), 1.4 ),
								O( 'o_rare', __( 'Rare', 'spacenerd-quote-calculator' ), 1.8 )
							] } ),
							F( { id: 'f_subject', key: 'subject', type: 'radio', label: __( 'Text type', 'spacenerd-quote-calculator' ), role: 'multiply', defaultOption: 'o_gen', options: [
								O( 'o_gen', __( 'General', 'spacenerd-quote-calculator' ), 1 ), O( 'o_tech', __( 'Technical, legal or medical', 'spacenerd-quote-calculator' ), 1.25 )
							] } ),
							F( { id: 'f_cert', key: 'certified', type: 'toggle', label: __( 'Certified (sworn) translation', 'spacenerd-quote-calculator' ), price: 45 } ),
							F( { id: 'f_dead', key: 'deadline', type: 'radio', label: __( 'Deadline', 'spacenerd-quote-calculator' ), role: 'multiply', defaultOption: 'o_std', options: [
								O( 'o_std', __( 'Standard', 'spacenerd-quote-calculator' ), 1 ), O( 'o_exp', __( 'Express, 48 hours', 'spacenerd-quote-calculator' ), 1.5 )
							] } )
						]
					};
				}
			},
			

			/* ================= Advanced ================= */
			
			
			
			
			
			{
				id: 'loan', cat: 'education', icon: 'bank',
				title: __( 'Loan payment', 'spacenerd-quote-calculator' ),
				desc: __( 'Monthly payment and total interest (annuity formula)', 'spacenerd-quote-calculator' ),
				build: function () {
					return {
						steps: steps( __( 'Options', 'spacenerd-quote-calculator' ) ),
						calc: {},
						display: { totalLabel: __( 'Monthly payment', 'spacenerd-quote-calculator' ), summaryTitle: __( 'Your loan', 'spacenerd-quote-calculator' ), ctaText: __( 'Request a consultation', 'spacenerd-quote-calculator' ) },
					form: { title: __( 'Request a consultation', 'spacenerd-quote-calculator' ), buttonText: __( 'Request a consultation', 'spacenerd-quote-calculator' ) },
						fields: [
							F( { id: 'f_amount', key: 'amount', type: 'slider', label: __( 'Loan amount', 'spacenerd-quote-calculator' ), min: 1000, max: 500000, stepSize: 1000, default: 20000, unit: '¤', priceMode: 'none' } ),
							F( { id: 'f_rate', key: 'rate', type: 'number', label: __( 'Interest rate per year', 'spacenerd-quote-calculator' ), width: 'half', min: 0, max: 30, stepSize: 0.1, default: 6.5, unit: '%', priceMode: 'none' } ),
							F( { id: 'f_years', key: 'years', type: 'slider', label: __( 'Term', 'spacenerd-quote-calculator' ), min: 1, max: 30, default: 5, unit: __( 'years', 'spacenerd-quote-calculator' ), priceMode: 'none' } ),
							F( { id: 'f_pay', key: 'payment', type: 'formula', label: __( 'Monthly payment', 'spacenerd-quote-calculator' ), formula: 'rate > 0 ? amount * (rate / 1200) / (1 - (1 + rate / 1200) ^ (-(years * 12))) : amount / (years * 12)', format: 'currency', showInSummary: false } ),
							F( { id: 'f_int', key: 'interest', type: 'formula', label: __( 'Total interest', 'spacenerd-quote-calculator' ), formula: 'payment * years * 12 - amount', format: 'currency', addToTotal: false } )
						]
					};
				}
			}
		];
	};
} )( window.wp );
