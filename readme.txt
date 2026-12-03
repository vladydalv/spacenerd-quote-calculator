=== Spacenerd Quote Calculator ===
Contributors: wpspacenerd
Tags: calculator, cost calculator, price calculator, estimate, quote
Requires at least: 6.5
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.0.8
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Cost calculator builder: price formulas, step-by-step forms, a live estimate and requests by email.

== Description ==

Build price calculators for services: cleaning, renovation, printing, rentals, events and more. Visitors see the estimate update as they choose options and send a request with it.

https://youtu.be/hpJ1TfwD440

= Features =

* 16 field types: slider, number, single/multiple choice, dropdown, image choice, options with quantities, switch, date, time of day, text, long text, address, calculated value, fixed amount, heading
* Pricing: per unit, fixed, price tiers, option prices; “from” prices and “to be confirmed” options; a minimum that refuses smaller orders or counts the minimum; a small-order fee
* Prices by date: seasons, weekends and short notice change the price of a date
* Time of day: a typed time or time slots, opening hours per weekday, linked to a date and a duration
* Formulas with variables, comparisons, conditions and functions (min, max, round, ceil, floor, abs, sqrt, if)
* Multi-step forms with progress
* Live estimate summary with line-by-line breakdown
* Minimum order amount, rounding, tax (added or included), price range ±%
* Request form with your own fields (text, long text, dropdown, checkbox), consent checkbox with a link to your privacy policy, optional thank-you page
* Requests in the dashboard with statuses, internal notes and history, search by name, email or phone
* Choose which user roles can see requests; optionally hide part of emails and phone numbers in the list
* Editable emails: subjects, texts, logo, sender, and a “send me a test” button
* Email to admin and an estimate copy to the customer
* Date limits: earliest / latest day, closed weekdays, unavailable dates — unavailable days cannot be picked in the calendar
* "?" tooltips next to fields
* Privacy: personal data export and erasure (Tools), automatic deletion of old requests, suggested privacy policy text
* Uninstall keeps data by default; one switch removes everything
* Answers kept in the visitor's browser for 30 days (optional, never contact details)
* WhatsApp button with the estimate in the message
* Spam protection: honeypot, rate limit, optional Cloudflare Turnstile or hCaptcha
* Custom CSS per calculator (the calculator is isolated from the theme)
* Undo / redo and step duplication in the builder
* Polylang, WPML and Polylang-compatible plugins: one calculator per language, shown automatically
* Totals are recalculated on the server — they can't be faked
* Block “Quote Calculator” with live preview, plus shortcode [snqc id="123"]
* Six ready-made styles (Classic, Minimal, Soft, Fresh, Bold, Midnight), each fully adjustable: colors from your theme palette, radius and spacing; fonts inherited from the theme
* Five layouts: estimate on the right, on the left, below, a split card or a centered column
* 9 ready-made templates, import/export as JSON
* No jQuery on the frontend, assets load only where a calculator is shown

= Spacenerd Quote Calculator Pro =

