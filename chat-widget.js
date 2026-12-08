// Chat panel of the AI assistant, loaded on every page by site-header.js (?chat=glm tries the other model).
// The conversation is kept in this browser tab only (sessionStorage), so it survives opening a linked page. Model output is inserted as text, never as HTML.
(function () {
  if (document.getElementById('tn-chat')) return;
  var model = null;
  try { model = sessionStorage.getItem('tn-chat'); } catch (e) {}
  var q = /[?&]chat=(\w+)/.exec(location.search);
  if (q) model = q[1];
  var ZALO = 'https://zaloapp.com/qr/p/zqr8n3w6dsn1';
  var FACEBOOK = 'https://www.facebook.com/auto.tien.nghich.online';
  var SUGGEST = ['Giá các gói là bao nhiêu?', 'Cài trên iPhone thế nào?', 'Quét nhanh dùng thế nào?', 'Làm sao dùng thử miễn phí?', 'Khi nào được hoàn tiền?'];
  var MESSAGES = {
    busy: 'Bạn hỏi hơi nhanh, đợi một phút rồi hỏi lại nhé.',
    visitor: 'Hôm nay bạn đã hỏi hết lượt. Cần thêm thì nhắn người bán:',
    indexing: 'Trợ lý đang chuẩn bị dữ liệu, thử lại sau một phút nhé.',
    other: 'Trợ lý đang bận. Bạn nhắn người bán giúp nhé:'
  };
  var LOG = 'tn-chat-log';
  var REFUSAL = 'Mình chỉ hỗ trợ câu hỏi về Auto Tiên Nghịch';   // start of REFUSAL in chat.mjs
  var WAIT = 30000;   // give up when nothing arrives for this long
  var turns = [], wasOpen = false, wasBig = false;
  try {
    var saved = JSON.parse(sessionStorage.getItem(LOG));
    turns = saved.turns.filter(function (t) { return typeof t.q === 'string' && typeof t.a === 'string' && Array.isArray(t.sources); });
    wasOpen = saved.open === true;
    wasBig = saved.big === true;
  } catch (e) {}
  var busy = false, current = null;   // current = the request being answered

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function link(href, text) {
    var a = el('a', '', text);
    a.href = href;
    if (/^https:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }

  var css = el('style', '', [
    '#tn-chat{font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#cdd6f4}',
    '#tn-chat .open{position:fixed;right:16px;bottom:16px;z-index:70;border:0;border-radius:999px;min-height:52px;padding:0 18px;font:700 15px/1 system-ui,sans-serif;background:linear-gradient(120deg,#cba6f7,#89b4fa);color:#11111b;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.45)}',
    '#tn-chat .box{position:fixed;right:16px;bottom:16px;z-index:80;width:380px;height:560px;max-height:calc(100vh - 32px);display:flex;flex-direction:column;background:#1e1e2e;border:1px solid #45475a;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.55);overflow:hidden}',
    '#tn-chat [hidden]{display:none}',
    '#tn-chat header{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid #313244;font-weight:700}',
    '#tn-chat header div{display:flex}',
    '#tn-chat header button{border:0;background:none;color:#cdd6f4;font-size:22px;min-width:40px;min-height:40px;cursor:pointer}',
    '#tn-chat .log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}',
    '#tn-chat .msg{max-width:90%;padding:8px 12px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;background:#27273a;align-self:flex-start}',
    '#tn-chat .msg.me{background:#45475a;align-self:flex-end}',
    '#tn-chat .msg p,#tn-chat .msg ul,#tn-chat .msg ol{margin:0 0 8px}',
    '#tn-chat .msg ul,#tn-chat .msg ol{padding-left:20px;white-space:normal}',
    '#tn-chat .msg li{margin:0 0 4px}',
    '#tn-chat .msg>:last-child{margin-bottom:0}',
    '#tn-chat .msg a{color:#cba6f7;display:inline-block;margin:6px 12px 0 0}',
    '#tn-chat .sug{border:1px solid #45475a;background:none;color:#cdd6f4;border-radius:10px;padding:8px 12px;text-align:left;font:inherit;cursor:pointer}',
    '#tn-chat .hint{font-size:12px;color:#9399b2;padding:0 14px 6px}',
    '#tn-chat form{display:flex;gap:8px;padding:0 12px calc(12px + env(safe-area-inset-bottom))}',
    '#tn-chat input{flex:1;min-width:0;background:#11111b;border:1px solid #45475a;border-radius:10px;color:#cdd6f4;padding:10px;font:16px system-ui,sans-serif}',
    '#tn-chat form button{border:0;border-radius:10px;padding:0 14px;font-weight:700;background:#cba6f7;color:#11111b;cursor:pointer}',
    '#tn-chat form button:disabled{opacity:.5}',
    '@media(min-width:641px){#tn-chat .box.big{width:min(760px,calc(100vw - 32px));height:calc(100vh - 32px)}}',
    '@media(max-width:640px){#tn-chat header .size{display:none}#tn-chat .open{bottom:calc(76px + env(safe-area-inset-bottom))}#tn-chat .box{inset:0;width:auto;height:100dvh;max-height:none;border:0;border-radius:0}}'
  ].join(''));

  var root = el('div'); root.id = 'tn-chat';
  var open = el('button', 'open', '💬 Hỏi trợ lý AI'); open.type = 'button';
  var box = el('div', 'box'); box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Trợ lý AI');
  var head = el('header'); head.appendChild(el('span', '', '💬 Trợ lý AI'));
  var size = el('button', 'size'); size.type = 'button';
  var close = el('button', '', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Đóng');
  var tools = el('div'); tools.append(size, close); head.appendChild(tools);
  function setBig(on) {
    box.classList.toggle('big', on);
    size.textContent = on ? '⤡' : '⤢';
    size.title = on ? 'Thu nhỏ' : 'Phóng to';
    size.setAttribute('aria-label', size.title);
  }
  setBig(wasBig);
  var log = el('div', 'log'); log.setAttribute('aria-live', 'polite');
  var hint = el('div', 'hint', 'AI có thể trả lời sai. Đừng nhập key, mật khẩu hay thông tin cá nhân.');
  var form = el('form');
  var input = el('input'); input.maxLength = 500; input.placeholder = 'Nhập câu hỏi…'; input.setAttribute('aria-label', 'Câu hỏi');
  var send = el('button', '', 'Gửi'); send.type = 'submit';
  form.append(input, send);
  box.append(head, log, hint, form);
  root.append(open, box);
  document.head.appendChild(css);
  document.body.appendChild(root);

  // The only formatting understood: "- " list lines and **bold**. Everything goes in as text nodes.
  function rich(target, text) {
    target.textContent = '';
    var list = null;
    text.split('\n').forEach(function (raw) {
      var line = raw.trim();
      if (!line) { list = null; return; }
      var item = /^(?:[-*•]|\d+\.)\s+/.exec(line);
      var node;
      if (item) {
        var tag = /\d/.test(item[0]) ? 'ol' : 'ul';
        if (!list || list.tagName.toLowerCase() !== tag) {
          list = el(tag);
          if (tag === 'ol') list.start = parseInt(item[0], 10);
          target.appendChild(list);
        }
        node = list.appendChild(el('li'));
        line = line.slice(item[0].length);
      } else {
        list = null;
        node = target.appendChild(el('p'));
        line = line.replace(/^#+\s*/, '');
      }
      line.split(/\*\*(.+?)\*\*/).forEach(function (part, i) {
        if (part) node.appendChild(i % 2 ? el('strong', '', part) : document.createTextNode(part));
      });
    });
  }
  function bubble(text, mine) {
    var m = el('div', mine ? 'msg me' : 'msg', text);
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }
  function fail(target, code) {
    target.textContent = MESSAGES[code] || MESSAGES.other;
    if (code !== 'busy' && code !== 'indexing') target.append(el('br'), link(ZALO, 'Zalo'), link(FACEBOOK, 'Facebook'));
  }

  function save() {
    try { sessionStorage.setItem(LOG, JSON.stringify({ turns: turns.slice(-10), open: !box.hidden, big: box.classList.contains('big') })); } catch (e) {}
  }
  function phone() { return window.matchMedia('(max-width:640px)').matches; }   // the panel covers the whole screen there
  // "/huong-dan", "/huong-dan.html" and "/index.html" are the same pages as their short forms.
  function page(path) { return path.replace(/(index)?\.html$/, '').replace(/(.)\/$/, '$1'); }
  function follow(e, url) {
    var to = new URL(url, location.href);
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (to.hash && page(to.pathname) === page(location.pathname)) {   // already on that page: just scroll, no reload
      e.preventDefault();
      if (phone()) show(false);
      if (location.hash === to.hash) location.hash = '';
      location.hash = to.hash;
    } else if (phone()) show(false);   // so the next page is not hidden behind the chat
  }
  // The model ends an answer with the number of the section it used, e.g. "[2]". No number, no link.
  // It sometimes names several ("[2], [5]." or "[2, 5]"): they go as one, without leaving their commas behind.
  var ONE = /\[+\s*(?:tài liệu\s*)?(\d)(?:\s*[,;]\s*\d)*\s*\]+/.source;
  var MARK = new RegExp('\\s*' + ONE + '(?:\\s*[,;]?\\s*' + ONE.replace('(\\d)', '\\d') + ')*(?:[,;](?=\\s*(?:\\n|$)))?', 'gi');
  function strip(text) { return text.replace(MARK, '').replace(/([.!?])[,;]+(?=\s|$)/g, '$1').replace(/[,;]+(?=[.!?](?:\s|$))/g, ''); }
  function visible(text) { return strip(text).replace(/\s*\[+[^\]\n]{0,12}$/, ''); }   // also hides a half-arrived number
  function used(text, sources) {
    var m = new RegExp(MARK.source, 'i').exec(text);
    var s = m && sources[m[1] - 1];
    return s ? [s] : [];
  }
  function addSources(target, sources) {
    sources.forEach(function (s) {
      if (!/^\/(?!\/)/.test(s.url)) return;
      var a = link(s.url, 'Xem thêm: ' + s.title + ' →');
      a.onclick = function (e) { follow(e, s.url); };
      target.appendChild(a);
    });
  }

  function greet() {
    bubble('Chào bạn! Bạn muốn hỏi gì về Auto Tiên Nghịch?');
    turns.forEach(function (t) {
      bubble(t.q, true);
      var m = bubble('');
      rich(m, t.a);
      addSources(m, t.sources);
    });
    if (!turns.length) SUGGEST.forEach(function (s) {
      var b = el('button', 'sug', s); b.type = 'button';
      b.onclick = function () { ask(s); };
      log.appendChild(b);
    });
  }
  greet();
  // Closing with × ends the conversation. (Hiding the panel after a link on phones does not.)
  function reset() {
    if (current) current.abort();
    current = null;
    busy = false; send.disabled = false;
    turns = [];
    input.value = '';
    log.textContent = '';
    greet();
    save();
  }

  async function ask(question) {
    if (busy || !question) return;
    busy = true; send.disabled = true;
    var ctrl = current = new AbortController();
    var timer;
    function wait() { clearTimeout(timer); timer = setTimeout(function () { ctrl.abort(); }, WAIT); }
    wait();
    log.querySelectorAll('.sug').forEach(function (b) { b.remove(); });
    bubble(question, true);
    var out = bubble('Đang trả lời…');
    var history = [];
    turns.slice(-2).forEach(function (t) { history.push({ role: 'user', content: t.q }, { role: 'assistant', content: t.a }); });
    try {
      var res = await fetch('/api/chat', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question, history: history, model: model })
      });
      if (!res.ok || !res.body) {
        var err = await res.json().catch(function () { return {}; });
        fail(out, err.error);
        return;
      }
      var reader = res.body.getReader(), dec = new TextDecoder(), buf = '', answer = '', sources = [], done = false;
      for (;;) {
        var r = await reader.read();
        if (ctrl.signal.aborted) break;
        if (r.done) break;
        wait();
        buf += dec.decode(r.value, { stream: true });
        var parts = buf.split('\n\n');
        buf = parts.pop();
        parts.forEach(function (p) {
          var o = JSON.parse(p.slice(6));
          if (o.sources) sources = o.sources;
          if (o.t) { answer += o.t; rich(out, visible(answer)); log.scrollTop = log.scrollHeight; }
          if (o.done) done = true;
        });
      }
      if (!done) { fail(out); return; }
      sources = answer.indexOf(REFUSAL) >= 0 ? [] : used(answer, sources);
      answer = strip(answer).trim();
      rich(out, answer);
      addSources(out, sources);
      turns.push({ q: question, a: answer, sources: sources });
      save();
      log.scrollTop = log.scrollHeight;
    } catch (e) {
      fail(out);
    } finally {
      clearTimeout(timer);
      if (current === ctrl) { busy = false; send.disabled = false; }   // a closed chat's request must not free a newer one
    }
  }

  function show(on) {
    box.hidden = !on; open.hidden = on;
    if (on) {
      if (!phone()) input.focus();   // on phones this would pop the keyboard over the suggested questions
      fit();
      log.scrollTop = log.scrollHeight;
    }
    save();
  }
  // Phones: the keyboard does not shrink 100dvh (iOS), so follow the part of the screen that is really visible.
  var view = window.visualViewport;
  function fit() {
    if (!view) return;
    var on = phone() && !box.hidden;
    box.style.height = on ? view.height + 'px' : '';
    box.style.top = on ? view.offsetTop + 'px' : '';
    box.style.bottom = on ? 'auto' : '';
  }
  if (view) {
    view.addEventListener('resize', function () { fit(); log.scrollTop = log.scrollHeight; });
    view.addEventListener('scroll', fit);
  }
  open.onclick = function () { show(true); };
  close.onclick = function () { show(false); reset(); };
  size.onclick = function () { setBig(!box.classList.contains('big')); log.scrollTop = log.scrollHeight; save(); };
  form.onsubmit = function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (busy || !v) return;
    input.value = '';
    ask(v);
  };
  if (wasOpen && !phone()) { box.hidden = false; open.hidden = true; log.scrollTop = log.scrollHeight; }
})();
