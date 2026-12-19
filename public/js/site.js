// thrillwave.com: progressive enhancements. Every page works without this file;
// it adds the mobile menu, video lightbox, header background video, scroll reveals and background form posts.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Visitors who asked for less motion or data saving get still images instead of autoplaying video
const quietVideo = reduceMotion || navigator.connection?.saveData;
if (quietVideo) document.documentElement.classList.add('quiet-video'); // keeps the homepage hero's thumbnail for them (site.css)

// Easter egg for the curious: a note in the browser's developer console (Oct 12, 2026)
console.log(
  '%cTHRILL WAVE%c\n\nyou\'re the kind of person who opens the console.\nwe should talk.\n\nhi@thrillwave.com\n',
  'font: 800 28px/1.1 "League Spartan", system-ui, sans-serif; color: #ff0000; letter-spacing: .04em;',
  'font: 500 13px/1.5 ui-monospace, Menlo, monospace; color: inherit;'
);

// Embedded players (YouTube, Vimeo) talk to the page with postMessage, usually as JSON strings
const YT = 'https://www.youtube-nocookie.com';
const VIMEO = 'https://player.vimeo.com';
const playerMessage = (e) => {
  if (typeof e.data !== 'string') return e.data;
  try { return JSON.parse(e.data); } catch { return null; }
};
// Vimeo players announce "ready"; ask them for play/progress events, then call onPlay(box) once footage is really running
const PLAY_EVENTS = ['play', 'timeupdate', 'playProgress'];
function onVimeoPlaying(boxes, frameOf, onPlay, onReady) {
  addEventListener('message', (e) => {
    if (e.origin !== VIMEO) return;
    const box = boxes.find((b) => frameOf(b)?.contentWindow === e.source);
    if (!box) return;
    const data = playerMessage(e);
    if (data?.event === 'ready') {
      for (const value of PLAY_EVENTS) e.source.postMessage(JSON.stringify({ method: 'addEventListener', value }), VIMEO);
      onReady?.(box);
    } else if (PLAY_EVENTS.includes(data?.event)) onPlay(box, data);
  });
}

// ---------------------------------------------------------------------------
// Mobile menu
// ---------------------------------------------------------------------------
const toggle = $('.nav-toggle');
const nav = $('#site-nav');
if (toggle && nav) {
  const header = $('.site-header');
  const body = document.body;
  let closing;
  const setMenu = (open) => {
    const wasOpen = nav.classList.contains('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('is-open', open);
    body.classList.toggle('nav-open', open);
    // Keep the header's own blur off until the drawer and dimmer have finished fading out (see site.css)
    clearTimeout(closing);
    body.classList.toggle('nav-closing', wasOpen && !open);
    if (wasOpen && !open) closing = setTimeout(() => body.classList.remove('nav-closing'), 400);
  };
  // Leaving the page from the menu: give the header its page-transition name back so it stays put
  addEventListener('pageswap', () => { if (header && !header.classList.contains('is-docked')) header.style.viewTransitionName = 'site-header'; });
  addEventListener('pageshow', (e) => { if (header) header.style.viewTransitionName = ''; if (e.persisted) setMenu(false); });
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
  // Tapping the dimmed page around the menu card closes it
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
  matchMedia('(min-width: 761px)').addEventListener('change', (e) => e.matches && setMenu(false));
}

// ---------------------------------------------------------------------------
// Menu dropdowns: a group's name (a button, not a link) opens it (laptops: a panel under the item, also opened by hovering;
// phones: the links expand inside the drawer). One group open at a time; Escape or a click elsewhere closes it.
// ---------------------------------------------------------------------------
const subToggles = $$('.site-nav__toggle');
if (subToggles.length) {
  const setGroup = (btn, open) => {
    btn.setAttribute('aria-expanded', String(open));
    btn.parentElement.classList.toggle('is-open', open);
  };
  const closeGroups = (except) => subToggles.forEach((b) => b !== except && setGroup(b, false));
  subToggles.forEach((btn) => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    closeGroups(btn);
    setGroup(btn, open);
  }));
  // The group of the page you're on starts expanded in the phone drawer
  if (matchMedia('(max-width: 760px)').matches) {
    const here = subToggles.find((b) => b.parentElement.classList.contains('is-here'));
    if (here) setGroup(here, true);
  }
  document.addEventListener('click', (e) => {
    // A link in a panel (even to a spot on this same page) or a click outside the menu closes it
    if (matchMedia('(min-width: 761px)').matches && (!e.target.closest('.has-sub') || e.target.closest('.site-nav__sub a'))) closeGroups();
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = subToggles.find((b) => b.getAttribute('aria-expanded') === 'true');
    if (open && matchMedia('(min-width: 761px)').matches) { setGroup(open, false); open.focus(); }
  });
}

// ---------------------------------------------------------------------------
// Phones: stop the rubber-band bounce past the footer (which looked like empty white
// page) while keeping pull-down-to-refresh at the top. CSS can only turn both off, so
// this only cancels an upward swipe once the page is already at the very bottom.
// ---------------------------------------------------------------------------
if (matchMedia('(pointer: coarse)').matches) {
  let lastY = 0;
  addEventListener('touchstart', (e) => { lastY = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', (e) => {
    const y = e.touches[0].clientY;
    const pushingUp = y < lastY;
    lastY = y;
    if (!pushingUp || e.touches.length > 1 || !e.cancelable) return;
    if (e.target.closest?.('dialog, .chip-nav, iframe')) return;
    const root = document.scrollingElement || document.documentElement;
    if (root.scrollTop + innerHeight >= root.scrollHeight - 1) e.preventDefault();
  }, { passive: false });
}

// ---------------------------------------------------------------------------
// "Call / text" in the header: on a computer the first click shows the number
// (a second click dials, e.g. via FaceTime); on phones it dials straight away.
// ---------------------------------------------------------------------------
$$('[data-reveal-phone]').forEach((a) => a.addEventListener('click', (e) => {
  if (a.dataset.revealed || matchMedia('(pointer: coarse)').matches) return;
  e.preventDefault();
  a.dataset.revealed = '1';
  a.textContent = a.dataset.revealPhone;
  a.setAttribute('aria-label', `Call or text ${a.dataset.revealPhone}`);
}));

