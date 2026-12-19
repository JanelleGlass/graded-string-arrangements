// Offline copy of the site. Keeps the home page, every song (page and score), the music font, the string
// sounds and the music reader (alphaTab) on the device, so everything works without the internet after
// one visit, in the browser or as an app on the home screen.
//
// Written by tools/build_site.py from tools/sw_template.js. Do not edit by hand.
const VERSION = '81e8dc2730';
// Every file kept offline, with a fingerprint of its contents. When a fingerprint changes (a new song, a
// fixed note, a reader change) only that file is fetched again; the rest stay, so adding a song doesn't
// make every student download the 4 MB of string sounds again.
const FILES = {"./": "3e42d76733", "app/app.js": "7ec61290e6", "app/together.js": "bdf6e2344f", "assets/apple-touch-icon.png": "77db2738c9", "assets/font/Bravura.woff2?v=181e0e7c48": "181e0e7c48", "assets/icon-192.png": "f5d3d0f1da", "assets/icon-512.png": "4c288bcc63", "assets/icon-maskable-512.png": "9e90ad9613", "assets/icon.svg": "071a925436", "assets/soundfont/piano-generaluser-sf2.b64.txt?v=c458e89326": "c458e89326", "assets/soundfont/strings-generaluser-sf2.b64.txt?v=bcdca70e5f": "bcdca70e5f", "drone/": "6791275a95", "drone/drone.css?v=2da48d73cc": "2da48d73cc", "drone/drone.js?v=2a064f55fd": "2a064f55fd", "drone/manifest.webmanifest": "980f469d0d", "drone/page.js?v=14d9e88bcb": "14d9e88bcb", "https://cdn.jsdelivr.net/npm/@coderline/alphatab@1.8.4/dist/alphaTab.min.js": "1.8.4", "manifest.webmanifest": "5674dbf617", "sight-reading/": "2c2aab6f40", "sight-reading/flash.css?v=29879216f2": "29879216f2", "sight-reading/flash.js?v=a40d8df33b": "a40d8df33b", "sight-reading/flash/": "9dd6e32e60", "sight-reading/generator.js?v=0446ca08ce": "0446ca08ce", "sight-reading/listen.js?v=788d0e7102": "788d0e7102", "sight-reading/practice.css?v=070e1d18aa": "070e1d18aa", "sight-reading/practice.js?v=f9389e6bb6": "f9389e6bb6", "songs/amazing-grace/": "66b41216b3", "songs/amazing-grace/amazing-grace.xml?v=219bd7842f": "219bd7842f", "songs/auld-lang-syne/": "365d7d63ce", "songs/auld-lang-syne/auld-lang-syne.xml?v=d5be19445d": "d5be19445d", "songs/be-thou-my-vision/": "908a41ac41", "songs/be-thou-my-vision/be-thou-my-vision.xml?v=81909cd40b": "81909cd40b", "songs/count-your-blessings/": "a02a67a087", "songs/count-your-blessings/count-your-blessings.xml?v=ca99282d96": "ca99282d96", "songs/drunken-sailor/": "4e9a72dc54", "songs/drunken-sailor/drunken-sailor.xml?v=aaac021bdd": "aaac021bdd", "songs/joy-to-the-world/": "678daffb80", "songs/joy-to-the-world/joy-to-the-world.xml?v=781fb3c1e5": "781fb3c1e5", "songs/meditation-what-child-viola-cello-level-1-6bx8y3/": "31e7e39b7f", "songs/meditation-what-child-viola-cello-level-1-6bx8y3/meditation-what-child-viola-cello-level-1-6bx8y3.xml?v=76ee3b27c8": "76ee3b27c8", "songs/meditation-what-child-viola-cello-level-2-6bx8y3/": "0d0ff55021", "songs/meditation-what-child-viola-cello-level-2-6bx8y3/meditation-what-child-viola-cello-level-2-6bx8y3.xml?v=90924635dd": "90924635dd", "songs/morning-has-broken/": "dd0e24c190", "songs/morning-has-broken/morning-has-broken.xml?v=49df696b87": "49df696b87", "songs/shout-go-tell-it-viola-cello-level-1-6bx8y3/": "e46ca90bd1", "songs/shout-go-tell-it-viola-cello-level-1-6bx8y3/shout-go-tell-it-viola-cello-level-1-6bx8y3.xml?v=2363210535": "2363210535", "songs/shout-go-tell-it-viola-cello-level-2-6bx8y3/": "bd92f39b28", "songs/shout-go-tell-it-viola-cello-level-2-6bx8y3/shout-go-tell-it-viola-cello-level-2-6bx8y3.xml?v=1bfc287253": "1bfc287253", "songs/silent-night-b-flat/": "bd27a0742c", "songs/silent-night-b-flat/silent-night-b-flat.xml?v=b2637155e5": "b2637155e5", "songs/silent-night/": "32663a861d", "songs/silent-night/silent-night.xml?v=5a37429a52": "5a37429a52", "songs/the-birthday-of-a-king/": "32164e6e90", "songs/the-birthday-of-a-king/the-birthday-of-a-king.xml?v=837bec0bc3": "837bec0bc3", "songs/the-butterfly/": "4e66819277", "songs/the-butterfly/the-butterfly.xml?v=c48ff088b0": "c48ff088b0", "songs/the-first-noel/": "e3534384c1", "songs/the-first-noel/the-first-noel.xml?v=f3562d60b4": "f3562d60b4", "songs/the-wellerman/": "3c35f97a43", "songs/the-wellerman/the-wellerman.xml?v=8905034330": "8905034330", "songs/twinkle-harmony/": "1ab9b03a8e", "songs/twinkle-harmony/twinkle-harmony.xml?v=118f718e94": "118f718e94", "songs/what-child-is-this-epic/": "684f26b485", "songs/what-child-is-this-epic/what-child-is-this-epic.xml?v=e4cb489382": "e4cb489382", "songs/what-child-is-this/": "b6ede36959", "songs/what-child-is-this/what-child-is-this.xml?v=08daf2c0a8": "08daf2c0a8"};
// The page lettering from Google Fonts. Kept as well (Latin letters only), but the site still works
// without it: the pages fall back to the device's own fonts.
const FONT_CSS = ["https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,500;0,600;1,500&family=Figtree:wght@400;500;600;700&display=swap"];

