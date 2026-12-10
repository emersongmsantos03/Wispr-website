/* ============================================================
   WISPR — tracking.js
   Ad tracking for the Marketplace pages: sellers (marketplace.html,
   marketplace-thanks.html) and buyers (marketplace-buyers.html,
   marketplace-buyers-thanks.html).

   1. ATTRIBUTION: always on. Reads utm_* and ad click IDs from
      the URL, keeps them for the visit, and puts them in the
      form's hidden fields so each lead email says which ad,
      campaign and keyword it came from.
   2. AD PLATFORMS: off until an ID is filled in below.
      Each page sends a page view; the thank-you page sends a
      lead conversion, once per form submission.
   ============================================================ */

var WISPR_TRACKING = {
  metaPixelId: '',        // Meta (Facebook/Instagram) Pixel ID, e.g. '123456789012345'
  ga4Id: '',              // Google Analytics 4 measurement ID, e.g. 'G-XXXXXXXXXX'
  googleAdsId: '',        // Google Ads conversion ID, e.g. 'AW-123456789'
  googleAdsLeadLabel: ''  // Google Ads conversion label for the lead, e.g. 'AbCdEfGhIj'
};

(function () {
  'use strict';

  var cfg = WISPR_TRACKING;
  var ATTR_KEY = 'rumr_attribution';
  var LEAD_KEY = 'rumr_lead_pending';
  var PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
                'gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid'];

  function store(key, value) {
    try { window.sessionStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }
  function read(key) {
    try { return window.sessionStorage.getItem(key); } catch (e) { return null; }
  }
  function remove(key) {
    try { window.sessionStorage.removeItem(key); } catch (e) { /* private mode */ }
  }

  /* ── 1. Attribution ─────────────────────────────────────── */
  var attribution = {};
  try { attribution = JSON.parse(read(ATTR_KEY)) || {}; } catch (e) { attribution = {}; }

  var query = new URLSearchParams(window.location.search);
  var fromAd = PARAMS.some(function (p) { return query.get(p); });

  if (fromAd) {
    /* A new ad click replaces the earlier campaign values. */
    PARAMS.forEach(function (p) { attribution[p] = query.get(p) || ''; });
  }
  if (!attribution.landing_page) {
    attribution.landing_page = window.location.href;
    attribution.referrer = document.referrer || '';
  }
  store(ATTR_KEY, JSON.stringify(attribution));

  function fillForms() {
    document.querySelectorAll('input[data-attribution]').forEach(function (input) {
      var value = attribution[input.name] || '';
      input.value = value;
      /* Empty fields are not sent, so the lead email lists only what is known. */
      input.disabled = !value;
    });
  }

  /* The form marks a submission here, so only a real one counts as a lead. */
  window.wisprMarkLead = function () { store(LEAD_KEY, '1'); };

  /* ── 2. Ad platforms ────────────────────────────────────── */
  function loadScript(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  if (cfg.metaPixelId) {
    /* Meta Pixel base code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
      n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', cfg.metaPixelId);
    window.fbq('track', 'PageView');
  }

  var googleId = cfg.ga4Id || cfg.googleAdsId;
  if (googleId) {
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(googleId));
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    if (cfg.ga4Id) window.gtag('config', cfg.ga4Id);
    if (cfg.googleAdsId) window.gtag('config', cfg.googleAdsId);
  }

  /* Thank-you page: one lead conversion per submission (not on refresh or a direct visit). */
  var isThanksPage = document.documentElement.hasAttribute('data-lead-conversion');
  if (isThanksPage && read(LEAD_KEY) === '1') {
    remove(LEAD_KEY);
    if (window.fbq) window.fbq('track', 'Lead');
    if (window.gtag) {
      /* data-lead-conversion="buyer" marks the buyer form; the seller page leaves it empty. */
      var formName = document.documentElement.getAttribute('data-lead-conversion') || 'rumr';
      if (cfg.ga4Id) window.gtag('event', 'generate_lead', { form: formName });
      if (cfg.googleAdsId && cfg.googleAdsLeadLabel) {
        window.gtag('event', 'conversion', { send_to: cfg.googleAdsId + '/' + cfg.googleAdsLeadLabel });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fillForms);
  } else {
    fillForms();
  }
})();