// ---------------------------------------------------------------------------
// Matrix easter egg analytics: record red / blue pill choices with a tiny first-party beacon.
// A random browser ID in localStorage distinguishes first-time from returning browsers; it is
// not tied to a name/email and is never sent anywhere except our own /api/pill endpoint.
// ---------------------------------------------------------------------------
const pillChoices = $$('[data-pill-choice]');
// Team browsers can opt out from the dashboard at /construct, so our own clicks don't count.
let pillIgnored = false;
try { pillIgnored = localStorage.getItem('tw_pill_ignore') === '1'; } catch { /* storage blocked */ }
if (pillChoices.length && !pillIgnored) {
  const randomId = () => crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const visitorKey = 'tw_visitor_v1';
  const sessionKey = 'tw_session_v1';
  let visitorId;
  let sessionId;
  let firstVisit = false;

  try {
    visitorId = localStorage.getItem(visitorKey);
    if (!visitorId) {
      firstVisit = true;
      visitorId = randomId();
      localStorage.setItem(visitorKey, visitorId);
    }
  } catch {
    firstVisit = true;
    visitorId = randomId();
  }

  try {
    sessionId = sessionStorage.getItem(sessionKey);
    if (!sessionId) {
      sessionId = randomId();
      sessionStorage.setItem(sessionKey, sessionId);
    }
  } catch {
    sessionId = randomId();
  }

  const loadedAt = performance.now();
  const params = new URLSearchParams(location.search);
  let referrerHost = '';
  try {
    const host = document.referrer ? new URL(document.referrer).hostname : '';
    if (host && host !== location.hostname && host !== `www.${location.hostname}`) referrerHost = host;
  } catch { /* malformed referrer: leave blank */ }

  const device = navigator.userAgentData?.mobile
    ? 'mobile'
    : innerWidth < 700
      ? 'mobile'
      : innerWidth < 1100
        ? 'tablet'
        : 'desktop';

  const sendChoice = (choice) => {
    const payload = {
      event_id: randomId(),
      visitor_id: visitorId,
      session_id: sessionId,
      choice,
      first_visit: firstVisit,
      elapsed_ms: Math.max(0, Math.round(performance.now() - loadedAt)),
      device,
      referrer_host: referrerHost,
      utm_source: params.get('utm_source') || '',
      utm_medium: params.get('utm_medium') || '',
      utm_campaign: params.get('utm_campaign') || '',
      page: location.pathname,
    };
    fetch('/api/pill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  };

  // One event per page view and pill, so double clicks and back-button returns don't inflate counts.
  const sent = new Set();
  const onPick = (pill) => (e) => {
    if (e.type === 'auxclick' && e.button !== 1) return; // middle click opens a new tab: still a choice
    const choice = pill.dataset.pillChoice;
    if (sent.has(choice)) return;
    sent.add(choice);
    sendChoice(choice);
  };
  pillChoices.forEach((pill) => {
    pill.addEventListener('click', onPick(pill));
    pill.addEventListener('auxclick', onPick(pill));
  });
  // Coming back with the browser's Back button restores the page from memory: treat it as a fresh view.
  addEventListener('pageshow', (e) => { if (e.persisted) sent.clear(); });
}
// ---------------------------------------------------------------------------
// Red pill press, on the Contact page since Dec 18, 2026 (site.css "Hover and press"): the button squeezes in while held and fires a ring
// of light outward. The red pill waits a beat before leaving for the terminal site so the ring
// is seen (the choice beacon above uses keepalive, so it still goes out).
// ---------------------------------------------------------------------------
$$('.pill-row .pill').forEach((btn) => {
  const release = () => btn.classList.remove('is-pressed');
  btn.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    btn.classList.add('is-pressed');
    if (reduceMotion) return;
    const ring = document.createElement('span');
    ring.className = 'pill__ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.addEventListener('animationend', () => ring.remove(), { once: true });
    btn.append(ring);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => btn.addEventListener(t, release));
  if (btn.dataset.pillChoice === 'red' && !reduceMotion) {
    btn.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
      e.preventDefault();
      setTimeout(() => { location.href = btn.href; }, 260);
    });
  }
});
// ---------------------------------------------------------------------------
// Homepage hero: the neon line under Keep scrolling runs from the button down to just above 01's kicker
// ---------------------------------------------------------------------------
const trail = $('.pill-trail');
const trailEnd = $('#who-we-are');
if (trail && trailEnd) {
  // Measured from 01's own edge plus its top padding (where the kicker sits), so the kicker's entrance motion doesn't skew it
  const fit = () => {
    const kickerTop = trailEnd.getBoundingClientRect().top + parseFloat(getComputedStyle(trailEnd).paddingTop);
    trail.style.height = `${Math.max(0, Math.round(kickerTop - trail.getBoundingClientRect().top - 22))}px`;
  };
  fit();
  addEventListener('resize', fit);
  addEventListener('load', fit);
  document.fonts?.ready.then(fit);
  setTimeout(fit, 1300); // again once the hero's rise-in motion has settled
}

// ---------------------------------------------------------------------------
// Homepage rail (Dec 18, 2026): the neon line carries on below 01, one segment in each gap between sections,
// on the same vertical as Keep scrolling, ending in the Write to us button (site.css "Homepage rail").
// Positions come from offsetTop/offsetLeft, so the sections' rise-in motion doesn't throw them off.
// ---------------------------------------------------------------------------
const railFrom = trail && $('.hero .pill-row .btn');
const railEnd = $('main .cta--ender .btn--red');
if (railFrom && railEnd && trailEnd) {
  const pos = (el) => { let x = 0; let y = 0; for (let n = el; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y }; };
  const pad = (el, side) => parseFloat(getComputedStyle(el)[`padding${side}`]) || 0;
  const layer = document.createElement('div');
  layer.className = 'rail';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  const seen = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px' })
    : null;
  let segs = [];
  const draw = () => {
    const x = pos(railFrom).x + railFrom.offsetWidth / 2 - pos(layer.offsetParent || document.body).x;
    const top0 = pos(layer.offsetParent || document.body).y;
    const runs = [];
    // Gaps between sections: from the bottom of one section's content to just above the next one's first line
    const secs = [...$$('main > section')];
    for (let i = secs.indexOf(trailEnd); i > -1 && i < secs.length - 1; i += 1) {
      const a = secs[i];
      const b = secs[i + 1];
      const from = pos(a).y + a.offsetHeight - pad(a, 'Bottom');
      const to = pos(b).y + pad(b, 'Top') - 22;
      if (to - from > 24) runs.push([from, to]);
    }
    // Last one: from the Start a project text into the top of Write to us
    const before = railEnd.previousElementSibling;
    if (before) {
      const from = pos(before).y + before.offsetHeight + 12;
      const to = pos(railEnd).y;
      if (to - from > 8) runs.push([from, to]);
    }
    while (segs.length > runs.length) segs.pop().remove();
    runs.forEach(([from, to], i) => {
      let seg = segs[i];
      if (!seg) {
        seg = document.createElement('span');
        seg.className = 'rail-seg';
        seg.style.setProperty('--beat', `${(i % 6) * 0.5}s`);
        layer.append(seg);
        segs.push(seg);
        if (seen) seen.observe(seg); else seg.classList.add('is-in');
      }
      seg.style.left = `${Math.round(x)}px`;
      seg.style.top = `${Math.round(from - top0)}px`;
      seg.style.height = `${Math.round(to - from)}px`;
    });
  };
  let queued = false;
  const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
  draw();
  addEventListener('resize', redraw);
  addEventListener('load', redraw);
  document.fonts?.ready.then(redraw);
  if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(document.querySelector('main'));
}

