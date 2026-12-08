import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chat, reindex, sections, PAGES, LIMITS, REFUSAL, SHOP_DOC, isBuying } from '../chat.mjs';

const page = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const FILES = { '/': 'index.html', '/huong-dan': 'huong-dan.html', '/su-dung': 'su-dung.html', '/hoan-tien': 'hoan-tien.html', '/rieng-tu': 'rieng-tu.html' };

test('the real pages give small sections with prices, and no scripts or mock-ups', () => {
  const home = sections(page('index.html'));
  const all = home.map((s) => s.title + '\n' + s.text).join('\n');
  assert.match(all, /120\.000đ/);
  assert.match(all, /Giá \| Miễn phí \| 50\.000đ/);
  assert.doesNotMatch(all, /PRICE_PRO|<\w|Hình minh họa[\s\S]*QUÉT NHANH · 1 chạm/);
  assert.ok(home.some((s) => s.anchor === 'bang-gia'));
  for (const f of Object.values(FILES)) {
    const list = sections(page(f));
    assert.ok(list.length > 0 && list.length <= 60, f);
    for (const s of list) assert.ok(s.text.length <= 1900, f);
  }
});

test('each sub-topic is its own section with its own link', () => {
  const home = sections(page('index.html'));
  const trial = home.find((s) => s.anchor === 'dung-thu');
  assert.deepEqual([trial.title, trial.parent], ['🧪 Nhận key dùng thử qua Bot Zalo', 'Chọn gói phù hợp']);
  assert.match(trial.text, /dấu chấm/);
  assert.doesNotMatch(trial.text, /120\.000đ|Liên hệ/);
  const faq = home.filter((s) => s.anchor.startsWith('hoi-dap-'));
  assert.equal(faq.length, page('index.html').match(/<details id="hoi-dap-/g).length);
  const update = sections(page('huong-dan.html')).find((s) => s.anchor === 'iphone-cap-nhat');
  assert.deepEqual([update.title, update.parent], ['Cập nhật sau này', '📱 Cài trên iPhone (Safari)']);
  const nested = sections('<section id="a"><h2>A</h2><div id="b"><h3>B</h3><p>in</p></div><p>after</p><div id="c"><p>no heading</p></div><h3>D</h3></section>');
  assert.deepEqual(nested.map((s) => [s.anchor, s.title, s.text]), [['b', 'B', 'in'], ['a', 'A', 'after\nno heading\nD']]);
});

const env = (over = {}) => {
  const counts = {};
  const db = { prepare: (sql) => ({ bind: (...a) => ({
    run: async () => {},
    first: async () => {
      if (sql.includes('FROM salt')) return { v: 'salt' };
      if (sql.startsWith('SELECT')) return counts[a[1]] ? { n: counts[a[1]] } : null;
      return { n: (counts[a[1]] = (counts[a[1]] || 0) + 1) };
    },
  }) }) };
  const upstream = () => new Response('data: {"choices":[{"delta":{"reasoning_content":"x"}}]}\n\ndata: {"choices":[{"delta":{"content":"Xin "}}]}\n\ndata: {"response":"chào"}\n\ndata: [DONE]\n\n').body;
  return {
    counts,
    DB: db,
    AI: { run: async (m, i) => (i.text ? { data: i.text.map(() => [0.1]) } : upstream()) },
    VEC: { query: async () => ({ matches: [{ metadata: { text: 'Pro 120k', title: 'Giá', url: '/#bang-gia' } }] }), upsert: async () => {}, deleteByIds: async () => {} },
    ...over,
  };
};
const ask = (e, body, headers = {}) => chat(new Request('https://x/api/chat', { method: 'POST', headers, body: JSON.stringify(body) }), e, { waitUntil: () => {} });

test('the widget recognises the refusal sentence the model is told to use', () => {
  const start = page('chat-widget.js').match(/var REFUSAL = '([^']+)'/)[1];
  assert.ok(REFUSAL.startsWith(start));
});

test('the widget hides source numbers without leaving their punctuation', () => {
  const code = page('chat-widget.js');
  const part = code.slice(code.indexOf('  var ONE = '), code.indexOf('  function addSources'));
  const { strip, used } = new Function(part + 'return { strip: strip, used: used };')();
  for (const [raw, clean] of [
    ['mở lại [2].', 'mở lại.'], ['mở lại [2], [5].', 'mở lại.'], ['mở lại. [2], [5]', 'mở lại.'], ['mở lại.[2],', 'mở lại.'],
    ['mở lại, [2].', 'mở lại.'], ['mở lại [2, 5].', 'mở lại.'], ['mở lại.,', 'mở lại.'], ['- A [1],\n- B [2].', '- A\n- B.'],
    ['Pro [1], còn Max thì khác.', 'Pro, còn Max thì khác.'],
  ]) assert.equal(strip(raw), clean, raw);
  assert.deepEqual(used('x [2], [3].', ['a', 'b', 'c']), ['b']);
});

test('streams the answer and its sources, without reasoning text', async () => {
  const r = await ask(env(), { question: 'Giá bao nhiêu?' });
  assert.equal(r.status, 200);
  const events = (await r.text()).trim().split('\n\n').map((l) => JSON.parse(l.slice(6)));
  assert.deepEqual(events, [{ sources: [{ url: '/#bang-gia', title: 'Giá' }, { url: SHOP_DOC.url, title: SHOP_DOC.title }] }, { t: 'Xin ' }, { t: 'chào' }, { done: true }]);
});

test('the buying facts are always given to the model, numbered like their link', async () => {
  let system = '';
  const e = env();
  const run = e.AI.run;
  e.AI.run = (m, i) => { if (i.messages) system = i.messages[0].content; return run(m, i); };
  await (await ask(e, { question: 'Công cụ làm được gì?' })).text();
  assert.ok(system.includes('[2] ' + SHOP_DOC.text));
  assert.ok(fs.existsSync(new URL('..' + SHOP_DOC.url, import.meta.url)));
  assert.doesNotMatch(SHOP_DOC.text, /\d\.000/);   // prices stay in index.html
});

test('a buying question reads the buying facts first, without FAQ chunks', async () => {
  for (const q of ['Mua key thế nào?', 'Gia hạn thì tính ngày ra sao?', 'gia han the nao', 'Nâng lên Pro hết bao nhiêu?', 'Đang Max muốn xuống Standard?', 'Chuyển khoản sai số tiền thì sao?', 'Chuyển thiếu tiền thì sao?', 'Lỡ chuyển hai lần?']) assert.ok(isBuying(q), q);
  for (const q of ['Chạy nền tính giờ thế nào?', 'Mua rồi muốn hoàn tiền', 'Cài trên iPhone sao?', 'Mình muốn dùng thử']) assert.ok(!isBuying(q), q);
  const faq = { metadata: { text: 'đồng hồ', title: 'Câu hỏi thường gặp', url: '/#hoi-dap' } };
  const price = { metadata: { text: 'giá', title: 'Giá', url: '/#bang-gia' } };
  const e = env({ VEC: { query: async () => ({ matches: [faq, price] }) } });
  const first = JSON.parse((await (await ask(e, { question: 'Gia hạn thì tính ngày ra sao?' })).text()).split('\n')[0].slice(6));
  assert.deepEqual(first.sources.map((s) => s.url), [SHOP_DOC.url, '/#bang-gia']);
});

test('a follow-up is searched together with the question before it', async () => {
  const embedded = [];
  let system = '';
  const hit = (id) => ({ id, metadata: { text: id, title: id, url: '/#' + id } });
  const e = env({ VEC: { query: async (v) => ({ matches: Array.from({ length: 8 }, (_, i) => hit(v[0] + '-' + i)) }) } });
  const run = e.AI.run;
  e.AI.run = async (m, i) => {
    if (i.text) { embedded.push(...i.text); return { data: i.text.map((_, n) => [n]) }; }
    system = i.messages[0].content;
    return run(m, i);
  };
  await (await ask(e, { question: 'Tôi xài iPhone', history: [{ role: 'user', content: 'Cập nhật thế nào?' }, { role: 'assistant', content: 'x' }] })).text();
  assert.deepEqual(embedded, ['Cập nhật thế nào?\nTôi xài iPhone', 'Tôi xài iPhone']);
  assert.ok(system.includes('[1] 0-0') && system.includes('[2] 1-0') && system.includes('[8] 1-3') && system.includes('[9] ' + SHOP_DOC.text));
});

test('rejects bad input, other origins and over-limit visitors before calling the model', async () => {
  const never = { run: async () => { throw new Error('must not run'); } };
  assert.equal((await ask(env({ AI: never }), { question: '' })).status, 400);
  assert.equal((await ask(env({ AI: never }), { question: 'a'.repeat(LIMITS.question + 1) })).status, 400);
  assert.equal((await ask(env({ AI: never }), { question: 'hi' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await ask(env({ AI: never, CHAT_RL: { limit: async () => ({ success: false }) } }), { question: 'hi' })).status, 429);
  const e = env();
  for (let i = 0; i < LIMITS.perVisitor; i++) assert.equal((await ask(e, { question: 'hi' })).status, 200);
  const r = await ask(e, { question: 'hi' });
  assert.deepEqual([r.status, await r.json()], [429, { error: 'visitor' }]);
  assert.equal(e.counts['*'], LIMITS.perVisitor);   // a blocked visitor does not use up the site's allowance
  assert.deepEqual(Object.values(e.counts), [LIMITS.perVisitor, LIMITS.perVisitor]);   // and writes nothing more
  e.counts['*'] = LIMITS.perSite;
  for (const k of Object.keys(e.counts)) if (k !== '*') delete e.counts[k];
  assert.deepEqual(await (await ask(e, { question: 'hi' })).json(), { error: 'site' });
  assert.deepEqual(e.counts, { '*': LIMITS.perSite });
});

test('a model error is a clean 503; an empty index starts indexing', async () => {
  const quota = env({ AI: { run: async () => { throw new Error('4006: daily free allocation used up'); } } });
  assert.equal((await ask(quota, { question: 'hi' })).status, 503);
  let started = null;
  const empty = env({ VEC: { query: async () => ({ matches: [] }) }, ASSETS: { fetch: async () => new Response('', { status: 500 }) } });
  const r = await chat(new Request('https://x/api/chat', { method: 'POST', body: '{"question":"hi"}' }), empty, { waitUntil: (p) => { started = p; } });
  assert.deepEqual(await r.json(), { error: 'indexing' });
  await started;
});

test('reindex writes every page and removes leftover ids', async () => {
  const written = [], removed = [];
  const e = env({
    ASSETS: { fetch: async (r) => new Response(page(FILES[new URL(r.url).pathname])) },
    VEC: { upsert: async (v) => written.push(...v), deleteByIds: async (ids) => removed.push(...ids) },
  });
  const n = await reindex(e);
  assert.equal(written.length, n);
  for (const [key] of PAGES) assert.ok(written.some((v) => v.id === key + '#0') && removed.includes(key + '#59'), key);
  for (const v of written) assert.ok(new TextEncoder().encode(JSON.stringify(v.metadata)).length < 10240);
});
