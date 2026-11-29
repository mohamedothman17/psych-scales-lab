/* Consent for visit measurement on OSOM's introduction pages only (never inside the app, never on pages about
   children's or case data; those pages do not load this file). HubSpot's tracking code is added only after the
   visitor presses "Accept". The choice is kept in this browser and can be changed from "Cookie settings". */
(function () {
  'use strict';
  var HUB = '149886102';
  var LOADER = 'https://js-eu1.hs-scripts.com/' + HUB + '.js';
  var KEY = 'osom-consent', VERSION = 1;
  var HOSTS = ['osom.site', 'www.osom.site', 'localhost', '127.0.0.1'];
  var HS_COOKIES = ['__hstc', 'hubspotutk', '__hssc', '__hssrc', 'messagesUtk'];
  var en = document.documentElement.lang === 'en';
  var TXT = en ? {
    h: 'Visit measurement on this page',
    p: 'With your permission, HubSpot counts visits to these introduction pages (pages viewed, where you came from, device type) and stores the data in the EU. It never runs inside the platform or on pages with psychological or children’s data.',
    yes: 'Accept', no: 'Decline', more: 'Read more'
  } : {
    h: 'قياس الزيارات في هذه الصفحة',
    p: 'بإذنك تعدّ أداة HubSpot زيارات هذه الصفحات التعريفية (الصفحات، ومصدر الزيارة، ونوع الجهاز)، وتحفظها في الاتحاد الأوروبي. ولا تعمل أبدًا داخل المنصة ولا في صفحات فيها بيانات نفسية أو بيانات أطفال.',
    yes: 'أوافق', no: 'لا أوافق', more: 'اقرأ المزيد'
  };

  function read() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && v.v === VERSION ? v : null; } catch (e) { return null; }
  }
  function write(ok) {
    var d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
    try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, hubspot: !!ok, at: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) })); } catch (e) {}
  }
  function allowedHost() { return HOSTS.indexOf(location.hostname) > -1; }
  function load() {
    if (!allowedHost() || document.getElementById('hs-script-loader')) return;
    var s = document.createElement('script');
    s.id = 'hs-script-loader'; s.async = true; s.defer = true; s.src = LOADER;
    document.head.appendChild(s);
  }
  function forget() {
    try { if (window._hsp && window._hsp.push) window._hsp.push(['revokeCookieConsent']); } catch (e) {}
    var host = location.hostname, domains = ['', host, '.' + host.replace(/^www\./, '')];
    HS_COOKIES.forEach(function (name) {
      domains.forEach(function (dm) { document.cookie = name + '=; Max-Age=0; path=/' + (dm ? '; domain=' + dm : ''); });
    });
  }

  var bar = null;
  function close() { if (bar) { bar.remove(); bar = null; } }
  function show() {
    if (bar) return;
    var more = document.querySelector('link[rel="privacy-policy"]');
    bar = document.createElement('section');
    bar.className = 'cb'; bar.setAttribute('aria-labelledby', 'cb-h'); bar.setAttribute('role', 'region');
    var h = document.createElement('h2'); h.id = 'cb-h'; h.textContent = TXT.h;
    var p = document.createElement('p'); p.textContent = TXT.p + ' ';
    if (more) { var a = document.createElement('a'); a.href = more.getAttribute('href'); a.textContent = TXT.more; p.appendChild(a); }
    var row = document.createElement('div'); row.className = 'row';
    function btn(label, ok) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = label;
      b.setAttribute('data-consent', ok ? 'yes' : 'no');
      b.addEventListener('click', function () {
        var before = read();
        write(ok); close();
        if (ok) load(); else if (before && before.hubspot) forget();
        var o = document.querySelector('[data-consent-open]'); if (o) o.focus();
      });
      return b;
    }
    row.appendChild(btn(TXT.yes, true)); row.appendChild(btn(TXT.no, false));
    bar.appendChild(h); bar.appendChild(p); bar.appendChild(row);
    document.body.appendChild(bar);
  }

  function start() {
    var c = read();
    if (c && c.hubspot) load();
    else if (!c && navigator.globalPrivacyControl !== true) show();
    Array.prototype.forEach.call(document.querySelectorAll('[data-consent-open]'), function (b) {
      b.hidden = false;
      b.addEventListener('click', function () { show(); var first = bar && bar.querySelector('button'); if (first) first.focus(); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