// ---------------------------------------------------------------------------
// Header gets a soft shadow once the page scrolls
// ---------------------------------------------------------------------------
const header = $('.site-header');
if (header) {
  let ticking = false;
  // Phones: the bar docks at the bottom of the screen once you start scrolling and returns to the top
  // when you scroll back up to the top (a small gap between the two points stops it flickering)
  const phone = matchMedia('(max-width: 760px)');
  let undockTimer;
  const update = () => {
    header.classList.toggle('is-scrolled', scrollY > 8);
    const docked = header.classList.contains('is-docked');
    const dock = phone.matches && (docked ? scrollY > 8 : scrollY > 24);
    if (dock !== docked && !document.body.classList.contains('nav-open')) {
      header.classList.toggle('is-docked', dock);
      clearTimeout(undockTimer);
      header.classList.toggle('just-undocked', !dock);
      if (!dock) undockTimer = setTimeout(() => header.classList.remove('just-undocked'), 350);
    }
    ticking = false;
  };
  phone.addEventListener('change', update);
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

// ---------------------------------------------------------------------------
// Video lightbox: any link with data-youtube / data-vimeo plays in a <dialog>.
// Cmd/Ctrl-click still opens YouTube in a new tab; without JS the link just goes to YouTube.
// ---------------------------------------------------------------------------
let dialog;
function getDialog() {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.innerHTML =
    '<button class="lightbox__close" type="button" aria-label="Close video"></button>' +
    '<div class="lightbox__frame"></div><p class="lightbox__title"></p>';
  document.body.append(dialog);
  $('.lightbox__close', dialog).addEventListener('click', () => dialog.close());
  // Click on the dimmed backdrop (outside the player) closes it
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  // Stop playback when closed
  dialog.addEventListener('close', () => $('.lightbox__frame', dialog).replaceChildren());
  return dialog;
}

document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-youtube], [data-vimeo]');
  if (!trigger || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (typeof HTMLDialogElement !== 'function') return;
  e.preventDefault();

  const { youtube, vimeo, title = 'Video' } = trigger.dataset;
  const iframe = document.createElement('iframe');
  iframe.src = youtube
    ? `${YT}/embed/${youtube}?autoplay=1&rel=0&playsinline=1`
    : `${VIMEO}/video/${vimeo}?autoplay=1&dnt=1`;
  iframe.title = title;
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;

  const d = getDialog();
  d.setAttribute('aria-label', title);
  $('.lightbox__frame', d).replaceChildren(iframe);
  $('.lightbox__title', d).textContent = title;
  d.showModal();
});

// ---------------------------------------------------------------------------
// Autoplay tiles (data-autoplay): the player is only added once half the tile is on screen, so it costs
// nothing at page load. It plays muted in place (never in the lightbox) and pauses when scrolled away.
// A 16:9 tile gets the normal player controls. A cropped tile (portrait or zoomed past letterbox bars)
// fills the tile as a silent preview with no controls: clicking it swaps in the full player (uncropped,
// with sound and controls) from the top. Reduced-motion and data-saver visitors get the still until they click it.
// ---------------------------------------------------------------------------
const autoTiles = $$('[data-autoplay]');
if (autoTiles.length) {
  const players = new Map(); // tile -> { frame, native, muted }
  const visible = new Set();
  // YouTube reports its state once we're listening: fade the player in a moment after it really starts
  // (which also hides its opening title card)
  addEventListener('message', (e) => {
    if (e.origin !== YT) return;
    const data = playerMessage(e);
    const tile = [...players].find(([, p]) => p.frame.contentWindow === e.source)?.[0];
    if (!tile || data?.info?.playerState === undefined) return;
    players.get(tile).state = data.info.playerState;
    if (data.info.playerState === 1 && !tile.classList.contains('is-playing')) setTimeout(() => tile.classList.add('is-playing'), 1200);
  });
  const command = (tile, action, arg) => {
    const p = players.get(tile);
    if (!p?.frame.contentWindow) return;
    if (tile.dataset.youtube) {
      const func = { play: 'playVideo', pause: 'pauseVideo', mute: 'mute', unmute: 'unMute', restart: 'seekTo' }[action];
      p.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: action === 'restart' ? [0, true] : [] }), YT);
    } else {
      const msg = { play: { method: 'play' }, pause: { method: 'pause' }, mute: { method: 'setMuted', value: true },
        unmute: { method: 'setMuted', value: false }, restart: { method: 'setCurrentTime', value: 0 } }[action];
      if (action === 'unmute') p.frame.contentWindow.postMessage(JSON.stringify({ method: 'setVolume', value: 1 }), VIMEO);
      p.frame.contentWindow.postMessage(JSON.stringify(msg), VIMEO);
    }
  };
  const start = (tile, { sound = false, full = false } = {}) => {
    if (players.has(tile)) return;
    const native = full || (!tile.classList.contains('video--zoom') && Math.abs(tile.clientWidth / tile.clientHeight - 16 / 9) < 0.06);
    const { youtube, vimeo, title = 'Video' } = tile.dataset;
    const mute = sound ? 0 : 1;
    const frame = document.createElement('iframe');
    frame.src = youtube
      ? `${YT}/embed/${youtube}?autoplay=1&mute=${mute}&playsinline=1&loop=1&playlist=${youtube}&rel=0&iv_load_policy=3&cc_load_policy=0&enablejsapi=1&controls=${native ? 1 : 0}`
      : `${VIMEO}/video/${vimeo}?autoplay=1&muted=${mute}&loop=1&autopause=0&dnt=1&title=0&byline=0&portrait=0${native ? '' : '&controls=0'}`;
    frame.title = title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    if (!native) frame.tabIndex = -1;
    const box = document.createElement('span');
    box.className = 'video__player';
    box.append(frame);
    tile.append(box);
    tile.classList.add(native ? 'is-native' : 'is-cropped', sound ? 'is-sound' : 'is-muted');
    players.set(tile, { frame, native, muted: !sound });
    frame.addEventListener('load', () => {
      if (youtube) {
        // YouTube often ignores autoplay=1 in an embed, so ask it to play once it's ready, and listen for its state
        frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: youtube }), YT);
        let tries = 0;
        const nudge = setInterval(() => {
          const p = players.get(tile);
          if (p.state === 1 || ++tries > 15) return clearInterval(nudge);
          frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: youtube }), YT);
          if (visible.has(tile) || sound) command(tile, 'play');
        }, 700);
      } else setTimeout(() => tile.classList.add('is-playing'), native ? 600 : 2000);
    }, { once: true });
    if (!native) tile.setAttribute('aria-label', `${sound ? 'Mute' : 'Play with sound'}: ${title}`);
  };
  for (const tile of autoTiles) {
    tile.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const p = players.get(tile);
      if (p?.native) return;
      // Clicking the muted preview swaps it for the full player: uncropped, with sound and the usual controls, from the top
      if (p) { p.frame.parentElement.remove(); players.delete(tile); tile.classList.remove('is-cropped', 'is-muted', 'is-playing'); }
      start(tile, { sound: true, full: true });
      tile.setAttribute('aria-label', tile.dataset.title || 'Video');
    });
  }
  if ('IntersectionObserver' in window && !quietVideo) {
    const watch = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target: tile } of entries) {
        if (isIntersecting) visible.add(tile); else visible.delete(tile);
        if (!players.has(tile)) { if (isIntersecting) start(tile); continue; }
        command(tile, isIntersecting ? 'play' : 'pause');
      }
    }, { threshold: 0.5 });
    const begin = () => autoTiles.forEach((t) => watch.observe(t));
    if (document.readyState === 'complete') begin();
    else addEventListener('load', begin, { once: true });
  }
}

