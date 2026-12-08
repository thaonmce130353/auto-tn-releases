# Auto Tiên Nghịch — bản tải về

Trang hướng dẫn (iPhone + Android + PC) và liên kết tải: **https://autotiennghich.online/** (cũ vẫn dùng được: https://auto-tn-releases.nguyenminhthaobt1.workers.dev/)

Hosting: Cloudflare Workers (`wrangler.jsonc`): the guide page is a static asset; `worker.mjs` serves the PC zips and `VERSIONS.md` from the R2 bucket `auto-tn-zips`, which the admin page fills on every release (no zips are committed to this repo). Create the bucket first (dashboard → R2 → Create bucket). GitHub Pages is no longer used.

Tiện ích PC cần **key bản quyền** để dùng; không có key thì không làm gì. Tải trực tiếp bản mới nhất: [`tn-extension-latest.zip`](tn-extension-latest.zip). Danh sách phiên bản: [`VERSIONS.md`](VERSIONS.md).

---

## Developer guide

The buyer-facing website of Auto Tiên Nghịch: sales page, install guide, version history and the PC zip downloads. System-wide picture (license server, admin page, release pipeline): the game repo `docs/handbook/` (start with `README.md` and `architecture.md`).

**This repo is public and its root IS the website.** Every file at the root is served as a static asset unless it is listed in [`.assetsignore`](.assetsignore) (today: `.git`, `.assetsignore`, `wrangler.jsonc`, `worker.mjs`, `chat.mjs`, `test`, `README.md`, `VERSIONS.md`, `AGENTS.md`, `CLAUDE.md`, `.github`). Before adding any file that is not meant for buyers (notes, docs, scripts), add it to `.assetsignore`. Never put secrets, keys or private links here.

### Files

| File | Role |
|---|---|
| `index.html` | Sales landing page: problems solved (`#van-de`), features (`#tinh-nang`), how to use (`#cach-dung`), updates (`#cap-nhat`, latest version read from `VERSIONS.md`), **prices** (`#bang-gia`: Trial / Standard / Pro / Max), trial key via the Zalo bot (`#dung-thu`: steps, bot link and QR `zalo-bot-qr.png`, which holds the same bot address; the bot is `lib/zalo.js` in `auto-tn-server`), contact (`#lien-he`: Zalo button and QR `zalo-qr.jpg`, Facebook; the Zalo link is the address inside the QR and is repeated in `site-header.js`), FAQ (`#hoi-dap`) |
| `mua-goi.html` | Buy / renew / upgrade by bank QR; talks to `/v1/shop/*` of the license API (`auto-tn-server`, "Online payment"), which allows only `autotiennghich.online` and `www`. Prices and amounts come from the API. When the API sends a Turnstile site key, creating an order needs that bot check. Linked from the price buttons, the price text and the FAQ in `index.html` |
| `huong-dan.html` | Install guide for iPhone (Userscripts app + iOS Shortcut), Android (Firefox + Violentmonkey, one-tap install from the public link on the license API) and PC (unzip, Developer mode, Load unpacked; keep-sites-active tip for Edge/Chrome), with the latest PC download link |
| `su-dung.html`, `sd-*.webp` | How-to-use manual (screens, Quick Run, Spam, background, events, settings) with sample-data screenshots of the HUD. Indexed by the assistant: one topic per `h2` section. Update it when the HUD's tabs, button names or features change |
| `phien-ban.html` | Version history ("Lịch sử phiên bản"), rendered in the browser from `VERSIONS.md` |
| `hoan-tien.html`, `rieng-tu.html` | Refund policy and privacy page. The privacy page must match what `auto-tn-server` stores (including the 90-day event history); the ban risk wording near the prices, in the FAQ and in `huong-dan.html` quotes the publisher terms |
| `site-header.js` | Shared header/nav for every page and the contact bar at the bottom of phone screens (one source so the pages stay in sync) |
| `zalo-bot-qr.png`, `hud-iphone.webp`, `hud-pc.webp`, `og-image.png`, favicons | Images (social preview, HUD screenshots, icons) |
| `chat.mjs` | AI assistant behind `POST /api/chat`: answers in Vietnamese from the text of the five content pages (Workers AI + Vectorize index `tn-site`), re-indexed daily at 03:00 Vietnam time. The buying facts (`SHOP_DOC` in `chat.mjs`) are always added as one more document, linked to the buy page. Each `h1`/`h2` block is one searchable section; an `h3` with an `id`, or a `div`/`details` with an `id` and its own `h3`/`summary`, is a section of its own with its own link (give new FAQ items an `id` starting `hoi-dap-`). Stores no questions or answers; D1 `tn-chat` only counts questions per day (hashed IP): 40 per visitor, 300 for the site, 5 per minute. `POST /api/reindex` with header `x-reindex-key` refreshes at once (only when the `REINDEX_KEY` secret is set) |
| `chat-widget.js` | Chat panel, shown on every page. Answers use Gemma; `?chat=glm` tries the other model in that browser tab |
| `_headers` | Cache headers for static assets (`index.html` always revalidated) |
| `worker.mjs` | The Worker entry: serves `/tn-extension-latest.zip`, `/tn-extension-<x.y.z>.zip` and `/VERSIONS.md` from the R2 bucket (binding `ZIPS`, GET/HEAD only, `no-cache`); everything else goes to the static assets |
| `wrangler.jsonc` | Worker config: assets = repo root, `run_worker_first` only for the zip, `VERSIONS.md` and `/api/*` paths, R2 bucket `auto-tn-zips`, custom domains `autotiennghich.online` + `www`, empty `previews` block (required, keeps PR previews away from production data) |
| `test/*.test.mjs` | Tests of `worker.mjs` and `chat.mjs` with fake bindings |

### Where the downloads come from

Nothing is committed here. The admin page Worker (`auto-tn-admin-web`) writes `tn-extension-<ver>.zip`, `tn-extension-latest.zip` and `VERSIONS.md` into R2 when the owner publishes or promotes a release; this Worker only reads them. The bucket also holds a private `staging/` inbox used by CI: `worker.mjs` must never serve anything outside the three public name patterns (the regex `ZIP` and the exact `/VERSIONS.md` path), and the bucket's own public access must stay Disabled.

### Working on it

```bash
node --test test/*.test.mjs        # no dependencies
npx wrangler dev                   # optional local preview (needs wrangler); without an R2 binding the zip links 404
```

Opening the HTML files directly in a browser also works for layout work (the version boxes stay empty without `VERSIONS.md`).

Rules for content: Vietnamese, plain words for non-technical buyers; check the layout on an iPhone-sized screen (≈390 pt wide) and on PC. Prices appear only in `index.html` `#bang-gia`; keep them in sync with the game repo `docs/pricing-plan.md`, and the plan hours with `auto-tn-server/lib/plans.js`.

Branch → PR to `main`; merging to `main` redeploys the site (Cloudflare Workers Builds). Never push to `main` directly.
