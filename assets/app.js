(function () {
  'use strict';
  var KEY = 'irchad.v1';
  var S = load();
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return fill(s); } catch (e) {}
    return fill({});
  }
  function fill(s) { s.pos = s.pos || {}; s.prog = s.prog || {}; s.bm = s.bm || []; s.fs = s.fs || 1; return s; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var $ = function (q, r) { return (r || document).querySelector(q); };
  var $$ = function (q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); };
  var CH = window.CHAPTERS || [];
  var main = $('main.page');
  var chapter = main && main.getAttribute('data-chapter');
  var chInfo = CH.filter(function (c) { return c.id === chapter; })[0];

  /* Theme & font size */
  /* Theme: always start with the device's mode; a manual choice lasts only for the current visit */
  if (S.theme) { delete S.theme; save(); }
  var TK = 'irchad.theme';
  function getT() { try { return sessionStorage.getItem(TK); } catch (e) { return null; } }
  function setT(v) { try { sessionStorage.setItem(TK, v); } catch (e) {} }
  var manual = getT();
  if (manual) document.documentElement.setAttribute('data-theme', manual);
  else document.documentElement.removeAttribute('data-theme');
  function applyFs() { document.documentElement.style.setProperty('--fs', S.fs); var v = $('#fs-val'); if (v) v.textContent = Math.round(S.fs * 100) + ' %'; }
  applyFs();
  $('#btn-theme').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next); setT(next);
  });
  var fontpop = $('#fontpop');
  $('#btn-font').addEventListener('click', function () { fontpop.hidden = !fontpop.hidden; });
  $$('[data-fs]', fontpop).forEach(function (b) {
    b.addEventListener('click', function () {
      S.fs = Math.min(1.5, Math.max(.85, Math.round((S.fs + .05 * +b.getAttribute('data-fs')) * 100) / 100));
      applyFs(); save();
    });
  });

  /* Drawers */
  var toc = $('#toc'), bmp = $('#bmpanel'), scrim = $('#scrim');
  function wide() { return matchMedia('(min-width: 1180px)').matches; }
  function closeAll() { toc.classList.remove('is-open'); bmp.hidden = true; scrim.hidden = true; }
  $('#btn-menu').addEventListener('click', function () { bmp.hidden = true; toc.classList.add('is-open'); scrim.hidden = false; var c = $('.toc-item.is-current'); if (c) { var sc = c.closest('.toc-scroll') || toc; sc.scrollTop = Math.max(0, c.offsetTop - sc.clientHeight / 2); } });
  $('#btn-toc-close').addEventListener('click', closeAll);
  $('#btn-bm').addEventListener('click', function () { if (!bmp.hidden) return closeAll(); toc.classList.remove('is-open'); renderBm(); bmp.hidden = false; scrim.hidden = false; });
  $('#btn-bm-close').addEventListener('click', closeAll);
  scrim.addEventListener('click', closeAll);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); fontpop.hidden = true; } });
  $$('.toc a').forEach(function (a) { a.addEventListener('click', function () { if (!wide()) closeAll(); }); });

  /* Confirmations built into the page */
  function confirmBox(btn, box, yes, no, action) {
    $(btn).addEventListener('click', function () { $(box).hidden = false; });
    $(no).addEventListener('click', function () { $(box).hidden = true; });
    $(yes).addEventListener('click', function () { action(); $(box).hidden = true; });
  }
  confirmBox('#btn-reset', '#reset-confirm', '#reset-yes', '#reset-no', function () {
    S.pos = {}; S.prog = {}; S.bm = []; S.last = null; save();
    $$('.is-marked').forEach(function (e) { e.classList.remove('is-marked'); });
    paintProgress(); updateBadge(); renderResume(); toast('Lecture réinitialisée.');
  });
  confirmBox('#bm-clear', '#bm-confirm', '#bm-yes', '#bm-no', function () {
    S.bm = []; save(); $$('.is-marked').forEach(function (e) { e.classList.remove('is-marked'); });
    renderBm(); updateBadge();
  });

  /* Toast */
  var tt;
  function toast(msg, actionLabel, action) {
    var t = $('#toast'); t.innerHTML = '';
    var s = document.createElement('span'); s.textContent = msg; t.appendChild(s);
    if (actionLabel) { var b = document.createElement('button'); b.type = 'button'; b.textContent = actionLabel; b.onclick = function () { t.hidden = true; action(); }; t.appendChild(b); }
    var x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.setAttribute('aria-label', 'Fermer'); x.textContent = '✕'; x.onclick = function () { t.hidden = true; }; t.appendChild(x);
    t.hidden = false; clearTimeout(tt); tt = setTimeout(function () { t.hidden = true; }, actionLabel ? 12000 : 3000);
  }

  /* Progress in sommaire + index */
  function paintProgress() {
    $$('[data-ch]').forEach(function (el) {
      var id = el.getAttribute('data-ch'), p = S.prog[id] || 0;
      var tp = el.querySelector('.toc-prog');
      if (tp) { tp.innerHTML = '<i style="width:' + p + '%"></i>'; tp.classList.toggle('on', p > 0); }
      var ip = el.querySelector('.ix-prog i'); if (ip) ip.style.width = p + '%';
    });
  }
  paintProgress();

  /* Bookmarks */
  function updateBadge() { var b = $('#bm-count'); b.textContent = S.bm.length; b.hidden = !S.bm.length; }
  function excerpt(el) {
    var c = el.cloneNode(true); $$('.bm, .cite-label, sup, .h-ar', c).forEach(function (x) { x.remove(); });
    var tr = c.querySelector('.tr'); var t = (tr || c).textContent.replace(/\s+/g, ' ').trim();
    return t.length > 180 ? t.slice(0, 177) + '…' : t;
  }
  function chTitle(id) { var c = CH.filter(function (x) { return x.id === id; })[0]; return c ? c : { fr: '', file: 'index.html' }; }
  function renderBm() {
    var ul = $('#bm-list'); ul.innerHTML = '';
    if (!S.bm.length) { ul.innerHTML = '<li class="bm-empty">Aucun marque-page pour l’instant.</li>'; return; }
    S.bm.slice().sort(function (a, b) { return a.ch === b.ch ? a.n - b.n : (a.ch < b.ch ? -1 : 1); }).forEach(function (m) {
      var c = chTitle(m.ch), li = document.createElement('li');
      var a = document.createElement('a'); a.href = c.file + '#' + m.id;
      a.innerHTML = '<small></small><span class="ex"></span>';
      a.querySelector('small').innerHTML = 'Chap. ' + parseInt(m.ch, 10) + ' · ' + c.fr;
      a.querySelector('.ex').textContent = m.text;
      a.addEventListener('click', function () { if (m.ch === chapter) { closeAll(); setTimeout(function () { go(m.id); }, 30); } });
      var d = document.createElement('button'); d.type = 'button'; d.className = 'ico del'; d.setAttribute('aria-label', 'Supprimer ce marque-page');
      d.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';
      d.addEventListener('click', function () {
        S.bm = S.bm.filter(function (x) { return !(x.ch === m.ch && x.id === m.id); }); save();
        var el = m.ch === chapter && document.getElementById(m.id); if (el) el.classList.remove('is-marked');
        renderBm(); updateBadge();
      });
      li.appendChild(a); li.appendChild(d); ul.appendChild(li);
    });
  }
  updateBadge();

  function go(id, smooth) {
    var el = document.getElementById(id); if (!el) return;
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }

  /* Home: resume */
  function renderResume() {
    var r = $('#resume'); if (!r) return;
    var last = S.last && chTitle(S.last.ch);
    if (!last || !last.file || last.file === 'index.html') { r.hidden = true; return; }
    r.innerHTML = '';
    var a = document.createElement('a'); a.className = 'btn primary'; a.href = last.file + '#' + (S.pos[S.last.ch] || '');
    a.textContent = 'Reprendre la lecture';
    var s = document.createElement('span'); s.style.color = 'var(--muted)'; s.style.fontSize = '.88rem';
    s.innerHTML = 'Chap. ' + parseInt(S.last.ch, 10) + ' · ' + last.fr;
    r.appendChild(a); r.appendChild(s); r.hidden = false;
  }
  renderResume();

  if (!chapter) return;

  /* Chapter page */
  var blocks = $$('[data-b]');
  var marked = {}; S.bm.forEach(function (m) { if (m.ch === chapter) marked[m.id] = 1; });
  blocks.forEach(function (el) {
    if (marked[el.id]) el.classList.add('is-marked');
    var b = el.querySelector(':scope > .bm'); if (!b) return;
    b.setAttribute('aria-pressed', marked[el.id] ? 'true' : 'false');
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var on = el.classList.toggle('is-marked');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) { S.bm.push({ ch: chapter, id: el.id, n: +el.id.slice(1), text: excerpt(el), t: Date.now() }); toast('Passage ajouté aux marque-pages.'); }
      else { S.bm = S.bm.filter(function (x) { return !(x.ch === chapter && x.id === el.id); }); toast('Marque-page retiré.'); }
      save(); updateBadge();
    });
  });

  /* Reading position: first block whose top is within the upper part of the screen */
  var subLinks = $$('.toc-sub a');
  var heads = $$('.text h2[id], .text h3[id]');
  var restored = false, ticking = false;
  function current() {
    var top = (parseFloat(getComputedStyle(document.querySelector('.bar')).height) || 52) + 12;
    for (var i = 0; i < blocks.length; i++) { var r = blocks[i].getBoundingClientRect(); if (r.bottom > top + 8) return blocks[i]; }
    return blocks[blocks.length - 1];
  }
  function onScroll() {
    ticking = false;
    var h = document.documentElement, max = h.scrollHeight - innerHeight;
    var pct = max > 0 ? Math.min(100, Math.round(scrollY / max * 100)) : 100;
    $('#readbar').style.width = pct + '%';
    if (!restored) return;
    var el = current(); if (!el) return;
    S.pos[chapter] = el.id; S.last = { ch: chapter, id: el.id };
    S.prog[chapter] = Math.max(S.prog[chapter] || 0, pct);
    var hereHead = null; heads.forEach(function (hd) { if (hd.getBoundingClientRect().top < innerHeight * .35) hereHead = hd.id; });
    subLinks.forEach(function (a) { a.classList.toggle('is-here', a.getAttribute('href') === '#' + hereHead); });
    save(); paintProgress();
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* Always open a chapter at its beginning (also inside a host frame) */
  function toTop() {
    scrollTo(0, 0);
    var first = $('.ch-head') || $('main');
    if (first) { try { first.scrollIntoView({ block: 'start' }); } catch (e) {} scrollTo(0, 0); }
  }
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  var saved = S.pos[chapter];
  if (location.hash && document.getElementById(location.hash.slice(1))) {
    restored = true; setTimeout(function () { go(location.hash.slice(1)); }, 60);
  } else if (saved && saved !== blocks[0].id) {
    toast('Reprendre là où vous vous étiez arrêté ?', 'Reprendre', function () { go(saved, true); });
    setTimeout(function () { restored = true; }, 400);
  } else { restored = true; }
  if (!location.hash) {
    /* Re-apply after late layout (fonts, images) and any browser scroll restoration, until the reader scrolls */
    var userMoved = false;
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { addEventListener(ev, function () { userMoved = true; }, { passive: true, once: true }); });
    var again = function () { if (!userMoved && !location.hash) toTop(); };
    toTop();
    document.addEventListener('DOMContentLoaded', again);
    addEventListener('load', function () { again(); setTimeout(again, 120); setTimeout(again, 400); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
    setTimeout(again, 60); setTimeout(again, 250); setTimeout(again, 700);
  }
  onScroll();
})();
/* pwa:start — web app: service worker, offline status, install button (added; the reading code above is unchanged) */
(function () {
  'use strict';
  var $$ = function (q) { return Array.prototype.slice.call(document.querySelectorAll(q)); };
  var standalone = function () {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ||
      (window.matchMedia && matchMedia('(display-mode: fullscreen)').matches) ||
      window.navigator.standalone === true;
  };
  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var hasBIP = 'onbeforeinstallprompt' in window;
  // Inside the Android application (APK) everything is already on the phone: no install button, no download line
  var inApp = !!(window.Capacitor && (typeof window.Capacitor.isNativePlatform !== 'function' || window.Capacitor.isNativePlatform())) || /; wv\)/.test(ua);
  var deferred = null, installed = false;
  if (standalone() || inApp) document.documentElement.classList.add('is-app');

  /* 1. Service worker (http/https only) + offline status line on the home page */
  var line = document.getElementById('offline-status');
  function show(done, total) {
    if (!line || !total) return;
    line.hidden = false;
    if (done >= total) { line.textContent = '✓ Site entier disponible hors connexion'; line.classList.add('ok'); }
    else { line.textContent = 'Téléchargement pour la lecture hors connexion… ' + Math.floor(done / total * 100) + ' %'; line.classList.remove('ok'); }
  }
  if (inApp && 'serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }).catch(function () {});
  }
  if (!inApp && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (e.data && e.data.type === 'offline-progress') show(e.data.done, e.data.total);
    });
    if (line) { line.hidden = false; line.textContent = 'Téléchargement pour la lecture hors connexion… 0 %'; }
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      var ask = function () { var w = navigator.serviceWorker.controller || reg.active; if (w) w.postMessage({ type: 'offline-status' }); };
      navigator.serviceWorker.ready.then(ask);
      navigator.serviceWorker.addEventListener('controllerchange', ask);
      window.addEventListener('online', ask);   // retry what is still missing when the network comes back
    }).catch(function () { if (line) line.hidden = true; });
  }

  /* 2. Install button */
  var buttons = $$('[data-install]');
  function setVisible(on) {
    buttons.forEach(function (b) { b.hidden = !on; });
    $$('[data-install-wrap]').forEach(function (w) { w.hidden = !on; });
  }
  function markInstalled() {
    installed = true; deferred = null; setVisible(false);
    $$('[data-install-done]').forEach(function (d) { d.hidden = false; });
  }
  if (standalone() || inApp) setVisible(false);
  else if (isIOS || !hasBIP) setVisible(true);   // Safari iOS / Firefox…: help window on click

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;           // no automatic prompt: only on click
    if (!standalone() && !inApp && !installed) setVisible(true);
  });
  window.addEventListener('appinstalled', markInstalled);
  if (window.matchMedia) {
    var mq = matchMedia('(display-mode: standalone)');
    var onMode = function () { if (mq.matches) { document.documentElement.classList.add('is-app'); setVisible(false); } };
    if (mq.addEventListener) mq.addEventListener('change', onMode); else if (mq.addListener) mq.addListener(onMode);
  }

  /* help window (iPhone/iPad, other browsers) — built into the page */
  var SHARE = '<svg class="pwa-sym" viewBox="0 0 24 24" aria-label="icône Partager"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>';
  var PLUS = '<svg class="pwa-sym" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>';
  var MENU = '<svg class="pwa-sym" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/></svg>';
  function help(kind) {
    var old = document.getElementById('pwa-help'); if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'pwa-help'; box.className = 'pwa-help';
    var steps = kind === 'ios'
      ? '<li><span>1</span><p>Touchez l\'icône <strong>Partager</strong> ' + SHARE + ' (carré avec une flèche vers le haut), en bas ou en haut de Safari.</p></li>' +
        '<li><span>2</span><p>Choisissez <strong>« Sur l\'écran d\'accueil »</strong> ' + PLUS + '.</p></li>' +
        '<li><span>3</span><p>Touchez <strong>« Ajouter »</strong>.</p></li>'
      : '<li><span>1</span><p>Ouvrez le <strong>menu du navigateur</strong> ' + MENU + ' (les trois points ou les trois traits).</p></li>' +
        '<li><span>2</span><p>Choisissez <strong>« Installer »</strong>, <strong>« Ajouter à l\'écran d\'accueil »</strong> ou <strong>« Installer l\'application »</strong> ' + PLUS + '.</p></li>' +
        '<li><span>3</span><p>Confirmez. Le livre s\'ouvrira ensuite comme une application, même hors connexion.</p></li>';
    box.innerHTML = '<div class="pwa-help-scrim" data-close></div>' +
      '<div class="pwa-help-card" role="dialog" aria-modal="true" aria-labelledby="pwa-help-title">' +
      '<h2 id="pwa-help-title">Installer l\'application</h2>' +
      '<p class="pwa-help-lead">' + (kind === 'ios' ? 'Sur iPhone et iPad, l\'installation se fait depuis Safari :' : 'Ajoutez ce livre à votre écran d\'accueil depuis le menu du navigateur :') + '</p>' +
      '<ol class="pwa-steps">' + steps + '</ol>' +
      '<button type="button" class="btn primary pwa-help-ok" data-close>J\'ai compris</button></div>';
    document.body.appendChild(box);
    var close = function () { box.remove(); document.removeEventListener('keydown', esc); };
    var esc = function (e) { if (e.key === 'Escape') close(); };
    $$('#pwa-help [data-close]').forEach(function (el) { el.addEventListener('click', close); });
    document.addEventListener('keydown', esc);
    box.querySelector('.pwa-help-ok').focus();
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      if (deferred) {
        var ev = deferred; deferred = null;
        ev.prompt();
        ev.userChoice.then(function (c) { if (c && c.outcome === 'accepted') markInstalled(); }).catch(function () {});
      } else if (isIOS) help('ios');
      else help('other');
    });
  });
})();
/* pwa:end */
/* notes:start — footnotes open in a small window (pop-up) when tapped */
(function () {
  'use strict';
  var pop = null, last = null;
  function close() {
    if (!pop) return;
    pop.remove(); pop = null;
    document.removeEventListener('keydown', onKey);
    if (last) { try { last.focus({ preventScroll: true }); } catch (e) {} last = null; }
  }
  function onKey(e) { if (e.key === 'Escape') close(); }
  function place(card, link) {
    if (window.innerWidth < 700) return;           // phone: bottom sheet (CSS)
    var r = link.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    var left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12);
    var top = r.bottom + 10;
    if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 10);
    card.style.left = left + 'px'; card.style.top = top + 'px';
  }
  function open(link) {
    var id = (link.getAttribute('href') || '').slice(1);
    var li = id && document.getElementById(id);
    if (!li) return false;
    close();
    last = link;
    var body = li.cloneNode(true);
    Array.prototype.forEach.call(body.querySelectorAll('.back'), function (b) { b.remove(); });
    Array.prototype.forEach.call(body.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
    pop = document.createElement('div');
    pop.className = 'note-pop';
    pop.innerHTML = '<div class="note-pop-scrim" data-close></div>' +
      '<div class="note-pop-card" role="dialog" aria-modal="true" aria-labelledby="note-pop-title">' +
      '<div class="note-pop-head"><strong id="note-pop-title">Note ' + link.textContent.trim() + '</strong>' +
      '<button type="button" class="note-pop-x" data-close aria-label="Fermer la note">✕</button></div>' +
      '<div class="note-pop-body"></div>' +
      '<a class="note-pop-all" href="#' + id + '">Voir dans les notes du chapitre ↓</a></div>';
    pop.querySelector('.note-pop-body').innerHTML = body.innerHTML.trim();
    document.body.appendChild(pop);
    var card = pop.querySelector('.note-pop-card');
    place(card, link);
    Array.prototype.forEach.call(pop.querySelectorAll('[data-close]'), function (el) { el.addEventListener('click', close); });
    pop.querySelector('.note-pop-all').addEventListener('click', function () { last = null; close(); });
    document.addEventListener('keydown', onKey);
    pop.querySelector('.note-pop-x').focus({ preventScroll: true });
    return true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('sup.fn a[href^="#"]');
    if (!a) return;
    if (open(a)) e.preventDefault();
  });
  window.addEventListener('resize', close);
})();
/* notes:end */