const CACHE = 'gsa-files';
const FONTS = 'gsa-fonts';
const PAGE_WAIT_MS = 3500; // how long a page waits for the network before using the saved copy

const root = new URL('./', self.location).href;
const want = new Map(Object.entries(FILES).map(([u, rev]) => [new URL(u, root).href, rev]));
const keyFor = (url, rev) => url + (url.includes('?') ? '&' : '?') + '__rev=' + rev;

async function inTurn(items, lanes, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) await fn(queue.shift()); }));
}

// A stored page must not remember the redirect it came through, or the browser refuses to show it.
const plain = (res) => (res.redirected ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers }) : res);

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
    const have = new Set((await cache.keys()).map((r) => r.url));
    // Anything missing fails the install, and the browser tries again on the next visit (keeping what it got).
    // 'no-cache': always check with the server, so a changed file is never taken from an old browser copy.
    await inTurn([...want].filter(([u, rev]) => !have.has(keyFor(u, rev))), 4, async ([u, rev]) => {
      const res = await fetch(u, { mode: 'cors', credentials: 'same-origin', cache: 'no-cache' });
      if (!res.ok) throw new Error(`${u}: ${res.status}`);
      await cache.put(keyFor(u, rev), plain(res));
    });
    await saveFonts().catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([...want].map(([u, rev]) => keyFor(u, rev)));
    const cache = await caches.open(CACHE);
    for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req);
    for (const name of await caches.keys()) if (name.startsWith('gsa-') && name !== CACHE && name !== FONTS) await caches.delete(name);
    await self.clients.claim();
  })());
});

const saved = (u) => (want.has(u) ? caches.match(keyFor(u, want.get(u)), { cacheName: CACHE }) : Promise.resolve(undefined));

// Pages: fresh from the network when it answers quickly (so a new song shows up straight away), the saved
// copy when offline or the connection is poor. A page that was never saved falls back to the home page.
async function page(req, u) {
  const net = fetch(req);
  try {
    const res = await Promise.race([net, new Promise((r) => setTimeout(r, PAGE_WAIT_MS))]);
    if (res && (res.ok || !want.has(u))) return res;
  } catch {}
  const hit = await saved(u);
  if (hit) return hit;
  try { return await net; } catch {}
  return (await saved(root)) || Response.error();
}

// Everything else on the list (scores, sounds, font, reader): the saved copy, or the network if it is missing.
async function file(req, u) {
  const hit = await saved(u);
  if (hit) return hit;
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
    url.search = ''; url.hash = '';
    let u = url.href.replace(/\/index\.html$/, '/');
    if (!want.has(u) && want.has(u + '/')) u += '/'; // songs/holy-holy-holy -> songs/holy-holy-holy/
    return event.respondWith(page(req, u));
  }
  if (want.has(req.url)) return event.respondWith(file(req, req.url));
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') return event.respondWith(font(req));
});
