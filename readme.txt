=== Spacenerd Quote Calculator ===
Contributors: wpspacenerd
Tags: calculator, cost calculator, price calculator, estimate, quote
Requires at least: 6.5
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.0.8
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Price calculators and quote forms for any service. Live total, step-by-step forms, requests straight to WordPress.

== Description ==

Show your prices right on the page. Visitors pick options, see the total change instantly and send you a request with the full estimate.

https://youtu.be/hpJ1TfwD440

= Why Quote Calculator =

* **Any service, any price.** Per unit, price tiers, formulas, seasons, weekends and rush orders.
* **Looks good out of the box.** 6 styles and 5 layouts, colors from your theme.
* **Ready in minutes.** 9 templates: hourly service, packages, delivery, tickets, lessons and more.
* **Live total.** The estimate updates with every choice, line by line.
* **Requests in WordPress.** Each one with the full estimate, statuses and notes, plus emails to you and the customer.
* **Fits your site.** Block or shortcode, Polylang and WPML, no jQuery, spam protection.

[Live demos](https://www.spacenerd.space/demos/) · [Docs](https://www.spacenerd.space/docs/)

= Pro =

* Conditional logic for fields and steps
* Repeatable groups, date ranges and file uploads
* Online payment or deposit: Stripe, PayPal, WooCommerce
* PDF estimates and replies with a price
* Promo codes, calendar sync, webhooks and statistics
* 25 templates, translated into 16 languages

[Compare Free and Pro](https://www.spacenerd.space/#compare) · [Pro demos](https://www.spacenerd.space/pro-demos/)

== Installation ==

1. Install and activate the plugin.
2. Go to Quote Calculator → Add New Calculator, pick a template and publish.
3. Add the “Quote Calculator” block to a page, or use the shortcode shown next to the calculator.

== Frequently Asked Questions ==

= The calculator does not send requests =

A security plugin may block the WordPress REST API for visitors. Allow the `snqc/v1` routes.

= Emails do not arrive =

Most hosts need an SMTP plugin and a sender address on your own domain. Check with “Send me a test” in Form & email.

= Can visitors change the total? =

No. The total is recalculated on the server.


== External services ==

The plugin contacts these services only when you turn the related feature on.

= Cloudflare Turnstile =

Optional spam check. The form loads a script from `challenges.cloudflare.com`; the server sends the check token and the visitor's IP to Cloudflare. [Terms](https://www.cloudflare.com/website-terms/) · [Privacy](https://www.cloudflare.com/privacypolicy/)

= hCaptcha =

Optional spam check. The form loads a script from `js.hcaptcha.com`; the server sends the check token and the visitor's IP to `api.hcaptcha.com`. [Terms](https://www.hcaptcha.com/terms) · [Privacy](https://www.hcaptcha.com/privacy)

= WhatsApp =

Optional button. Nothing is sent in the background; pressing it opens a `wa.me` link with the estimate. [Terms](https://www.whatsapp.com/legal/terms-of-service) · [Privacy](https://www.whatsapp.com/legal/privacy-policy)

= Freemius =

Pro licenses, updates and the optional opt-in after activation. Only with “Allow & Continue” the site sends your name and email, site address and title, WordPress, PHP and plugin versions, language, plugin status and the list of plugins and themes to `api.freemius.com`; with “Skip”, nothing. Activating a Pro license sends the key and site address. [Terms](https://freemius.com/terms/) · [Privacy](https://freemius.com/privacy/)

== Credits ==

* [Manrope](https://fonts.google.com/specimen/Manrope) font — SIL Open Font License, see `assets/fonts/Manrope-OFL.txt`. Shipped with the plugin.
* Cloudflare and hCaptcha logos are trademarks of their owners, shown only to identify those services.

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
* A short overview of Pro in the builder sidebar and under the templates.

= 1.0.6 =
* A request for a review once the plugin is in use; it can be postponed or turned off.
