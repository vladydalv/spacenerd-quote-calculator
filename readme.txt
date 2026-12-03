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

= Build any calculator =

* **16 field types:** sliders, choices, image options, quantities, dates, time slots, addresses and calculated values
* **Any price model:** per unit, fixed, price tiers, “from” prices, minimum order, tax and rounding
* **Prices by date:** seasons, weekends and rush orders change the price automatically
* **Formulas** with conditions and functions, for anything the presets don't cover
* **Multi-step forms** with a progress bar
* **9 ready-made templates:** hourly service, packages, bulk orders, delivery, tickets, lessons, car detailing, translation, loans

= Looks right on any site =

* 6 design styles and 5 layouts, colors from your theme palette
* A live estimate, line by line, that stays in view
* Add it with a block or a shortcode; your theme's CSS can't break it
* Multilingual sites: works with Polylang and WPML
* Fast: no jQuery, files load only where a calculator is shown

= Get requests, not just numbers =

* Every request saved in WordPress with the full estimate, statuses and notes
* Emails to you and an estimate copy to the customer
* WhatsApp button with the estimate in the message
* Spam protection: honeypot, rate limit, Turnstile or hCaptcha
* The total is recalculated on the server, so it can't be faked
* Privacy tools: data export, erasure and automatic clean-up

[Live demos](https://www.spacenerd.space/demos/) · [Docs](https://www.spacenerd.space/docs/)

= Pro =

Everything in the free version, plus:

* **Show only what matters:** fields and whole steps appear or hide depending on the visitor's answers
* **Repeat a block of fields:** several rooms, guests or items, each priced on its own and added up
* **Date ranges and file uploads:** check-in and check-out, photos, plans
* **Online payment, full or a deposit:** through your Stripe or PayPal account, or through WooCommerce — if WooCommerce is installed, the payment goes through its checkout with the payment methods your shop already has
* **PDF estimate:** the visitor downloads it, you get it attached to the email
* **Reply from WordPress:** send the customer your final price, the PDF and a “Pay online” link
* **Promo codes:** percent or fixed discount, with an end date and a usage limit
* **Calendar:** busy days from Google, Apple or Outlook (iCal link) close the same dates in the calculator; your requests show up in your calendar app
* **Send requests to other apps:** every new request goes as JSON to a webhook address — Zapier, Make, n8n or your CRM
* **Statistics:** how many visitors saw the calculator, started, reached the form and sent a request; events for Google Analytics and Tag Manager
* **16 more templates** (25 in total)
* **Translated into 16 languages:** Czech, Danish, Dutch, Finnish, French, German, Italian, Norwegian, Polish, Portuguese (Portugal and Brazil), Romanian, Spanish, Swedish, Turkish and Ukrainian

[Compare Free and Pro](https://www.spacenerd.space/#compare) · [Pro demos](https://www.spacenerd.space/pro-demos/)

== Installation ==

1. Install and activate the plugin.
2. Go to Quote Calculator → Add New Calculator, pick a template and publish.
3. Add the “Quote Calculator” block to a page, or use the shortcode shown next to the calculator.

== Frequently Asked Questions ==

= Is it free? =

Yes. The free version has no limits on calculators, fields or requests. Pro adds online payment, conditional logic, PDF estimates and more.

= Do I need WooCommerce? =

No. The plugin works on its own. WooCommerce is only one of the payment options in Pro.

= Does it work with my theme and page builder? =

Yes. Add the “Quote Calculator” block, or paste the shortcode anywhere shortcodes work. Your theme's CSS can't break the calculator, so it looks the same on any site.

= Can customers pay online? =

In Pro: the full amount or a deposit, through Stripe, PayPal or WooCommerce. In the free version visitors send a request with the estimate, and you reply with your terms.

= Where do requests go? =

They are saved in your WordPress dashboard with the full estimate, a status and notes. You get an email, and the customer can get a copy of the estimate.

= Can I change the design? =

Yes: 6 styles, 5 layouts, colors from your theme palette, radius and spacing. Each calculator can also have its own CSS.

= Which currencies are supported? =

35 currencies. The symbol position and number format can be changed for each calculator.

= Does it work on a multilingual site? =

Yes, with Polylang and WPML: one calculator per language, and the right one is shown automatically.

= Can visitors change the total? =

No. The total is recalculated on the server.

= What about privacy? =

The request form has a consent checkbox with a link to your privacy policy. Personal data can be exported or erased with the WordPress privacy tools, and old requests can be deleted automatically.

== Troubleshooting ==

= The calculator does not send requests =

A security plugin may block the WordPress REST API for visitors. Allow the `snqc/v1` routes.

= Emails do not arrive =

Most hosts need an SMTP plugin and a sender address on your own domain. Check with “Send me a test” in Form & email.

== Formulas ==

Every field has a short name you can use in formulas; `subtotal` is the sum of all priced fields.

Example: `subtotal * urgency + (area > 100 ? 50 : 0)`

== Developers ==

Hooks: `snqc_submitted`, `snqc_currencies`, `snqc_units`, `snqc_rate_limit`, `snqc_front_css`, `snqc_calculator_css`. DOM events on the calculator: `snqc:view`, `snqc:start`, `snqc:form`, `snqc:submitted`, `snqc:whatsapp`.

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