// ---------------------------------------------------------------------------
// Background videos (Home hero, SITREP strip, the vertical clip beside 01 and the closing block): a muted, looping Vimeo player in
// background mode, added after the page has loaded so it never slows the first paint.
// The poster (the video's thumbnail) stays underneath until the video is playing.
// Visitors who ask for reduced motion or data saving keep the still image.
// ---------------------------------------------------------------------------
const bgVideos = $$('[data-vimeo-bg]');
// The header video's player is already in the HTML; reduced-motion and data-saver visitors keep the still instead
if (quietVideo) bgVideos.forEach((box) => $('iframe', box)?.remove());
// Homepage hero order: the headline types on a black screen, then the buttons, menu bar, neon line and clip all
// arrive together, the same moment. The clip's player loads while the headline types but is held paused on its
// first frame, so when the reveal comes it starts from the very beginning and fades in with everything else
// (on phones, a player left running early showed up near the end of the clip).
const heroTyping = !reduceMotion && 'IntersectionObserver' in window && $('.page-typed .hero__content > .hero__stack');
let heroGo = !heroTyping;
let startHero = null;
const isHeroClip = (box) => heroTyping && box.closest('.hero--home');
if (heroTyping) {
  const go = () => {
    if (heroGo) return;
    heroGo = true;
    startHero?.();
  };
  // Same moment the buttons and menu bar come in (see "pills-wait" below)
  heroTyping.addEventListener('tw:typed', () => setTimeout(go, 260), { once: true });
  setTimeout(go, 9000);
}
if (bgVideos.length && !quietVideo) {
  const send = (box, msg) => $('iframe', box)?.contentWindow?.postMessage(JSON.stringify(msg), VIMEO);
  // Hero clip: held paused at 0:00 until the reveal, then played from the top and shown at once (it fades in with the buttons)
  const heroReady = new Set();
  const playHero = (box) => {
    send(box, { method: 'setCurrentTime', value: 0 });
    send(box, { method: 'play' });
    box.classList.add('is-playing');
  };
  const show = (box, data) => {
    if (isHeroClip(box)) {
      if (!heroGo) { if (data?.event !== 'pause') send(box, { method: 'pause' }); return; } // keep it parked until the reveal
      if (!heroReady.has(box) && !(data?.data?.seconds > 0)) return; // late player: wait for real footage
    }
    box.classList.add('is-playing');
  };
  const onReady = (box) => {
    if (!isHeroClip(box)) return;
    heroReady.add(box);
    if (heroGo) playHero(box);
    else { send(box, { method: 'pause' }); send(box, { method: 'setCurrentTime', value: 0 }); const prev = startHero; startHero = () => { prev?.(); playHero(box); }; } // every hero video starts together (header film and pre-roll)
  };
  onVimeoPlaying(bgVideos, (box) => $('iframe', box), show, onReady);
  const start = (boxes) => boxes.forEach((box) => {
    // Already in the HTML (header video): just make sure it shows even if the player's events never arrive
    if ($('iframe', box)) { setTimeout(() => show(box), 1800); return; }
    const frame = document.createElement('iframe');
    frame.className = 'bg-video__frame';
    frame.src = `${VIMEO}/video/${box.dataset.vimeoBg}?background=1&autoplay=1&loop=1&muted=1&autopause=0&playsinline=1&dnt=1`;
    frame.title = box.dataset.title || 'Background video';
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    // Fallback if the player's events don't arrive: its background is transparent, so the poster shows through.
    // The hero clip gets a longer wait, since it has no poster underneath.
    frame.addEventListener('load', () => setTimeout(() => { if (!isHeroClip(box) || heroGo) box.classList.add('is-playing'); }, isHeroClip(box) ? 5000 : 1500), { once: true });
    box.append(frame);
  });
  // Each player is added once its box is near the screen (after the page has loaded), so below-the-fold clips cost nothing up front
  const begin = () => {
    if (!('IntersectionObserver' in window)) return start(bgVideos);
    const near = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) { near.unobserve(target); start([target]); }
    }, { rootMargin: '400px 0px' });
    bgVideos.forEach((box) => near.observe(box));
  };
  // Start right away (site.js is deferred, so the page is already parsed): the hero video shouldn't wait
  // for every image and font on the page to finish loading.
  begin();
}

// ---------------------------------------------------------------------------
// Homepage reel: starts playing (muted, with controls to unmute) once half of it is
// on screen, pauses when scrolled away. Until then, or for reduced-motion / data-saver
// visitors, it's a thumbnail that opens the lightbox player.
// ---------------------------------------------------------------------------
const reels = $$('[data-vimeo-inline]');
if (reels.length && 'IntersectionObserver' in window && !quietVideo) {
  const send = (frame, msg) => frame.contentWindow?.postMessage(JSON.stringify(msg), VIMEO);
  onVimeoPlaying(reels, (box) => $('.reel__frame', box), (box) => box.classList.add('is-playing'));
  const watch = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target: box } of entries) {
      let frame = $('.reel__frame', box);
      if (!isIntersecting) { if (frame) send(frame, { method: 'pause' }); continue; }
      if (frame) { send(frame, { method: 'play' }); continue; }
      frame = document.createElement('iframe');
      frame.className = 'reel__frame';
      frame.src = `${VIMEO}/video/${box.dataset.vimeoInline}?autoplay=1&muted=1&loop=1&autopause=0&playsinline=1&dnt=1&title=0&byline=0&portrait=0`;
      frame.title = $('a', box)?.dataset.title || 'Brand reel';
      frame.allow = 'autoplay; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      frame.addEventListener('load', () => setTimeout(() => box.classList.add('is-playing'), 2500), { once: true });
      box.append(frame);
    }
  }, { threshold: 0.5 });
  reels.forEach((r) => watch.observe(r));
}

// ---------------------------------------------------------------------------
// Sharper thumbnails: swap YouTube's 480px frame for the 1280px one when a tile
// is shown large enough (and the HD frame exists; YouTube returns a 120px stub if not).
// ---------------------------------------------------------------------------
if ('IntersectionObserver' in window) {
  const thumbs = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target: img } of entries) {
      if (!isIntersecting) continue;
      thumbs.unobserve(img);
      // Small tiles keep the 480px frame, unless the tile crops it (square or portrait), where its black bars would show
      const cropped = img.clientHeight && img.clientWidth / img.clientHeight < 1.6;
      if (!cropped && img.clientWidth * devicePixelRatio <= 520) continue;
      const hd = new Image();
      hd.onload = () => { if (hd.naturalWidth >= 1280) img.src = hd.src; };
      hd.src = img.dataset.hires;
    }
  }, { rootMargin: '200px' });
  $$('img[data-hires]').forEach((img) => thumbs.observe(img));
}

// ---------------------------------------------------------------------------
// Case studies: clicking an item opens its photo panel (right column on laptops, under the item on phones)
// ---------------------------------------------------------------------------
for (const list of $$('.cases')) {
  const tabs = $$('.cases__tab', list);
  const open = (tab) => tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-expanded', String(on));
    t.parentElement.classList.toggle('is-open', on);
  });
  tabs.forEach((t) => t.addEventListener('click', () => open(t)));
  list.classList.add('is-ready');
}

// ---------------------------------------------------------------------------
// Typewriter titles (pages with body class "page-typed"): the hero headline types first, then each section
// title types as it scrolls into view. The whole title is in the HTML the entire time, so search engines
// and screen readers always get the full text.
// Each letter gets its own span once, up front, drawn transparent. Typing only flips a letter's fill
// colour on and moves the caret (a thin bar every letter carries, hidden until it's that letter's turn).
// Nothing is added, removed or resized while a title types, so the page never re-lays out and the hero
// video behind the headline is never redrawn (that redraw flickered on iPhones).
// One caret for the whole page: a title waits its turn while the one above is still typing on screen;
// if that one has scrolled away, it finishes instantly and the caret moves down. The last title typed
// keeps the blinking caret.
// ---------------------------------------------------------------------------
const TYPE_TITLES = '.page-typed .hero__content > .hero__stack, .page-typed .section__title';
// Milliseconds to wait after each character. Same rhythm on every title.
const TYPE_PACE = { letter: 67, space: 40, pause: 205, stop: 360, beat: 590, lead: 170 };
// pause: after , ; : and dashes. stop: after . ! ? and ellipses.
// beat: optional data-type-beat="n" holds after the nth character ("Hi" ... ", welcome").

