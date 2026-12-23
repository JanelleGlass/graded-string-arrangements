// Offline copy of the site. After one visit it keeps the home page, the music reader (alphaTab), the music font, the
// string sounds, the lettering and the sight-reading and Drone pages on the device, and each song (its page and score)
// once a student has opened it, so all of those work without the internet, in the browser or as an app on the home
// screen. Until 2026-12-20 it kept every song; past about 50 MB Janelle chose to keep only the songs a student opens.
//
// Written by tools/build_site.py from tools/sw_template.js. Do not edit by hand.
const VERSION = '3d1731661c';
// The files every device keeps after one visit, with a fingerprint of each one's contents. When a fingerprint changes
// (a reader change, a new home page) only that file is fetched again; the rest stay, so a change doesn't make every
// student download the 4 MB of string sounds again.
const FILES = {"./": "c9896665cf", "app/app.js?v=b331a2afdb": "b331a2afdb", "app/together.js?v=bdf6e2344f": "bdf6e2344f", "assets/apple-touch-icon.png": "77db2738c9", "assets/font/Bravura.woff2?v=181e0e7c48": "181e0e7c48", "assets/icon-192.png": "f5d3d0f1da", "assets/icon-512.png": "4c288bcc63", "assets/icon-maskable-512.png": "9e90ad9613", "assets/icon.svg": "071a925436", "assets/soundfont/strings-generaluser-sf2.b64.txt?v=bcdca70e5f": "bcdca70e5f", "drone/": "5a309ad7aa", "drone/drone.css?v=2da48d73cc": "2da48d73cc", "drone/drone.js?v=2a064f55fd": "2a064f55fd", "drone/manifest.webmanifest": "980f469d0d", "drone/page.js?v=14d9e88bcb": "14d9e88bcb", "https://cdn.jsdelivr.net/npm/@coderline/alphatab@1.8.4/dist/alphaTab.min.js": "1.8.4", "manifest.webmanifest": "5674dbf617", "sight-reading/": "79838f038b", "sight-reading/flash.css?v=29879216f2": "29879216f2", "sight-reading/flash.js?v=a40d8df33b": "a40d8df33b", "sight-reading/flash/": "366cfbb907", "sight-reading/generator.js?v=0446ca08ce": "0446ca08ce", "sight-reading/listen.js?v=788d0e7102": "788d0e7102", "sight-reading/practice.css?v=070e1d18aa": "070e1d18aa", "sight-reading/practice.js?v=f9389e6bb6": "f9389e6bb6"};
// Each song's files (its page and score, and the piano sound for a song with a Piano part), fingerprinted the same way.
// A song is saved when it is opened with the internet on, and stays saved: a new version of the site fetches only the
// changed files of the songs this device has, and nothing of the others.
const SONGS = {"the-first-noel": {"title": "The First Noel", "page": "songs/the-first-noel/", "files": {"songs/the-first-noel/": "59e1bfb8f3", "songs/the-first-noel/the-first-noel.xml?v=7b6ac96593": "7b6ac96593", "assets/soundfont/piano-generaluser-sf2.b64.txt?v=c458e89326": "c458e89326"}}, "what-child-is-this": {"title": "What Child Is This", "page": "songs/what-child-is-this/", "files": {"songs/what-child-is-this/": "824109bce8", "songs/what-child-is-this/what-child-is-this.xml?v=4a7125054c": "4a7125054c", "assets/soundfont/piano-generaluser-sf2.b64.txt?v=c458e89326": "c458e89326"}}, "what-child-is-this-epic": {"title": "What Child Is This \u2014 Epic", "page": "songs/what-child-is-this-epic/", "files": {"songs/what-child-is-this-epic/": "0b48ef817d", "songs/what-child-is-this-epic/what-child-is-this-epic.xml?v=a614c24b05": "a614c24b05"}}, "joy-to-the-world": {"title": "Joy to the World", "page": "songs/joy-to-the-world/", "files": {"songs/joy-to-the-world/": "6b9fc092f5", "songs/joy-to-the-world/joy-to-the-world.xml?v=c46eab8d5f": "c46eab8d5f", "assets/soundfont/piano-generaluser-sf2.b64.txt?v=c458e89326": "c458e89326"}}, "the-birthday-of-a-king": {"title": "The Birthday of a King", "page": "songs/the-birthday-of-a-king/", "files": {"songs/the-birthday-of-a-king/": "c021554686", "songs/the-birthday-of-a-king/the-birthday-of-a-king.xml?v=9919f14ec3": "9919f14ec3"}}, "silent-night": {"title": "Silent Night", "page": "songs/silent-night/", "files": {"songs/silent-night/": "0f2005ab03", "songs/silent-night/silent-night.xml?v=690b7a82e5": "690b7a82e5", "assets/soundfont/piano-generaluser-sf2.b64.txt?v=c458e89326": "c458e89326"}}, "jolly-old-st-nicholas": {"title": "Jolly Old St. Nicholas", "page": "songs/jolly-old-st-nicholas/", "files": {"songs/jolly-old-st-nicholas/": "5c35d56bcf", "songs/jolly-old-st-nicholas/jolly-old-st-nicholas.xml?v=ee9cd19dac": "ee9cd19dac"}}, "up-on-the-housetop": {"title": "Up on the Housetop", "page": "songs/up-on-the-housetop/", "files": {"songs/up-on-the-housetop/": "328b256406", "songs/up-on-the-housetop/up-on-the-housetop.xml?v=1989079c2a": "1989079c2a"}}, "jingle-bells": {"title": "Jingle Bells", "page": "songs/jingle-bells/", "files": {"songs/jingle-bells/": "1755f11943", "songs/jingle-bells/jingle-bells.xml?v=fe0cf4a015": "fe0cf4a015"}}, "o-holy-night": {"title": "O Holy Night", "page": "songs/o-holy-night/", "files": {"songs/o-holy-night/": "e738e95e17", "songs/o-holy-night/o-holy-night.xml?v=e014a3a059": "e014a3a059"}}, "go-tell-it-on-the-mountain": {"title": "Go Tell It on the Mountain", "page": "songs/go-tell-it-on-the-mountain/", "files": {"songs/go-tell-it-on-the-mountain/": "d133795e12", "songs/go-tell-it-on-the-mountain/go-tell-it-on-the-mountain.xml?v=641888b6ed": "641888b6ed"}}, "o-christmas-tree": {"title": "O Christmas Tree", "page": "songs/o-christmas-tree/", "files": {"songs/o-christmas-tree/": "f13e9a5662", "songs/o-christmas-tree/o-christmas-tree.xml?v=e4a760d0f0": "e4a760d0f0"}}, "dance-of-the-sugar-plum-fairy": {"title": "Dance of the Sugar Plum Fairy", "page": "songs/dance-of-the-sugar-plum-fairy/", "files": {"songs/dance-of-the-sugar-plum-fairy/": "ee38774591", "songs/dance-of-the-sugar-plum-fairy/dance-of-the-sugar-plum-fairy.xml?v=f74528c94b": "f74528c94b"}}, "we-wish-you-a-merry-christmas": {"title": "We Wish You a Merry Christmas", "page": "songs/we-wish-you-a-merry-christmas/", "files": {"songs/we-wish-you-a-merry-christmas/": "eaa3e68f26", "songs/we-wish-you-a-merry-christmas/we-wish-you-a-merry-christmas.xml?v=1fba4fc52d": "1fba4fc52d"}}, "nutcracker-march": {"title": "Nutcracker March", "page": "songs/nutcracker-march/", "files": {"songs/nutcracker-march/": "ed14506d9c", "songs/nutcracker-march/nutcracker-march.xml?v=320256ad60": "320256ad60"}}, "count-your-blessings": {"title": "Count Your Blessings", "page": "songs/count-your-blessings/", "files": {"songs/count-your-blessings/": "3806d06b8a", "songs/count-your-blessings/count-your-blessings.xml?v=dd127931e8": "dd127931e8"}}, "morning-has-broken": {"title": "Morning Has Broken", "page": "songs/morning-has-broken/", "files": {"songs/morning-has-broken/": "ccd3f5db05", "songs/morning-has-broken/morning-has-broken.xml?v=ca83a93b15": "ca83a93b15"}}, "amazing-grace": {"title": "Amazing Grace", "page": "songs/amazing-grace/", "files": {"songs/amazing-grace/": "62584921ac", "songs/amazing-grace/amazing-grace.xml?v=38ea476dfc": "38ea476dfc"}}, "be-thou-my-vision": {"title": "Be Thou My Vision", "page": "songs/be-thou-my-vision/", "files": {"songs/be-thou-my-vision/": "00a7337ffa", "songs/be-thou-my-vision/be-thou-my-vision.xml?v=e4bee01006": "e4bee01006"}}, "jesu-joy-of-mans-desiring": {"title": "Jesu, Joy of Man's Desiring", "page": "songs/jesu-joy-of-mans-desiring/", "files": {"songs/jesu-joy-of-mans-desiring/": "c84c979b97", "songs/jesu-joy-of-mans-desiring/jesu-joy-of-mans-desiring.xml?v=e6199b6945": "e6199b6945"}}, "twinkle-harmony": {"title": "Twinkle Harmony", "page": "songs/twinkle-harmony/", "files": {"songs/twinkle-harmony/": "1d5b9f4b9b", "songs/twinkle-harmony/twinkle-harmony.xml?v=118f718e94": "118f718e94"}}, "drunken-sailor": {"title": "Drunken Sailor", "page": "songs/drunken-sailor/", "files": {"songs/drunken-sailor/": "c209e62c7c", "songs/drunken-sailor/drunken-sailor.xml?v=bd4d39d557": "bd4d39d557"}}, "the-wellerman": {"title": "The Wellerman", "page": "songs/the-wellerman/", "files": {"songs/the-wellerman/": "7ae6d39ed2", "songs/the-wellerman/the-wellerman.xml?v=2f786e6350": "2f786e6350"}}, "the-butterfly": {"title": "The Butterfly", "page": "songs/the-butterfly/", "files": {"songs/the-butterfly/": "6616a8cb6e", "songs/the-butterfly/the-butterfly.xml?v=9017268461": "9017268461", "assets/soundfont/piano-generaluser-sf2.b64.txt?v=c458e89326": "c458e89326"}}, "auld-lang-syne": {"title": "Auld Lang Syne", "page": "songs/auld-lang-syne/", "files": {"songs/auld-lang-syne/": "4ee910c112", "songs/auld-lang-syne/auld-lang-syne.xml?v=14f65072fe": "14f65072fe"}}, "everybody-starts-somewhere": {"title": "Everybody Starts Somewhere", "page": "songs/everybody-starts-somewhere/", "files": {"songs/everybody-starts-somewhere/": "82537bf8ca", "songs/everybody-starts-somewhere/everybody-starts-somewhere.xml?v=c2eadfd62c": "c2eadfd62c"}}, "meditation-what-child-viola-cellos-6bx8y3": {"title": "Meditation on \u201cWhat Child Is This\u201d \u2014 viola solo with cello", "page": "songs/meditation-what-child-viola-cellos-6bx8y3/", "files": {"songs/meditation-what-child-viola-cellos-6bx8y3/": "f3cdb4931d", "songs/meditation-what-child-viola-cellos-6bx8y3/meditation-what-child-viola-cellos-6bx8y3.xml?v=e6cc9ef2f8": "e6cc9ef2f8"}}, "shout-go-tell-it-viola-cellos-6bx8y3": {"title": "Shout on \u201cGo, Tell It on the Mountain\u201d \u2014 viola solo with cello", "page": "songs/shout-go-tell-it-viola-cellos-6bx8y3/", "files": {"songs/shout-go-tell-it-viola-cellos-6bx8y3/": "fa8a38e233", "songs/shout-go-tell-it-viola-cellos-6bx8y3/shout-go-tell-it-viola-cellos-6bx8y3.xml?v=3d0007c70a": "3d0007c70a"}}};
// The page lettering from Google Fonts. Kept as well (Latin letters only), but the site still works
// without it: the pages fall back to the device's own fonts.
const FONT_CSS = ["https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,500;0,600;1,500&family=Figtree:wght@400;500;600;700&display=swap"];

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
