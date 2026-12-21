// The app layer: keeps the site on the device so it works without the internet (with sw.js: everything but the songs
// after one visit, and each song once it is opened), greys out the songs that aren't on the device on the home page
// while it is offline, offers an "Install the app" button on the home page, lets iPhones play the music with the
// ringer switch off, and keeps the screen on while music plays or a class plays together (window.gsaKeepAwake).
// Every page loads it in its <head>. It is kept apart from the reader so the reader stays the same
// everywhere it runs (the website, the Claude preview, a future app-store version).
(() => {
  // iPhone and iPad (iOS 17 and later): Safari mutes web audio when the ringer switch is off, unless the
  // page says it plays music. Set before any sound starts. Other browsers don't have this and skip it.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}

  // Keep the screen on (Janelle, 2026-11-19: students' screens went dark in group class). The reader asks while
  // music plays, while this device conducts and while it follows the teacher; the home page while it conducts or
  // waits for the teacher's song (app/together.js). window.gsaKeepAwake(why, on): the screen stays on while any
  // "why" is on. Screen Wake Lock: Chrome and Android 84+, Safari 16.4+ (in the home-screen app only from iOS 18.4;
  // older ones skip it and sleep as before). The browser lets go whenever the page is hidden, so it is asked again
  // when the page shows, and on the next tap where a browser wants one first.
  const awake = { why: new Set(), lock: null, asking: false };
  async function holdScreen() {
    if (!('wakeLock' in navigator) || !awake.why.size || awake.lock || awake.asking || document.visibilityState !== 'visible') return;
    awake.asking = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!awake.why.size) lock.release().catch(() => {}); // no longer wanted by the time it came
      else {
        awake.lock = lock;
        lock.addEventListener('release', () => { if (awake.lock === lock) awake.lock = null; });
      }
    } catch {} finally { awake.asking = false; }
  }
  window.gsaKeepAwake = (why, on) => {
    if (on) awake.why.add(why); else awake.why.delete(why);
    if (awake.why.size) { holdScreen(); return; }
    const lock = awake.lock;
    awake.lock = null;
    if (lock) lock.release().catch(() => {});
  };
  document.addEventListener('visibilitychange', holdScreen);
  addEventListener('pointerdown', holdScreen, true);

  const root = new URL('../', document.currentScript.src); // this file is app/app.js, one folder below the site root
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  // Offline copy. Not inside an app-store wrapper (Capacitor), which carries its own files.
  const offlineCopy = 'serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.Capacitor;
  if (offlineCopy) {
    addEventListener('load', () => {
      navigator.serviceWorker.register(new URL('sw.js', root).href, { scope: root.href }).catch(() => {});
    });
    // The offline copy keeps a song once it is opened (sw.js sees it opened). It can't see the page that a first visit
    // opened, which came before it ran, or a song an older copy didn't know yet, so the page says it is open whenever a
    // copy takes it over (and once now). On a page that isn't a song, sw.js does nothing.
    const opened = () => {
      const sw = navigator.serviceWorker.controller;
      if (sw) sw.postMessage({ type: 'opened' });
    };
    navigator.serviceWorker.addEventListener('controllerchange', opened);
    opened();
    // Once added to the home screen, ask the browser not to clear the saved music when space runs low.
    // (Not in Firefox, which asks the player about it.)
    if (standalone && navigator.storage && navigator.storage.persist && !/Firefox\//.test(navigator.userAgent)) {
      navigator.storage.persist().catch(() => {});
    }
  }

  // Opened from the home screen, the first tap also goes full screen (2026-12-14: students' tablets, a Fire HD 8 in
  // Silk among them, showed the tab bar and address bar over the music). Browsers allow full screen only on a tap, so
  // it waits for one; the tap still does what it always does. "From the home screen": the app's start address
  // (/?source=homescreen, remembered for the rest of the visit in this tab, so it holds from song to song) or the
  // installed app's display mode. Fire OS can't install web apps: Silk's Add to Home Screen is a bookmark, so a
  // bookmark of /?source=homescreen is how a Fire gets this. If full screen drops out (Back, the app left and
  // reopened), the next tap goes back in; if the student leaves it with the ⛶ button, it stays out until they press
  // ⛶ again or come back to the app. In an ordinary tab nothing changes. iPhones have no full screen for pages and
  // skip this; an iPad's home-screen app already has no browser bars, and full screen there would only add Safari's
  // exit button, so it skips it too.
  (() => {
    const page = document.documentElement;
    const enter = page.requestFullscreen ? () => page.requestFullscreen({ navigationUI: 'hide' })
      : page.webkitRequestFullscreen ? () => page.webkitRequestFullscreen() : null;
    if (!enter || !(document.fullscreenEnabled || document.webkitFullscreenEnabled) || navigator.standalone === true) return;
    let fromHome = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
    try {
      if (new URLSearchParams(location.search).get('source') === 'homescreen') sessionStorage.setItem('gsa-homescreen', '1');
      if (sessionStorage.getItem('gsa-homescreen') === '1') fromHome = true;
    } catch {}
    if (!fromHome) return;
    const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    const onButton = (e) => !!(e.target && e.target.closest && e.target.closest('#fullBtn'));
    let declined = false; // left full screen with the ⛶ button
    addEventListener('click', (e) => { if (onButton(e) && isFull()) declined = true; }, true);
    for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { if (isFull()) declined = false; });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') declined = false; });
    const tap = (e) => {
      if (declined || isFull() || onButton(e)) return; // the ⛶ button does its own
      // Only the events a browser counts as a tap: a mouse press, a finger lifting, a key (not Escape).
      if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return;
      if (e.type === 'pointerup' && e.pointerType === 'mouse') return;
      if (e.type === 'keydown' && e.key === 'Escape') return;
      try { Promise.resolve(enter()).catch(() => {}); } catch {}
    };
    for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, tap, { capture: true, passive: true });
  })();

  // Home page without the internet (Janelle, 2026-12-20): the offline copy has only the songs this device has opened,
  // so each song that isn't here is greyed out in its place, its button says "Needs the internet", and a tap says why
  // instead of opening it. Songs that are here open as usual. Back online, every card is as it was. The list of songs
  // here comes from sw.js (only it knows which songs have every file saved).
  if (offlineCopy) document.addEventListener('DOMContentLoaded', () => {
    const cards = [...document.querySelectorAll('a.song')];
    if (!cards.length) return;
    const slugOf = (a) => (new URL(a.href, location.href).pathname.match(/\/songs\/([^/]+)\/?$/) || [])[1];
    const ask = (sw) => new Promise((done) => {
      const ch = new MessageChannel();
      const late = setTimeout(() => done(null), 3000);
      ch.port1.onmessage = (e) => { clearTimeout(late); done((e.data && e.data.songs) || null); };
      sw.postMessage({ type: 'ready-songs' }, [ch.port2]);
    });
    let asked = 0;
    const mark = async () => {
      const turn = ++asked;
      const sw = navigator.serviceWorker.controller;
      const here = navigator.onLine === false && sw ? await ask(sw) : null; // null: online, or no answer
      if (turn !== asked) return; // a newer look is under way
      for (const a of cards) {
        const away = !!here && !here.includes(slugOf(a));
        if (away) a.setAttribute('aria-disabled', 'true'); else a.removeAttribute('aria-disabled');
        const go = a.querySelector('.go');
        if (!go) continue;
        if (!go.dataset.text) go.dataset.text = go.textContent;
        go.textContent = away ? 'Needs the internet' : go.dataset.text;
      }
    };
    let toast = null, hide = 0;
    const say = (text) => {
      if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        toast.setAttribute('role', 'status');
        document.body.appendChild(toast);
      }
      toast.textContent = text;
      toast.classList.add('show');
      clearTimeout(hide);
      hide = setTimeout(() => toast.classList.remove('show'), 4000);
    };
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a.song[aria-disabled="true"]');
      if (!a) return;
      e.preventDefault();
      say('Not on this device yet. Open it once with the internet on, and it stays.');
    });
    addEventListener('online', mark);
    addEventListener('offline', mark);
    addEventListener('pageshow', mark); // back to the home page from a song
    navigator.serviceWorker.addEventListener('controllerchange', mark);
    mark();
  });

  // Home page: an "Install the app" button, shown only where the browser can install it in one tap
  // (Chrome, Edge, Android). iPhones and iPads have no such button; the tip next to it says how.
  let offer = null;
  const button = () => document.getElementById('install');
  const show = () => { const b = button(); if (b) b.hidden = !offer; };
  addEventListener('beforeinstallprompt', (e) => {
    if (!document.getElementById('install') && document.readyState !== 'loading') return; // not the home page
    e.preventDefault();
    offer = e;
    show();
  });
  addEventListener('appinstalled', () => { offer = null; show(); });
  document.addEventListener('DOMContentLoaded', () => {
    const b = button();
    if (!b) return;
    show();
    b.addEventListener('click', async () => {
      if (!offer) return;
      offer.prompt();
      await offer.userChoice.catch(() => {});
      offer = null;
      show();
    });
  });
})();