const typeTitles = reduceMotion || !('IntersectionObserver' in window) ? [] : $$(TYPE_TITLES);
if (typeTitles.length) {
  // Split a title's text into letter spans (spaces stay plain text, so lines wrap exactly as before).
  // Screen readers get one hidden copy of the full title instead of the letters.
  const split = (title) => {
    const chars = [];
    const nodes = [];
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) if (walker.currentNode.data.trim()) nodes.push(walker.currentNode);
    const label = title.textContent.replace(/\s+/g, ' ').trim();
    for (const node of nodes) {
      const wrap = document.createElement('span');
      wrap.setAttribute('aria-hidden', 'true');
      for (const part of node.data.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { wrap.append(part); chars.push({ ch: part }); continue; }
        for (const ch of part) {
          const el = document.createElement('span');
          el.className = 'tw-ch';
          el.textContent = ch;
          wrap.append(el);
          chars.push({ ch, el });
        }
      }
      node.replaceWith(wrap);
    }
    const spoken = document.createElement('span');
    spoken.className = 'visually-hidden';
    spoken.textContent = label;
    title.append(spoken);
    title.classList.add('tw-on');
    return chars;
  };

  // cue: optional data-type-cue="word" fires "tw:cue" on the title as that word starts typing (the homepage hero
  // video fades in on it). Found by the word's first appearance in the title.
  const cueAt = (chars, word) => {
    if (!word) return -1;
    let text = '';
    const at = [];
    chars.forEach((c, n) => { for (let k = 0; k < c.ch.length; k += 1) at.push(n); text += c.ch; });
    const pos = text.toLowerCase().search(new RegExp(`\\b${word.toLowerCase()}\\b`));
    return pos < 0 ? -1 : at[pos];
  };
  const states = new Map(typeTitles.map((title) => {
    const chars = split(title);
    return [title, { title, chars, beat: Number(title.dataset.typeBeat) || 0, cue: cueAt(chars, title.dataset.typeCue), visible: false, state: 'waiting', i: 0, count: 0, timer: 0 }];
  }));

  // The caret: shown after the last letter typed, or before the next one (at the start, and after a space)
  let caret = null;
  const setCaret = (el, side) => {
    if (caret) caret.el.classList.remove(caret.cls);
    caret = el ? { el, cls: side === 'before' ? 'tw-caret-before' : 'tw-caret-after' } : null;
    caret?.el.classList.add(caret.cls);
  };
  const nextLetter = (st, from) => st.chars.slice(from).find((c) => c.el)?.el;

  let active = null;

  const pace = (char, st) => {
    if (st.beat && st.count === st.beat) return TYPE_PACE.beat;
    if (/[.!?…]/.test(char)) return TYPE_PACE.stop;
    if (/[,;:—–]/.test(char)) return TYPE_PACE.pause;
    if (/\s/.test(char)) return TYPE_PACE.space;
    return TYPE_PACE.letter;
  };

  const done = (st) => {
    st.state = 'done';
    st.title.dispatchEvent(new Event('tw:typed'));
    st.title.classList.remove('is-typing');
    io.unobserve(st.title);
    if (active === st) active = null;
  };

  // Reveal everything left in a title at once (it scrolled away before it finished)
  const finish = (st) => {
    clearTimeout(st.timer);
    st.title.classList.add('tw-all');
    setCaret([...st.chars].reverse().find((c) => c.el)?.el, 'after');
    done(st);
  };

  const tick = (st) => {
    const c = st.chars[st.i];
    if (!c) { done(st); next(); return; }
    if (st.i === st.cue) st.title.dispatchEvent(new Event('tw:cue'));
    st.i += 1;
    st.count += 1;
    if (c.el) {
      c.el.classList.add('is-on');
      setCaret(c.el, 'after');
    } else {
      const upcoming = nextLetter(st, st.i);
      if (upcoming) setCaret(upcoming, 'before');
    }
    st.timer = setTimeout(tick, pace(c.ch, st), st);
  };

  const start = (st) => {
    active = st;
    st.state = 'typing';
    st.title.classList.add('is-typing');
    setCaret(nextLetter(st, 0), 'before'); // the caret waits at the start of the title
    st.timer = setTimeout(tick, TYPE_PACE.lead, st);
  };

  // Start the first title on screen that hasn't typed yet, in page order
  const next = () => {
    if (active) {
      if (active.visible) return;
      finish(active);
    }
    for (const st of states.values()) {
      if (st.state === 'waiting' && st.visible) { start(st); return; }
    }
  };

  // Homepage hero: the blue and red pills and the neon line wait until the headline has typed out, then
  // boot up one after another (see "pills-wait" in site.css). A safety timer shows them anyway if the
  // headline never gets its turn (the page opened scrolled down, say).
  const pillRow = $('.hero .pill-row');
  const heroTitle = $('.page-typed .hero__content > .hero__stack');
  if (pillRow && heroTitle && states.has(heroTitle)) {
    pillRow.classList.add('pills-wait');
    let safety;
    const reveal = () => {
      clearTimeout(safety);
      if (!pillRow.classList.contains('pills-wait')) return;
      pillRow.classList.replace('pills-wait', 'pills-in');
      document.body.classList.add('chrome-in'); // the menu bar fades in with them (site.css)
    };
    heroTitle.addEventListener('tw:typed', () => setTimeout(reveal, 260), { once: true });
    // A single hit of light across the whole headline the moment it's typed: each letter flares in turn by how
    // far across the title it sits, so the light runs left to right over all three lines at once (site.css "tw-glint")
    heroTitle.addEventListener('tw:typed', () => {
      const box = heroTitle.getBoundingClientRect();
      if (!box.width) return;
      // Same tempo as the buttons' light (1.5s across, cubic-bezier(.45, 0, .35, 1)): each letter lights when that
      // eased sweep reaches it, so the light speeds up and slows down exactly like the buttons'
      const bez = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
      const reach = (x) => { // time (0 to 1) at which the sweep is at position x
        let lo = 0;
        let hi = 1;
        for (let n = 0; n < 20; n += 1) {
          const mid = (lo + hi) / 2;
          let u0 = 0;
          let u1 = 1;
          for (let k = 0; k < 20; k += 1) { const u = (u0 + u1) / 2; if (bez(.45, .35, u) < mid) u0 = u; else u1 = u; }
          if (bez(0, 1, u0) < x) lo = mid; else hi = mid;
        }
        return lo;
      };
      for (const ch of $$('.tw-ch', heroTitle)) {
        const r = ch.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (r.left + r.width / 2 - box.left) / box.width));
        ch.style.setProperty('--x', reach(x).toFixed(3));
      }
      heroTitle.classList.add('tw-glint');
    }, { once: true });
    safety = setTimeout(reveal, 9000);
  }

  const io = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) states.get(target).visible = isIntersecting;
    next();
  }, { rootMargin: '0px 0px -14% 0px', threshold: 0.15 });
  typeTitles.forEach((title) => io.observe(title));
}

