// Buyer site Worker: the guide page and icons are static assets (free, unlimited); the PC zips and VERSIONS.md live in the R2 bucket ZIPS
// (written by the admin page on every release) and are served here. /api/chat is the AI assistant (chat.mjs).
// Everything else falls through to the static assets.
import { chat, daily, reindexRequest } from './chat.mjs';

const ZIP = /^\/tn-extension-(latest|\d+\.\d+\.\d+)\.zip$/;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/chat') return chat(request, env, ctx);
    if (url.pathname === '/api/reindex') return reindexRequest(request, env);
    const isZip = ZIP.test(url.pathname);
    if ((isZip || url.pathname === '/VERSIONS.md') && env.ZIPS) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
      // HEAD reads only the metadata (no body download). An R2 error answers 503 + Retry-After instead of a Cloudflare error page,
      // so the download button and the version list can simply be retried.
      let obj;
      try {
        const key = url.pathname.slice(1);
        obj = request.method === 'HEAD' && typeof env.ZIPS.head === 'function' ? await env.ZIPS.head(key) : await env.ZIPS.get(key);
      } catch (e) {
        return new Response('Máy chủ tải về đang bận, vui lòng thử lại sau ít phút.', { status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '60', 'Content-Type': 'text/plain; charset=utf-8' } });
      }
      if (!obj) return new Response('not found', { status: 404, headers: { 'Cache-Control': 'no-cache' } });
      const headers = new Headers({
        'Content-Type': isZip ? 'application/zip' : 'text/markdown; charset=utf-8',
        'Cache-Control': 'no-cache',   // the latest zip and the version list change on every release; versioned zips are immutable but small
        'X-Content-Type-Options': 'nosniff',
      });
      if (isZip) headers.set('Content-Disposition', 'attachment; filename="' + url.pathname.slice(1) + '"');
      if (obj.size != null) headers.set('Content-Length', String(obj.size));
      return new Response(request.method === 'HEAD' ? null : obj.body, { status: 200, headers });
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(daily(env));
  },
};
