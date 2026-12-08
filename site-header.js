// Shared header for every page of the buyer site: one source, so the landing page and the install guide always match.
(function () {
  // Cloudflare may serve the guide as /huong-dan or /huong-dan.html: accept both.
  var onGuide = function () { return window.__tnGuide === true || /^\/huong-dan(\.html)?\/?$/.test(location.pathname); };
  var onManual = function () { return /^\/su-dung(\.html)?\/?$/.test(location.pathname); };
  var onVersions = function () { return /^\/phien-ban(\.html)?\/?$/.test(location.pathname); };
  // [address, label on wide screens, short label on phones]. The order is used by sync() below.
  var links = [
    ['/', 'Giới thiệu', ''],
    ['/#tinh-nang', 'Tính năng', 'Tính năng'],
    ['/#bang-gia', 'Mua key', 'Mua key'],
    ['/huong-dan.html', 'Hướng dẫn cài đặt', 'Cài đặt'],
    ['/su-dung.html', 'Cách dùng', 'Cách dùng'],
    ['/phien-ban.html', 'Lịch sử phiên bản', 'Phiên bản']
  ];
  // Contact links shown in the bar at the bottom of phone screens (same addresses as the contact panel in index.html).
  var TRIAL_URL = '/#dung-thu';
  var ZALO_URL = 'https://zaloapp.com/qr/p/zqr8n3w6dsn1';
  var FACEBOOK_URL = 'https://www.facebook.com/auto.tien.nghich.online';
  var css = document.createElement('style');
  css.textContent =
    '#tn-site-header{position:sticky;top:0;z-index:50;background:rgba(17,17,27,.92);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:1px solid #313244;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '#tn-site-header .in{max-width:1080px;margin:0 auto;padding:8px 16px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}' +
    '#tn-site-header .brand{font-weight:800;font-size:17px;color:#cdd6f4;text-decoration:none;margin-right:auto;padding:8px 4px;display:flex;align-items:center;gap:8px}' +
    '#tn-site-header .brand i{font-style:normal;background:linear-gradient(135deg,#cba6f7,#89b4fa);-webkit-background-clip:text;background-clip:text;color:transparent}' +
    '#tn-site-header nav{display:flex;gap:2px;flex-wrap:wrap}' +
    '#tn-site-header nav a{color:#bac2de;text-decoration:none;padding:10px 12px;border-radius:8px;min-height:40px;display:inline-flex;align-items:center}' +
    '#tn-site-header nav a:hover,#tn-site-header nav a:focus{background:#27273a;color:#fff}' +
    '#tn-site-header nav a.on{color:#cba6f7;font-weight:700}' +
    '#tn-site-header nav .s{display:none}' +
    '#tn-contact-bar{display:none}' +
    '@media(max-width:560px){#tn-site-header .in{padding:6px 10px}#tn-site-header nav{width:100%;flex-wrap:nowrap}#tn-site-header nav a{flex:1 1 auto;justify-content:center;white-space:nowrap;padding:9px 4px;font-size:14px}#tn-site-header nav a.home{display:none}#tn-site-header nav .l{display:none}#tn-site-header nav .s{display:inline}}' +
    '@media(max-width:380px){#tn-site-header .in{padding:6px}#tn-site-header nav{gap:0}#tn-site-header nav a{padding:9px 2px;font-size:13px}}' +
    '@media(max-width:640px){#tn-contact-bar{position:fixed;left:0;right:0;bottom:0;z-index:60;display:flex;gap:8px;padding:8px 12px calc(8px + env(safe-area-inset-bottom));background:rgba(17,17,27,.96);border-top:1px solid #313244;font:700 15px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '#tn-contact-bar a{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:12px;text-decoration:none;padding:0 14px;color:#cdd6f4;border:1px solid #45475a}' +
    '#tn-contact-bar a.main{flex:1;background:linear-gradient(120deg,#cba6f7,#89b4fa);color:#11111b;border-color:transparent}' +
    'body{padding-bottom:calc(64px + env(safe-area-inset-bottom))}}';
  document.head.appendChild(css);
  var h = document.createElement('header'); h.id = 'tn-site-header';
  var inner = document.createElement('div'); inner.className = 'in';
  var brand = document.createElement('a'); brand.className = 'brand'; brand.href = '/';
  var ic = document.createElement('span'); ic.textContent = '⚡';
  var nm = document.createElement('i'); nm.textContent = 'Auto Tiên Nghịch';
  brand.append(ic, nm);
  var nav = document.createElement('nav'); nav.setAttribute('aria-label', 'Menu');
  links.forEach(function (l) {
    var a = document.createElement('a'); a.href = l[0];
    var long = document.createElement('span'); long.className = 'l'; long.textContent = l[1];
    var short = document.createElement('span'); short.className = 's'; short.textContent = l[2];
    if (!l[2]) a.setAttribute('data-home', '1');   // on phones the brand name is the home link
    a.append(long, short); nav.appendChild(a);
  });
  inner.append(brand, nav); h.appendChild(inner);
  document.body.insertBefore(h, document.body.firstChild);
  var bar = document.createElement('div'); bar.id = 'tn-contact-bar';
  // The trial button goes to the steps on the landing page first: the bot itself does not say what to send.
  [[TRIAL_URL, '🧪 Dùng thử', 'main'], [ZALO_URL, 'Zalo', ''], [FACEBOOK_URL, 'Facebook', '']].forEach(function (c) {
    var a = document.createElement('a'); a.href = c[0]; a.textContent = c[1]; a.className = c[2];
    if (c[0] !== TRIAL_URL) { a.target = '_blank'; a.rel = 'noopener'; }
    bar.appendChild(a);
  });
  document.body.appendChild(bar);
  // Highlight: the guide page, or on the landing page the section that is currently at the top (scroll spy).
  var anchors = nav.querySelectorAll('a');
  function sync() {
    var idx = 0;
    if (/^\/(hoan-tien|rieng-tu)(\.html)?\/?$/.test(location.pathname)) idx = -1;
    else if (/^\/mua-goi(\.html)?\/?$/.test(location.pathname)) idx = 2;
    else if (onGuide()) idx = 3;
    else if (onManual()) idx = 4;
    else if (onVersions()) idx = 5;
    else {
      var f = document.getElementById('tinh-nang'), b = document.getElementById('bang-gia');
      var y = window.pageYOffset + 140;
      var top = function (el) { return el ? el.getBoundingClientRect().top + window.pageYOffset : Infinity; };
      var ft = top(f), bt = top(b);
      if (y >= ft && (ft > bt || y < bt)) idx = 1;           // the section that started last wins, whatever their order on the page
      else if (y >= bt) idx = 2;
    }
    for (var i = 0; i < anchors.length; i++) anchors[i].className = (anchors[i].getAttribute('data-home') ? 'home ' : '') + (i === idx ? 'on' : '');
  }
  window.tnNavSync = sync;
  // A link to a folded answer (#id on a <details>, e.g. from the AI assistant) opens it.
  function unfold() {
    var t = document.getElementById(location.hash.slice(1));
    var d = t && t.closest('details');
    if (d && !d.open) { d.open = true; t.scrollIntoView(); }
  }
  window.addEventListener('hashchange', unfold);
  document.addEventListener('DOMContentLoaded', unfold);   // this script runs before the page below it exists
  unfold();
  // AI assistant on every page. ?chat=gemma tries the second model; the choice lasts for this browser tab.
  try {
    var m = /[?&]chat=(\w+)/.exec(location.search);
    if (m) sessionStorage.setItem('tn-chat', m[1]);
  } catch (e) {}
  var chat = document.createElement('script'); chat.src = '/chat-widget.js'; document.body.appendChild(chat);
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('hashchange', sync);
  window.addEventListener('load', sync);
  sync();
})();
