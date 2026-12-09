// Shared header for every page of the buyer site: one source, so the landing page and the install guide always match.
(function () {
  // Cloudflare may serve the guide as /huong-dan or /huong-dan.html: accept both.
  var onGuide = function () { return window.__tnGuide === true || /^\/huong-dan(\.html)?\/?$/.test(location.pathname); };
  var onManual = function () { return /^\/su-dung(\.html)?\/?$/.test(location.pathname); };
  var onVersions = function () { return /^\/phien-ban(\.html)?\/?$/.test(location.pathname); };
  // [address, label]. The order is used by sync() below; the same list feeds the wide-screen nav and the phone drawer.
  var links = [
    ['/', 'Giới thiệu'],
    ['/#tinh-nang', 'Tính năng'],
    ['/#bang-gia', 'Mua key'],
    ['/huong-dan.html', 'Hướng dẫn cài đặt'],
    ['/su-dung.html', 'Cách dùng'],
    ['/phien-ban.html', 'Lịch sử phiên bản'],
    ['/mua-goi.html#invite', '🎁 Mời bạn']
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
    '#tn-burger,#tn-drawer,#tn-scrim{display:none}' +
    '#tn-contact-bar{display:none}' +
    // The drawer and scrim live outside the header: the header's z-index/backdrop-filter would trap a fixed child under the chat button.
    '@media(max-width:1024px){#tn-site-header .in{padding:6px 10px;flex-wrap:nowrap}#tn-site-header nav{display:none}' +
    '#tn-burger{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin-right:2px;border:1px solid #45475a;border-radius:10px;background:#1e1e2e;color:#cdd6f4;font:22px/1 system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#tn-burger:focus-visible,#tn-drawer a:focus-visible,#tn-drawer button:focus-visible{outline:2px solid #cba6f7;outline-offset:2px}' +
    '#tn-site-header .brand{order:1;margin-right:0}' +
    '#tn-scrim{display:block;position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.55);opacity:0;visibility:hidden;transition:opacity .2s,visibility 0s .2s}' +
    '#tn-drawer{display:flex;flex-direction:column;position:fixed;top:0;bottom:0;left:0;z-index:100;width:min(82vw,300px);padding:10px 10px calc(10px + env(safe-area-inset-bottom));background:#181825;border-right:1px solid #313244;box-shadow:8px 0 30px rgba(0,0,0,.5);font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;transform:translateX(-102%);visibility:hidden;transition:transform .22s ease,visibility 0s .22s;overflow-y:auto;overscroll-behavior:contain}' +
    '#tn-drawer .top{display:flex;align-items:center;justify-content:space-between;padding:4px 4px 10px;font-weight:800;color:#cdd6f4}' +
    '#tn-drawer .top button{width:44px;height:44px;border:0;border-radius:10px;background:transparent;color:#bac2de;font-size:22px;cursor:pointer}' +
    '#tn-drawer a{color:#bac2de;text-decoration:none;padding:12px 14px;border-radius:10px;min-height:48px;display:flex;align-items:center}' +
    '#tn-drawer a:active{background:#27273a;color:#fff}' +
    '#tn-drawer a.on{color:#cba6f7;font-weight:700;background:#27273a}' +
    'html.tn-menu-open{overflow:hidden}' +
    'html.tn-menu-open #tn-scrim{opacity:1;visibility:visible;transition:opacity .2s}' +
    'html.tn-menu-open #tn-drawer{transform:none;visibility:visible;transition:transform .22s ease}}' +
    '@media(max-width:1024px) and (prefers-reduced-motion:reduce){#tn-scrim,#tn-drawer{transition:none!important}}' +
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
    a.textContent = l[1]; nav.appendChild(a);
  });
  // Phones (<=1024px): a burger button opens the same links as a left drawer.
  var burger = document.createElement('button'); burger.id = 'tn-burger'; burger.type = 'button';
  burger.textContent = '☰'; burger.setAttribute('aria-label', 'Mở menu'); burger.setAttribute('aria-controls', 'tn-drawer'); burger.setAttribute('aria-expanded', 'false');
  inner.append(burger, brand, nav); h.appendChild(inner);
  document.body.insertBefore(h, document.body.firstChild);
  var scrim = document.createElement('div'); scrim.id = 'tn-scrim';
  var drawer = document.createElement('div'); drawer.id = 'tn-drawer'; drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-label', 'Menu');
  var dTop = document.createElement('div'); dTop.className = 'top';
  var tt = document.createElement('span'); tt.textContent = '⚡ Auto Tiên Nghịch';
  var closeBtn = document.createElement('button'); closeBtn.type = 'button'; closeBtn.textContent = '✕'; closeBtn.setAttribute('aria-label', 'Đóng menu');
  dTop.append(tt, closeBtn); drawer.appendChild(dTop);
  links.forEach(function (l) { var a = document.createElement('a'); a.href = l[0]; a.textContent = l[1]; drawer.appendChild(a); });
  document.body.append(scrim, drawer);
  var root = document.documentElement;
  function setMenu(open) {
    root.classList.toggle('tn-menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) closeBtn.focus(); else if (document.activeElement && drawer.contains(document.activeElement)) burger.focus();
  }
  burger.addEventListener('click', function () { setMenu(true); });
  closeBtn.addEventListener('click', function () { setMenu(false); });
  scrim.addEventListener('click', function () { setMenu(false); });
  drawer.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) setMenu(false); });   // also closes for same-page #anchor links
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('tn-menu-open')) setMenu(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1024 && root.classList.contains('tn-menu-open')) setMenu(false); });
  var bar = document.createElement('div'); bar.id = 'tn-contact-bar';
  // The trial button goes to the steps on the landing page first: the bot itself does not say what to send.
  [[TRIAL_URL, '🧪 Dùng thử', 'main'], [ZALO_URL, 'Zalo', ''], [FACEBOOK_URL, 'Facebook', '']].forEach(function (c) {
    var a = document.createElement('a'); a.href = c[0]; a.textContent = c[1]; a.className = c[2];
    if (c[0] !== TRIAL_URL) { a.target = '_blank'; a.rel = 'noopener'; }
    bar.appendChild(a);
  });
  document.body.appendChild(bar);
  // Highlight: the guide page, or on the landing page the section that is currently at the top (scroll spy).
  var anchors = [].slice.call(nav.querySelectorAll('a')), dAnchors = [].slice.call(drawer.querySelectorAll('a'));
  function sync() {
    var idx = 0;
    if (/^\/(hoan-tien|rieng-tu)(\.html)?\/?$/.test(location.pathname)) idx = -1;
    else if (/^\/mua-goi(\.html)?\/?$/.test(location.pathname)) idx = location.hash === '#invite' ? 6 : 2;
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
    for (var i = 0; i < anchors.length; i++) { var c = i === idx ? 'on' : ''; anchors[i].className = c; dAnchors[i].className = c; }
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
  // AI assistant on every page. ?chat=glm tries the other model; the choice lasts for this browser tab.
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