// ---------------------------------------------------------------------------
// Intel: show nine posts, then a See more button that adds nine at a time.
// Every post is still in the page, so search engines (and visitors without JS) see them all.
// ---------------------------------------------------------------------------
for (const grid of $$('.post-grid[data-show]')) {
  const step = Number(grid.dataset.show) || 9;
  const cards = [...grid.children];
  if (cards.length <= step) continue;
  cards.slice(step).forEach((card) => { card.hidden = true; });
  const more = document.createElement('div');
  more.className = 'post-more';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn--plain btn--pill btn--clear';
  button.textContent = 'See more';
  more.append(button);
  grid.after(more);
  button.addEventListener('click', () => {
    const next = cards.filter((card) => card.hidden).slice(0, step);
    next.forEach((card) => { card.hidden = false; });
    // Keyboard users land on the first new post; the page itself doesn't jump
    next[0]?.querySelector('a')?.focus({ preventScroll: true });
    if (!cards.some((card) => card.hidden)) more.remove();
  });
}

// ---------------------------------------------------------------------------
// Scroll reveal: below-the-fold blocks fade up as they enter the viewport.
// Only elements that start off-screen are hidden, so nothing flickers on load.
// ---------------------------------------------------------------------------
const REVEAL = [
  '.section__title', '.section .container > p', '.section .container > .lede', '.reel',
  '.work-tile', '.feature-row', '.step-cards li', '.team li', '.post-card', '.proof__title',
  '.booking', '.map', '.portfolio-cat__title',
  '.cta h2', '.cta p', '.kicker', '.service-list li', '.cases__tab', '.charter li', '.guide__item', '.audience-cards li', '.industry-cards li', '.sitrep-steps li', '.promise-list li', '.process li', '.stats li', '.lessons li', '.roster li', '.campfire', '.intel-card', '.intel__intro > *',
].join(',');

if (!reduceMotion && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('is-in');
      io.unobserve(target);
      // Once it has landed, drop the helper classes so the element's own hover transitions apply again
      const done = (ev) => {
        if (ev.target !== target) return;
        target.classList.remove('reveal', 'is-in');
        target.removeEventListener('transitionend', done);
      };
      target.addEventListener('transitionend', done);
    }
  }, { rootMargin: '0px 0px -8% 0px' });

  const fold = innerHeight * 0.92;
  for (const el of $$(REVEAL)) {
    if (el.matches(TYPE_TITLES) || el.getBoundingClientRect().top < fold || el.closest('.reveal')) continue;
    // Stagger siblings in a row: 0, 70, 140ms...
    const i = [...el.parentElement.children].indexOf(el);
    el.style.setProperty('--reveal-delay', `${(i % 4) * 70}ms`);
    el.classList.add('reveal');
    io.observe(el);
  }
}

// ---------------------------------------------------------------------------
// Portfolio and Intel: once the category bar sticks under the header, the two share one frosted
// background (CSS stretches the bar's frost up behind a transparent header)
// ---------------------------------------------------------------------------
const subnav = $('.chip-nav');
if (subnav) {
  const wide = matchMedia('(min-width: 761px)');
  let ticking = false;
  const check = () => {
    const top = parseFloat(getComputedStyle(subnav).top) || 0;
    document.body.classList.toggle('subnav-stuck', wide.matches && subnav.getBoundingClientRect().top <= top + 0.5);
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } }, { passive: true });
  wide.addEventListener('change', check);
  check();
}

// ---------------------------------------------------------------------------
// Portfolio: highlight the category chip for the section on screen
// (Intel's chips link to category pages and already mark the one you're on, so they're left alone)
// ---------------------------------------------------------------------------
const chipList = $('.chip-nav ul');
if (chipList && $('.portfolio-cat') && 'IntersectionObserver' in window) {
  const chips = new Map($$('a', chipList).map((a) => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      chips.forEach((a) => a.removeAttribute('aria-current'));
      const chip = chips.get(target.id);
      if (!chip) continue;
      chip.setAttribute('aria-current', 'true');
      // On phones the chip row scrolls sideways: keep the active chip in view
      if (chipList.scrollWidth > chipList.clientWidth) {
        chipList.scrollTo({ left: chip.offsetLeft - chipList.clientWidth / 2 + chip.clientWidth / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
  }, { rootMargin: '-40% 0px -55% 0px' });
  $$('.portfolio-cat').forEach((s) => spy.observe(s));
  // Back at the top of the page: no category is "current"
  const head = $('.page-head');
  if (head) new IntersectionObserver(([e]) => e.isIntersecting && chips.forEach((c) => c.removeAttribute('aria-current'))).observe(head);
}

// ---------------------------------------------------------------------------
// Newsletter sign-up (Intel): not connected yet. Nothing is sent or saved; the visitor gets a short note instead.
// When the newsletter is set up, post the form to its endpoint here (like the contact form below).
// ---------------------------------------------------------------------------
for (const toggle of $$('[data-newsletter-toggle]')) {
  const form = document.getElementById(toggle.getAttribute('aria-controls'));
  if (!form) continue;
  toggle.addEventListener('click', () => {
    form.hidden = !form.hidden;
    toggle.setAttribute('aria-expanded', String(!form.hidden));
    if (!form.hidden) $('input', form)?.focus();
  });
}
for (const form of $$('form[data-newsletter]')) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    $('.newsletter__status', form).textContent = "Thanks! Our newsletter isn't live yet, so we didn't save your details. Check back soon.";
  });
}

// ---------------------------------------------------------------------------
// Lead forms: post in the background and confirm in place.
// Without JS the form posts normally and /api/contact redirects back.
// ---------------------------------------------------------------------------
for (const form of $$('form.lead-form')) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = $('.form-status', form);
    const button = $('button[type="submit"]', form);
    button.disabled = true;
    status.className = 'form-status';
    status.textContent = 'Sending...';
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      if (!res.ok) throw new Error(await res.text());
      form.reset();
      status.classList.add('is-ok');
      status.textContent = form.dataset.success || 'Thanks! We will be in touch shortly.';
    } catch {
      status.classList.add('is-error');
      const mail = document.createElement('a');
      mail.href = 'mailto:hi@thrillwave.com';
      mail.textContent = 'hi@thrillwave.com';
      status.replaceChildren("That didn't go through. Please email us at ", mail, '.');
    } finally {
      button.disabled = false;
    }
  });
}

// ---------------------------------------------------------------------------
// Missing HD stills: some older YouTube uploads have no 1280px frame, and YouTube
// answers with a 120px grey stub. Fall back to the 480px frame so the tile never shows grey.
// ---------------------------------------------------------------------------
$$('img[src*="i.ytimg.com/vi/"][src*="/maxres"]').forEach((img) => {
  const fix = () => {
    if (img.naturalWidth > 120) return;
    const n = img.src.match(/\/maxres(\d)\.jpg/)?.[1];
    img.removeAttribute('data-hires');
    img.src = img.src.replace(/\/maxres(default|\d)\.jpg/, n ? `/hq${n}.jpg` : '/hqdefault.jpg');
  };
  if (img.complete && img.naturalWidth) fix();
  else img.addEventListener('load', fix, { once: true });
});


