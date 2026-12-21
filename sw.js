// Offline copy of the site. Keeps the home page, every song (page and score), the music font, the string
// sounds and the music reader (alphaTab) on the device, so everything works without the internet after
// one visit, in the browser or as an app on the home screen.
//
// Written by tools/build_site.py from tools/sw_template.js. Do not edit by hand.
const VERSION = '40aa629463';
// Every file kept offline, with a fingerprint of its contents. When a fingerprint changes (a new song, a
// fixed note, a reader change) only that file is fetched again; the rest stay, so adding a song doesn't
// make every student download the 4 MB of string sounds again.
const FILES = {"./": "2c7479db69", "app/app.js": "7ec61290e6", "app/together.js": "bdf6e2344f", "assets/apple-touch-icon.png": "77db2738c9", "assets/font/Bravura.woff2?v=181e0e7c48": "181e0e7c48", "assets/icon-192.png": "f5d3d0f1da", "assets/icon-512.png": "4c288bcc63", "assets/icon-maskable-512.png": "9e90ad9613", "assets/icon.svg": "071a925436", "assets/soundfont/piano-generaluser-sf2.b64.txt?v=c458e89326": "c458e89326", "assets/soundfont/strings-generaluser-sf2.b64.txt?v=bcdca70e5f": "bcdca70e5f", "drone/": "6791275a95", "drone/drone.css?v=2da48d73cc": "2da48d73cc", "drone/drone.js?v=2a064f55fd": "2a064f55fd", "drone/manifest.webmanifest": "980f469d0d", "drone/page.js?v=14d9e88bcb": "14d9e88bcb", "https://cdn.jsdelivr.net/npm/@coderline/alphatab@1.8.4/dist/alphaTab.min.js": "1.8.4", "manifest.webmanifest": "5674dbf617", "sight-reading/": "3fe23317df", "sight-reading/flash.css?v=29879216f2": "29879216f2", "sight-reading/flash.js?v=a40d8df33b": "a40d8df33b", "sight-reading/flash/": "9dd6e32e60", "sight-reading/generator.js?v=0446ca08ce": "0446ca08ce", "sight-reading/listen.js?v=788d0e7102": "788d0e7102", "sight-reading/practice.css?v=070e1d18aa": "070e1d18aa", "sight-reading/practice.js?v=f9389e6bb6": "f9389e6bb6", "songs/amazing-grace/": "66b3a22d54", "songs/amazing-grace/amazing-grace.xml?v=38ea476dfc": "38ea476dfc", "songs/auld-lang-syne/": "ec7640d706", "songs/auld-lang-syne/auld-lang-syne.xml?v=14f65072fe": "14f65072fe", "songs/be-thou-my-vision/": "22cb97585b", "songs/be-thou-my-vision/be-thou-my-vision.xml?v=e4bee01006": "e4bee01006", "songs/count-your-blessings/": "ec7004cbc6", "songs/count-your-blessings/count-your-blessings.xml?v=dd127931e8": "dd127931e8", "songs/dance-of-the-sugar-plum-fairy/": "7e2befe464", "songs/dance-of-the-sugar-plum-fairy/dance-of-the-sugar-plum-fairy.xml?v=5e911174c9": "5e911174c9", "songs/drunken-sailor/": "e453da2082", "songs/drunken-sailor/drunken-sailor.xml?v=bd4d39d557": "bd4d39d557", "songs/go-tell-it-on-the-mountain/": "c61d034186", "songs/go-tell-it-on-the-mountain/go-tell-it-on-the-mountain.xml?v=641888b6ed": "641888b6ed", "songs/jingle-bells/": "f066482e01", "songs/jingle-bells/jingle-bells.xml?v=fe0cf4a015": "fe0cf4a015", "songs/jolly-old-st-nicholas/": "4d607aabd5", "songs/jolly-old-st-nicholas/jolly-old-st-nicholas.xml?v=ee9cd19dac": "ee9cd19dac", "songs/joy-to-the-world/": "001bd64091", "songs/joy-to-the-world/joy-to-the-world.xml?v=c46eab8d5f": "c46eab8d5f", "songs/meditation-what-child-viola-cellos-6bx8y3/": "560f107f13", "songs/meditation-what-child-viola-cellos-6bx8y3/meditation-what-child-viola-cellos-6bx8y3.xml?v=e6cc9ef2f8": "e6cc9ef2f8", "songs/morning-has-broken/": "b5b86d6e2a", "songs/morning-has-broken/morning-has-broken.xml?v=ca83a93b15": "ca83a93b15", "songs/nutcracker-march/": "d451ca25b3", "songs/nutcracker-march/nutcracker-march.xml?v=320256ad60": "320256ad60", "songs/o-christmas-tree/": "559f508480", "songs/o-christmas-tree/o-christmas-tree.xml?v=e4a760d0f0": "e4a760d0f0", "songs/o-holy-night/": "cc81859d66", "songs/o-holy-night/o-holy-night.xml?v=e014a3a059": "e014a3a059", "songs/shout-go-tell-it-viola-cellos-6bx8y3/": "3e61063392", "songs/shout-go-tell-it-viola-cellos-6bx8y3/shout-go-tell-it-viola-cellos-6bx8y3.xml?v=3d0007c70a": "3d0007c70a", "songs/silent-night/": "74137bc4e7", "songs/silent-night/silent-night.xml?v=690b7a82e5": "690b7a82e5", "songs/the-birthday-of-a-king/": "5289451467", "songs/the-birthday-of-a-king/the-birthday-of-a-king.xml?v=9919f14ec3": "9919f14ec3", "songs/the-butterfly/": "3eeeb73319", "songs/the-butterfly/the-butterfly.xml?v=e448aee1d7": "e448aee1d7", "songs/the-first-noel/": "6511c28481", "songs/the-first-noel/the-first-noel.xml?v=7b6ac96593": "7b6ac96593", "songs/the-wellerman/": "b6305d6623", "songs/the-wellerman/the-wellerman.xml?v=2f786e6350": "2f786e6350", "songs/twinkle-harmony/": "5b718f1c46", "songs/twinkle-harmony/twinkle-harmony.xml?v=118f718e94": "118f718e94", "songs/up-on-the-housetop/": "447a1897a3", "songs/up-on-the-housetop/up-on-the-housetop.xml?v=1989079c2a": "1989079c2a", "songs/we-wish-you-a-merry-christmas/": "b0cd553ca5", "songs/we-wish-you-a-merry-christmas/we-wish-you-a-merry-christmas.xml?v=1fba4fc52d": "1fba4fc52d", "songs/what-child-is-this-epic/": "af2efd0c51", "songs/what-child-is-this-epic/what-child-is-this-epic.xml?v=6e674ab3a3": "6e674ab3a3", "songs/what-child-is-this/": "3839707670", "songs/what-child-is-this/what-child-is-this.xml?v=4a7125054c": "4a7125054c"};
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
