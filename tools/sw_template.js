// Offline copy of the site. After one visit it keeps the home page, the music reader (alphaTab), the music font, the
// string sounds, the lettering and the sight-reading and Drone pages on the device, and each song (its page and score)
// once a student has opened it, so all of those work without the internet, in the browser or as an app on the home
// screen. Until 2026-12-20 it kept every song; past about 50 MB Janelle chose to keep only the songs a student opens.
//
// sw.js is written by tools/build_site.py from tools/sw_template.js: edit the template, never sw.js.
const VERSION = '__VERSION__';
// The files every device keeps after one visit, with a fingerprint of each one's contents. When a fingerprint changes
// (a reader change, a new home page) only that file is fetched again; the rest stay, so a change doesn't make every
// student download the 4 MB of string sounds again.
const FILES = __FILES__;
// Each song's files (its page and score, and the piano sound for a song with a Piano part), fingerprinted the same way.
// A song is saved when it is opened with the internet on, and stays saved: a new version of the site fetches only the
// changed files of the songs this device has, and nothing of the others.
const SONGS = __SONGS__;
// The page lettering from Google Fonts. Kept as well (Latin letters only), but the site still works
// without it: the pages fall back to the device's own fonts.
const FONT_CSS = __FONT_CSS__;

const CACHE = 'gsa-files';
const FONTS = 'gsa-fonts';
const PAGE_WAIT_MS = 3500; // how long a page waits for the network before using the saved copy

const root = new URL('./', self.location).href;
const abs = (u) => new URL(u, root).href;
const core = new Map(Object.entries(FILES).map(([u, rev]) => [abs(u), rev]));
const songs = new Map(Object.entries(SONGS).map(([slug, s]) => [slug, {
  title: s.title, page: abs(s.page), files: new Map(Object.entries(s.files).map(([u, rev]) => [abs(u), rev])),
}]));
const want = new Map(core); // every file of this version, with its fingerprint
const pageSong = new Map(); // a song's page -> the song
for (const [slug, s] of songs) {
  for (const [u, rev] of s.files) want.set(u, rev);
  pageSong.set(s.page, slug);
}
const keyFor = (url, rev) => url + (url.includes('?') ? '&' : '?') + '__rev=' + rev;

async function inTurn(items, lanes, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) await fn(queue.shift()); }));
}

// A stored page must not remember the redirect it came through, or the browser refuses to show it.
const plain = (res) => (res.redirected ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers }) : res);

// Saves one file of this version, unless it is saved already. A file asked for twice at once is downloaded once: the
// reader's own request for a song's score waits for the download that opening the song started.
const saving = new Map();
function saveFile(u) {
  const key = keyFor(u, want.get(u));
  if (!saving.has(key)) {
    const job = (async () => {
      const cache = await caches.open(CACHE);
      if (await cache.match(key)) return;
      // 'no-cache': always check with the server, so a changed file is never taken from an old browser copy.
      const res = await fetch(u, { mode: 'cors', credentials: 'same-origin', cache: 'no-cache' });
      if (!res.ok) throw new Error(`${u}: ${res.status}`);
      await cache.put(key, plain(res));
    })();
    const done = () => saving.delete(key);
    job.then(done, done);
    saving.set(key, job);
  }
  return saving.get(key);
}

// Opening a song saves all of it: its page, its score, and the piano sound for a song with a Piano part.
const saveSong = (slug) => Promise.all([...songs.get(slug).files.keys()].map(saveFile));

// The songs on this device: some version of the song's page is saved. (A copy from before 2026-12-20 has every song
// that was on the site then, so it keeps them all.)
const keptSongs = (keys) => [...songs].filter(([, s]) => keys.some((k) => k.startsWith(s.page + '?__rev='))).map(([slug]) => slug);

// The songs with every file of this version saved: the ones that open without the internet.
async function readySongs() {
  const have = new Set((await (await caches.open(CACHE)).keys()).map((r) => r.url));
  return [...songs].filter(([, s]) => [...s.files].every(([u, rev]) => have.has(keyFor(u, rev)))).map(([slug]) => slug);
}

async function saveFonts() {
  const cache = await caches.open(FONTS);
  for (const href of FONT_CSS) {
    const res = await fetch(href, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) continue;
    const css = await res.clone().text();
    await cache.put(href, res);
    const urls = [];
    for (const block of css.split('/*').slice(1)) {
      const [name, rules = ''] = block.split('*/');
      if (name.trim() === 'latin') for (const m of rules.matchAll(/url\((https:[^)]+)\)/g)) urls.push(m[1]);
    }
    await inTurn(urls, 4, async (u) => {
      if (await cache.match(u)) return;
      const r = await fetch(u, { mode: 'cors', credentials: 'omit' });
      if (r.ok) await cache.put(u, r);
    });
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const kept = keptSongs((await cache.keys()).map((r) => r.url));
    // What every device keeps, and this version of each song this device has. Anything missing fails the install,
    // and the browser tries again on the next visit (keeping what it got).
    const need = new Set([...core.keys(), ...kept.flatMap((slug) => [...songs.get(slug).files.keys()])]);
    await inTurn([...need], 4, saveFile);
    await saveFonts().catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const reqs = await cache.keys();
    // Keep this version of everything every device keeps and of the songs this device has; anything else goes (older
    // versions, a song taken off the site).
    const keep = new Set([...core].map(([u, rev]) => keyFor(u, rev)));
    for (const slug of keptSongs(reqs.map((r) => r.url))) for (const [u, rev] of songs.get(slug).files) keep.add(keyFor(u, rev));
    for (const req of reqs) if (!keep.has(req.url)) await cache.delete(req);
    for (const name of await caches.keys()) if (name.startsWith('gsa-') && name !== CACHE && name !== FONTS) await caches.delete(name);
    await self.clients.claim();
  })());
});