Everything above, plus ([compare Free and Pro](https://www.spacenerd.space/#compare)):

* Conditional logic: show or hide fields and whole steps by rules (all / any)
* Date range field (nights or days, prices for every day of a stay, minimum and maximum stay), file upload field and repeatable groups (rooms, guests, windows… each with its own fields and subtotal)
* Online payment of the full amount or a deposit, without a shop plugin: Stripe (cards, Apple Pay, Google Pay and local methods you turn on in Stripe, such as Bizum, iDEAL or Bancontact) or PayPal; or any payment method of your shop through WooCommerce
* Promo codes: a percentage or an amount off, with a last day and a number of uses, checked on the server
* PDF estimate with logo, company details and footer, downloadable from the calculator and attached to emails
* Reply to the customer from the request: message, quote price, the estimate, the PDF and a “Pay online” button
* Calendars (Google, Apple, Outlook, booking sites) through iCal: busy days close the same days in a date field; requests with dates as a private calendar feed; an “Add to calendar” file for the customer
* Webhook for Zapier, Make, n8n or a CRM, with optional HMAC signature
* Statistics: views → started → reached the form → requests, paid amounts, conversion, a chart over time, per calculator; a dashboard widget
* Google Analytics 4 / Tag Manager events for every step of the funnel, with value and currency
* Export requests as Excel, CSV or JSON
* 25 ready-made templates

== Installation ==

1. Install and activate the plugin.
2. Go to Quote Calculator → Add New Calculator, pick a template or add fields, and publish.
3. Add the “Quote Calculator” block to a page, or use the shortcode shown next to the calculator.

== Frequently Asked Questions ==

= The calculator does not send requests =

Requests are sent through the WordPress REST API. Security plugins or server rules that block the REST API for logged-out visitors will also block the calculator: allow the `snqc/v1` routes.

= Emails do not arrive =

The plugin sends email through WordPress. Most hosts need an SMTP plugin and a sender address on your own domain. Use “Send me a test” in Form & email to check.


= Is the total safe from tampering? =

Yes. The total, and the amount to pay, are recalculated on the server from the saved calculator.

== Formulas ==

Every field with a value has a variable name. Numbers and sliders give their value, choices give the price of the selected option(s), switches give 1 or 0, a time of day gives minutes since midnight. In the total formula `subtotal` is the sum of all fields added to the total.

Some fields add more names: options with quantities give `key` (units chosen), `key_total` (their price) and `key_<option>` (units of one option); a date with prices by date gives `key_factor`.


Example: `subtotal * urgency + (area > 100 ? 50 : 0)`

== Developers ==

* Action `snqc_submitted( $entry_id, $calc_id, $contact, $summary, $result )`
* Filters `snqc_currencies`, `snqc_units`, `snqc_builder_config`
* Filter `snqc_rate_limit` (requests per hour per IP, default 10)
* Filters `snqc_front_css( $css )` (stylesheet of every calculator) and `snqc_calculator_css( $css, $config )` (own CSS of one calculator), both injected inside the calculator's shadow root
* Filter `snqc_translated_id( $translated_id, $original_id )`
* Filter `snqc_client_ip`
* DOM events on the calculator element: `snqc:view`, `snqc:start`, `snqc:form`, `snqc:submitted`, `snqc:whatsapp` (detail: id, calculator, number, total, currency)


== External services ==

The plugin connects to the services below only when you turn the related feature on. Nothing is sent to them otherwise.


= Cloudflare Turnstile =

Used when you choose Turnstile as the extra spam check. The visitor's browser loads a script from `challenges.cloudflare.com` when the request form is shown, and on sending the site's server sends the check token and the visitor's IP address to Cloudflare for verification.
[Terms](https://www.cloudflare.com/website-terms/) · [Privacy policy](https://www.cloudflare.com/privacypolicy/)

= hCaptcha =

Used when you choose hCaptcha as the extra spam check. The visitor's browser loads a script from `js.hcaptcha.com` when the request form is shown, and on sending the site's server sends the check token and the visitor's IP address to `api.hcaptcha.com` for verification.
[Terms](https://www.hcaptcha.com/terms) · [Privacy policy](https://www.hcaptcha.com/privacy)

= WhatsApp =

Used when you turn on the WhatsApp button. Nothing is sent in the background: when a visitor presses the button, a `wa.me` link opens WhatsApp with a message containing the chosen options and the estimate.
[Terms](https://www.whatsapp.com/legal/terms-of-service) · [Privacy policy](https://www.whatsapp.com/legal/privacy-policy)


= Freemius =

Used for the license of Spacenerd Quote Calculator Pro and its updates, and for the opt-in shown after activation. Only if you choose “Allow & Continue”, the site sends to Freemius (`api.freemius.com`) your name and email, the site address and title, the WordPress, PHP, plugin and SDK versions, the site language, whether the plugin is active or uninstalled, and the names and versions of your plugins and themes; with “Skip”, nothing is sent. Activating a Pro license sends the license key and the site address. You can opt out later on the plugin's Account page.
[Terms](https://freemius.com/terms/) · [Privacy policy](https://freemius.com/privacy/)

== Credits ==

* [Manrope](https://fonts.google.com/specimen/Manrope) font for headings in the admin screens — SIL Open Font License, see `assets/fonts/Manrope-OFL.txt`. The font files ship with the plugin; nothing is loaded from other sites.
* The Cloudflare and hCaptcha logos on the Connections screen are trademarks of their owners and are shown only to identify those services.


== Screenshots ==

1. One builder for any service: cleaning, repairs, car care, lessons or your own.
2. Six ready-made styles; colors come from your theme palette.
3. The no-code builder: steps, fields, formulas and date pricing.
4. Nine ready-made templates by business type.
5. Every request arrives with the full estimate, line by line.
6. Calculators look right on desktop and mobile.

== Changelog ==

= 1.0.8 =
* Pro links lead to the Free and Pro comparison.

= 1.0.7 =
* What Pro adds, shown without a Pro license: a box in the calculator sidebar, a “Pro features” link in the plugins list and a card under the templates. The pricing menu item is now called “Go Pro”.

= 1.0.6 =
* A short request for a review on WordPress.org, shown once the plugin is in use; it can be postponed once or turned off.
* A link to Pro pricing in the description.

= 1.0.5 =
* New name: Spacenerd Quote Calculator (formerly Calcurama).

= 1.0.4 =
* Translations come from translate.wordpress.org.

= 1.0.3 =
* Code clean-up for the WordPress.org review: translator notes, escaping notes, prefixed names.

= 1.0.2 =
* Request form: rejected attempts now count toward a limit per visitor, so a script cannot keep the server busy with invalid requests.

= 1.0.1 =
* Requests list: a long title no longer overlaps the View and Trash links.
* Neutral phone number examples.

= 1.0.0 =
* First release.