// Story bars (Oct 13, 2026): a row of thin bars with one red highlight that slides to the current one and glows
// while it moves. Tap or click a bar to jump; swipe across the row to step. Used by 02 What we do and 07 Our process.
const storyBars = (bars, onPick) => {
  const items = $$('li', bars);
  const hl = document.createElement('span');
  hl.className = 'story__hl';
  bars.append(hl);
  let current = 0;
  let glow = 0;
  const place = (animate = true) => {
    const it = items[current];
    if (!it) return;
    if (!animate) hl.style.transition = 'none';
    hl.style.left = `${it.offsetLeft}px`;
    hl.style.width = `${it.offsetWidth}px`;
    if (!animate) { void hl.offsetWidth; hl.style.transition = ''; }
    else { hl.classList.add('is-moving'); clearTimeout(glow); glow = setTimeout(() => hl.classList.remove('is-moving'), 240); }
  };
  // Tap or click a bar to jump to it; press and slide along the row (finger or mouse) to scrub through them.
  // Whatever bar is under the pointer is the one that shows, so every gesture lands where people expect.
  const under = (x) => {
    let best = 0; let bestD = Infinity;
    items.forEach((it, i) => {
      const r = it.getBoundingClientRect();
      const d = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  };
  let scrubbing = false; let last = -1;
  bars.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    scrubbing = true;
    try { bars.setPointerCapture(e.pointerId); } catch {}
    last = under(e.clientX);
    if (last !== current) onPick(last);
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  bars.addEventListener('pointermove', (e) => {
    if (!scrubbing) return;
    const i = under(e.clientX);
    if (i !== last) { last = i; onPick(i); }
  });
  const stop = () => { scrubbing = false; };
  bars.addEventListener('pointerup', stop);
  bars.addEventListener('pointercancel', stop);
  addEventListener('resize', () => place(false));
  place(false);
  return { set(i, animate = true) { if (i === current && animate) return; current = i; items.forEach((it, k) => it.classList.toggle('is-on', k === i)); place(animate); } };
};

// Click and drag sideways with a mouse (Oct 13, 2026): for people without a trackpad or side-scrolling mouse.
// Touch keeps the browser's own swipe. A real drag swallows the click that would otherwise follow it.
const dragToScroll = (track) => {
  let startX = 0; let startLeft = 0; let moved = false; let active = false;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    active = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
    track.classList.add('is-dragging');
  });
  track.addEventListener('pointermove', (e) => {
    if (!active) return;
    const dx = e.clientX - startX;
    // A short dead zone and a slightly slower follow, so a click with a wobble doesn't move the row
    if (moved || Math.abs(dx) > 10) { moved = true; track.style.scrollSnapType = 'none'; track.style.scrollBehavior = 'auto'; track.scrollLeft = startLeft - dx * 0.85; }
  });
  const end = () => {
    if (!active) return;
    active = false; track.classList.remove('is-dragging');
    track.style.scrollSnapType = ''; track.style.scrollBehavior = '';
  };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
  track.addEventListener('pointerleave', end);
  track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  track.addEventListener('dragstart', (e) => e.preventDefault());
};

// Homepage carousels. Plain ones (04 Industries) scroll a screen at a time; "focus" ones (03 Who we serve, 06 Our work)
// keep one tile in the middle at full size while the tiles beside it shrink the further they are from the center,
// all sitting on the same bottom line. With data-loop the row wraps around forever: the list is copied once on each
// side (copies are hidden from screen readers) and when you scroll into a copy we quietly jump back to the real one.
// The first item starts in the middle, so the last one peeks in on the left. Faint arrows step through; dots show where you are.
$$('[data-carousel]').forEach((box) => {
  const track = box.firstElementChild;
  if (!track) return;
  const focus = box.dataset.carousel === 'focus';
  const loop = focus && 'loop' in box.dataset;
  const real = [...track.children];
  // Carousel tiles skip the scroll fade-in: copies would never be revealed, and tiles slide in sideways anyway
  real.forEach((el) => { el.classList.remove('reveal'); $$('.reveal', el).forEach((x) => x.classList.remove('reveal')); });
  const n = real.length;
  if (loop && n > 1) {
    const copy = (el) => {
      const c = el.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.classList.add('is-copy');
      $$('a, button', c).forEach((a) => a.setAttribute('tabindex', '-1'));
      $$('[id]', c).forEach((x) => x.removeAttribute('id'));
      return c;
    };
    track.prepend(...real.map(copy));
    track.append(...real.map(copy));
  }
  const items = [...track.children];
  const smooth = reduceMotion ? 'auto' : 'smooth';
  const chevron = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const step = () => (items[1] ? items[1].offsetLeft - items[0].offsetLeft : track.clientWidth);
  const jumpTo = (left) => {
    track.style.scrollBehavior = 'auto';
    track.scrollLeft = left;
    track.style.scrollBehavior = '';
  };
  const centerOn = (el, behavior = smooth) => {
    const left = el.offsetLeft + el.offsetWidth / 2 - track.clientWidth / 2;
    if (behavior === 'auto') jumpTo(left);
    else track.scrollTo({ left, behavior });
  };
  const arrow = (dir) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `carousel__arrow carousel__arrow--${dir < 0 ? 'prev' : 'next'}`;
    b.setAttribute('aria-label', dir < 0 ? 'Show previous' : 'Show more');
    b.innerHTML = chevron(dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7');
    b.addEventListener('click', () => track.scrollBy({ left: dir * (focus ? step() : track.clientWidth * 0.9), behavior: smooth }));
    return b;
  };
  const prev = arrow(-1);
  const next = arrow(1);
  dragToScroll(track);
  const dots = document.createElement('div');
  dots.className = 'carousel__dots';
  dots.setAttribute('aria-hidden', 'true');
  box.append(prev, next, dots);
  // Focus carousels (03 Our clients, 05 Fields): story bars above the row instead of dots (Oct 13, 2026)
  let indicator = null;
  if (focus && n > 1) {
    const bars = document.createElement('ol');
    bars.className = 'story__bars carousel__bars';
    bars.setAttribute('aria-hidden', 'true');
    bars.innerHTML = '<li></li>'.repeat(n);
    bars.style.setProperty('--bars', n);
    box.prepend(bars);
    indicator = storyBars(bars, (i) => centerOn(items[loop ? n + ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))]));
    box.classList.add('has-bars');
  }
  let pages = 0;
  let current = -1;
  const setDots = (count, on) => {
    if (count !== pages) {
      pages = count;
      dots.innerHTML = '<span></span>'.repeat(count);
      box.classList.toggle('is-static', count < 2);
    }
    [...dots.children].forEach((d, i) => d.classList.toggle('is-on', i === on));
  };
  const centered = () => {
    const r = track.getBoundingClientRect();
    const mid = r.left + r.width / 2;
    let best = 0;
    let bestD = Infinity;
    items.forEach((it, i) => {
      const q = it.getBoundingClientRect();
      const off = q.left + q.width / 2 - mid;
      const d = Math.min(1.5, Math.abs(off) / it.offsetWidth);
      it.style.setProperty('--d', d.toFixed(3));
      it.style.setProperty('--side', Math.max(-1, Math.min(1, off / it.offsetWidth)).toFixed(3));
      it.style.zIndex = String(10 - Math.round(d * 4)); // nearer the middle sits on top (06 tucks side films behind)
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  };
  const update = () => {
    if (focus) {
      const best = centered();
      if (best !== current) {
        current = best;
        items.forEach((it, i) => it.classList.toggle('is-center', i === best));
      }
      setDots(n, best % n);
      if (indicator) indicator.set(best % n);
      prev.disabled = !loop && best === 0;
      next.disabled = !loop && best === items.length - 1;
      return;
    }
    const max = track.scrollWidth - track.clientWidth;
    const at = track.scrollLeft;
    const count = max <= 2 ? 1 : Math.ceil(max / track.clientWidth - 0.05) + 1;
    setDots(count, at >= max - 2 ? count - 1 : Math.round(at / track.clientWidth));
    prev.disabled = at <= 2;
    next.disabled = at >= max - 2;
  };
  // Once scrolling settles inside one of the copies, jump to the same spot in the real list (it looks identical)
  const settle = () => {
    if (!loop) return;
    const best = centered();
    const span = items[n].offsetLeft - items[0].offsetLeft;
    if (best < n) jumpTo(track.scrollLeft + span);
    else if (best >= 2 * n) jumpTo(track.scrollLeft - span);
    update();
  };
  let frame = 0;
  let idle = 0;
  track.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); });
    clearTimeout(idle);
    idle = setTimeout(settle, 140);
  }, { passive: true });
  addEventListener('resize', () => { if (loop) centerOn(items[current >= 0 ? current : n], 'auto'); update(); });
  if (focus && !('openSides' in box.dataset)) {
    // A tap on a tile at the side brings it to the middle first; a tap on the middle one opens it as usual
    track.addEventListener('click', (e) => {
      const it = items.find((x) => x.contains(e.target));
      if (it && !it.classList.contains('is-center')) {
        e.preventDefault();
        e.stopPropagation();
        centerOn(it);
      }
    }, true);
  }
  if (focus) {
    // Start on the first item (in the real list when looping, so there's a tile on either side from the start)
    requestAnimationFrame(() => { centerOn(items[loop ? n : 0], 'auto'); update(); });
  }
  update();
});