const saved = (u) => (want.has(u) ? caches.match(keyFor(u, want.get(u)), { cacheName: CACHE }) : Promise.resolve(undefined));
const songReady = async (slug) => (await readySongs()).includes(slug);

// A page's address as saved: no ?query or #hash, and a folder's address ends in /.
function pageAddress(href) {
  const url = new URL(href);
  url.search = ''; url.hash = '';
  let u = url.href.replace(/\/index\.html$/, '/');
  if (!want.has(u) && want.has(u + '/')) u += '/'; // songs/holy-holy-holy -> songs/holy-holy-holy/
  return u;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// A song that isn't on this device, opened without the internet (Janelle, 2026-12-20). It opens by itself when the
// internet comes back.
function notHere(slug) {
  const title = esc(songs.get(slug).title);
  return new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#E6EAE8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0F1513" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${esc(root)}assets/icon.svg" type="image/svg+xml">
${FONT_CSS.map((href) => `<link href="${esc(href)}" rel="stylesheet">`).join('\n')}
<style>
:root { --stand: #E6EAE8; --paper: #FFFFFF; --ink: #17201C; --muted: #55615B; --line: #C9D2CE; --accent: #1D5B72; --accent-ink: #FFFFFF; color-scheme: light; }
@media (prefers-color-scheme: dark) {
  :root { --stand: #0F1513; --paper: #1B2420; --ink: #E2E9E5; --muted: #9AA8A1; --line: #2B3632; --accent: #8CC7DB; --accent-ink: #0A1D24; color-scheme: dark; }
}
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: var(--stand); color: var(--ink); font-family: "Figtree", "Segoe UI", system-ui, -apple-system, sans-serif; font-size: 16px; line-height: 1.5; }
main { box-sizing: border-box; width: min(30rem, calc(100vw - 32px)); display: grid; gap: 8px; justify-items: start; padding: 24px 26px 26px; background: var(--paper); border: 1px solid var(--line); border-radius: 14px; }
h1 { margin: 0; font-family: "EB Garamond", "Iowan Old Style", "Palatino Linotype", Georgia, serif; font-weight: 600; font-size: 1.9rem; line-height: 1.1; }
p { margin: 0; color: var(--muted); }
a { margin-top: 10px; display: inline-flex; background: var(--accent); color: var(--accent-ink); border-radius: 999px; padding: 8px 16px; font-weight: 700; font-size: 0.92rem; text-decoration: none; }
a:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
</style>
</head>
<body>
<main id="notHere">
  <h1>${title}</h1>
  <p>Not on this device yet. Open it once with the internet on, and it stays.</p>
  <a href="${esc(root)}">← All songs</a>
</main>
<script>addEventListener('online', () => location.reload());</script>
</body>
</html>
`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// Pages: fresh from the network when it answers quickly (so a new song shows up straight away), the saved copy when
// offline or the connection is poor. A song not on this device yet waits for the network, as any website does (and is
// saved, since it is being opened); without the internet it says so. Any other page that was never saved falls back
// to the home page.
async function page(req, u, slug) {
  if (slug && !(await saved(u))) {
    try {
      await saveFile(u);
      const hit = await saved(u);
      if (hit) return hit;
    } catch {}
    try { return await fetch(req); } catch {}
    return notHere(slug);
  }
  const net = fetch(req);
  net.catch(() => {});
  try {
    const res = await Promise.race([net, new Promise((r) => setTimeout(r, PAGE_WAIT_MS))]);
    if (res && (res.ok || !want.has(u))) return res;
  } catch {}
  if (!slug || (await songReady(slug))) {
    const hit = await saved(u);
    if (hit) return hit;
  }
  try { return await net; } catch {}
  if (slug) return notHere(slug);
  return (await saved(root)) || Response.error();
}

// Everything else on the list (scores, sounds, font, reader): the saved copy. One not saved yet is saved now (a song's
// score is asked for because the song is open) and answered from the saved copy, or from the network if that fails.
async function file(req, u) {
  const hit = await saved(u);
  if (hit) return hit;
  try {
    await saveFile(u);
    const again = await saved(u);
    if (again) return again;
  } catch {}
  return fetch(req);
}

async function font(req) {
  const cache = await caches.open(FONTS);
  const hit = await cache.match(req.url);
  if (hit) return hit;
  try {
    const res = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
    if (res.ok) await cache.put(req.url, res.clone());
    return res;
  } catch { return Response.error(); }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    const u = pageAddress(req.url);
    const slug = pageSong.get(u);
    // Opening a song saves it, even if the page is closed before its music has loaded.
    if (slug) event.waitUntil(saveSong(slug).catch(() => {}));
    return event.respondWith(page(req, u, slug));
  }
  if (want.has(req.url)) return event.respondWith(file(req, req.url));
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') return event.respondWith(font(req));
});

self.addEventListener('message', (event) => {
  const msg = event.data || {};
  // A page that is open (app/app.js says so whenever this copy takes it over): if it is a song, save the song. This is
  // how a first visit's song is saved (the page came before this copy ran), and a song this copy didn't know yet.
  if (msg.type === 'opened' && event.source && event.source.url) {
    const slug = pageSong.get(pageAddress(event.source.url));
    if (slug) event.waitUntil(saveSong(slug).catch(() => {}));
  }
  // The home page asks which songs open without the internet, to grey out the others while it is offline.
  if (msg.type === 'ready-songs' && event.ports[0]) {
    event.waitUntil(readySongs().then((list) => event.ports[0].postMessage({ songs: list })));
  }
});