// Homepage 08 Our process on phones (Oct 13, 2026): the five steps become a row of icons with their names, and
// tapping one shows its text in a card underneath (Idea first; swipe the card or use its arrows for the next step). "How we work" folds open one promise at a
// time. Laptops keep the full timeline and rows; without script phones get the full vertical timeline.
(() => {
  const list = $('#process .process');
  if (!list) return;
  const steps = [...list.children];
  const panel = document.createElement('div');
  panel.className = 'process-panel';
  panel.setAttribute('aria-live', 'polite');
  list.after(panel);
  list.classList.add('is-stepper');
  let current = 0;
  const arrow = (dir) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `process-panel__arrow process-panel__arrow--${dir < 0 ? 'prev' : 'next'}`;
    b.setAttribute('aria-label', dir < 0 ? 'Previous step' : 'Next step');
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
    b.addEventListener('click', () => show(current + dir));
    return b;
  };
  const nav = document.createElement('div');
  nav.className = 'process-panel__nav';
  nav.append(arrow(-1), arrow(1));
  const bars = document.createElement('ol');
  bars.className = 'story__bars process__bars';
  bars.setAttribute('aria-hidden', 'true');
  bars.innerHTML = steps.map(() => '<li></li>').join('');
  const wrap = document.createElement('div');
  wrap.className = 'process-wrap';
  list.replaceWith(wrap);
  wrap.append(bars, list, panel);
  // Laptops: hovering a step makes it the current one (bar, white icon and red number all follow the pointer)
  steps.forEach((li, i) => li.addEventListener('mouseenter', () => { if (matchMedia('(min-width: 801px)').matches && indicator) show(i); }));
  let indicator = null;
  const show = (i) => {
    current = (i + steps.length) % steps.length;
    steps.forEach((li, j) => { li.classList.toggle('is-on', j === current); li.setAttribute('aria-pressed', String(j === current)); });
    panel.replaceChildren(...[...steps[current].children].filter((c) => !c.classList.contains('process__node')).map((c) => c.cloneNode(true)), nav);
    if (indicator) indicator.set(current);
  };
  indicator = storyBars(bars, show);
  // Swipe left or right on the card for the next or previous step
  let touchX = null;
  panel.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  panel.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 40) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  steps.forEach((li, i) => {
    li.tabIndex = 0;
    li.setAttribute('role', 'button');
    li.addEventListener('click', (e) => { if (!e.target.closest('a')) show(i); });
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(i); } });
  });
  show(0);

  const promises = $('#process .promise-list');
  if (!promises) return;
  // Laptops: a click-through like the case studies (titles on the left, the chosen line in a panel on the right).
  // Phones: each promise folds open under its title, all closed to start.
  promises.classList.add('is-folding');
  const rows = [...promises.children];
  const wide = matchMedia('(min-width: 801px)');
  const how = document.createElement('div');
  how.className = 'how-tabs';
  const howPanel = document.createElement('div');
  howPanel.className = 'how-tabs__panel';
  howPanel.setAttribute('aria-live', 'polite');
  promises.replaceWith(how);
  how.append(promises, howPanel);
  let openRow = -1;
  const open = (i) => {
    openRow = i;
    rows.forEach((li, j) => { li.classList.toggle('is-open', j === i); li.setAttribute('aria-expanded', String(j === i)); });
    const text = rows[i] && $('p', rows[i]);
    howPanel.replaceChildren(...(text ? [text.cloneNode(true)] : []));
  };
  const pick = (i) => open(wide.matches ? i : (openRow === i ? -1 : i));
  rows.forEach((li, i) => {
    li.tabIndex = 0;
    li.setAttribute('role', 'button');
    li.addEventListener('click', () => pick(i));
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
  });
  const reset = () => open(wide.matches ? 0 : -1);
  wide.addEventListener('change', reset);
  reset();
})();


// Homepage 02 What we do (Oct 13, 2026): one service at a time, story style. The bars above show where you are,
// arrows step through (laptops), swipe or drag moves it too, and the bars follow the scroll.
$$('[data-story]').forEach((box) => {
  const track = $('.story__track', box);
  const bars = $('.story__bars', box);
  const slides = [...track.children];
  if (!track || slides.length < 2) return;
  const smooth = reduceMotion ? 'auto' : 'smooth';
  let current = 0;
  const goTo = (i) => {
    current = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: slides[current].offsetLeft - track.offsetLeft, behavior: smooth });
  };
  dragToScroll(track);
  const indicator = storyBars(bars, goTo);
  const arrows = [];
  for (const dir of [-1, 1]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `story__arrow story__arrow--${dir < 0 ? 'prev' : 'next'}`;
    b.setAttribute('aria-label', dir < 0 ? 'Previous' : 'Next');
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
    b.addEventListener('click', () => goTo(current + dir));
    box.append(b);
    arrows.push(b);
  }
  const update = () => {
    const x = track.scrollLeft + track.clientWidth / 2;
    let best = 0;
    slides.forEach((s, i) => { if (Math.abs(s.offsetLeft - track.offsetLeft + s.offsetWidth / 2 - x) < Math.abs(slides[best].offsetLeft - track.offsetLeft + slides[best].offsetWidth / 2 - x)) best = i; });
    current = best;
    indicator.set(best);
    arrows[0].disabled = best === 0;
    arrows[1].disabled = best === slides.length - 1;
  };
  let frame = 0;
  track.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); }); }, { passive: true });
  update();
});

// Inline social icons (follow line on Work and elsewhere): if the row wraps under the paragraph text, mark it so CSS
// can drop it onto its own flush-left row with a little air, without touching the paragraph's line spacing.
(() => {
  const rows = [...document.querySelectorAll('.inline-social-row')];
  if (!rows.length) return;
  const check = () => rows.forEach((row) => {
    row.classList.remove('is-wrapped');
    const lead = row.previousSibling && document.createRange();
    if (!lead) return;
    lead.selectNodeContents(row.previousSibling);
    const lines = lead.getClientRects();
    const last = lines[lines.length - 1];
    if (last && row.getBoundingClientRect().top >= last.bottom - 2) row.classList.add('is-wrapped');
  });
  let frame = 0;
  const queue = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; check(); }); };
  check();
  if (document.fonts) document.fonts.ready.then(check);
  addEventListener('resize', queue);
})();
