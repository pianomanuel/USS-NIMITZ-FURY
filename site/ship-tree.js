/* ship-tree.js — two top silos: 1 Bridge landing, 2 Listen gated top level (gated links only) +
   upload/download (device-local, honest) + FPV landing + public prefetch.
   Private content is NEVER loaded, prefetched, or stored here. */
(function () {
  'use strict';
  var PUBLIC_DECKS = ['bridge.html','captains-chair.html','control.html','memorybox.html',
    'journey.html','music.html','crew.html','library.html','mission.html','all-previous.html',
    'chat.html','login.html','tree.html','files.html','d1.html','opening.html'];

  /* Prefetch public decks only — runs during the 45s fly-in on opening.html
     and idle on Bridge. Never Listen/private/gated. Respects save-data/2G. */
  function prefetchPublic() {
    var c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;
    PUBLIC_DECKS.forEach(function (href) {
      if (document.querySelector('link[rel="prefetch"][href="' + href + '"]')) return;
      var l = document.createElement('link'); l.rel = 'prefetch'; l.href = href; l.as = 'document';
      document.head.appendChild(l);
    });
    window.__shipPrefetch = { decks: PUBLIC_DECKS.slice(), privatePrefetched: false, at: Date.now() };
  }
  if (/opening\.html/.test(location.pathname)) prefetchPublic();
  else if ('requestIdleCallback' in window) requestIdleCallback(prefetchPublic, { timeout: 4000 });
  else setTimeout(prefetchPublic, 1500);

  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }

  var MENU = ''
    + '<section class="ship-tree" id="shipTree" aria-label="Ship tree menu">'
    + '<h2>Ship Tree — two top silos</h2>'
    + '<p class="muted">Silo 1: Bridge, the landing page. Silo 2: Listen, top level beside the Bridge — not under it — 18+ passcode gated. Nothing private loads from this menu.</p>'
    + '<details open><summary>Silo 1 · Bridge (landing)</summary><div class="links">'
    + '<a href="bridge.html">Bridge</a><a href="bridge.html?fpv=1">FPV landing</a>'
    + '<a href="captains-chair.html">Captain\'s Chair</a><a href="control.html">Control</a></div>'
    + '<details><summary>2 · Eve</summary><div class="links">'
    + '<a href="chat.html">General Chat</a><a href="bridge.html#eveSearch">Search</a>'
    + '<a href="captains-chair.html">Eve asks you (3 questions)</a><a href="memorybox.html">MemoryBox</a></div></details>'
    + '<details><summary>2 · Decks</summary><div class="links">'
    + '<a href="journey.html">Journey</a><a href="music.html">Music</a><a href="crew.html">Crew</a>'
    + '<a href="library.html">Library</a><a href="mission.html">Mission</a>'
    + '<a href="all-previous.html">All Previous</a><a href="opening.html">Opening / Fly-in</a></div></details>'
    + '<details><summary>2 · Files — export / import</summary>'
    + '<div style="padding:0 .8rem .9rem"><p class="muted">Normal website file tools. Files stay on this device — no server upload endpoint is connected, nothing is sent anywhere. Video MP4; audio MP3 320 kbps + WAV master.</p>'
    + '<label>Upload files<input type="file" id="shipUpload" multiple accept=".mp4,.mp3,.wav,.pdf,.txt,.md,.json,.csv,.png,.jpg,.jpeg,.zip"></label>'
    + '<ul class="files" id="shipFileList"></ul>'
    + '<div class="links" style="padding:0"><a href="files.html">Export / Import — JSON · CSV · Markdown</a>'
    + '<button type="button" id="shipDownloadIndex">Download ship index (JSON)</button>'
    + '<button type="button" id="shipDownloadList">Download file list</button></div></div></details>'
    + '<details><summary>2 · Ops</summary><div class="links">'
    + '<a href="d1.html">D1 Ship Computer</a><a href="tree.html">Full ship tree</a>'
    + '<a href="https://pianomanuel.atlassian.net/jira/software/projects/USS/boards/37">Jira USS</a>'
    + '<a href="https://pianomanuel.atlassian.net/wiki/spaces/USS/pages/21626882">Confluence Wiki</a>'
    + '<a href="https://github.com/pianomanuel/pianomanuel.com">GitHub</a></div></details>'
    + '</details>'
    + '<details class="silo"><summary>Silo 2 · Listen — top level, gated 🔒</summary>'
    + '<div class="links"><a href="index.html#listen">Listen — 18+ passcode gate</a>'
    + '<a href="login.html">Private door / sign in</a></div>'
    + '<p class="muted" style="padding:0 .8rem .9rem">Silo rule: Listen is a top-level silo beside the Bridge, behind the gate. This menu carries only the gated door — no titles, no content, no prefetch.</p></details>'
    + '</section>';

  function wireFiles(root) {
    var input = root.querySelector('#shipUpload'), list = root.querySelector('#shipFileList'), picked = [];
    if (input) input.addEventListener('change', function () {
      picked = Array.prototype.slice.call(input.files || []);
      list.innerHTML = picked.map(function (f) {
        return '<li>' + f.name.replace(/[<>&]/g, '') + ' — ' + Math.round(f.size / 1024) + ' KB</li>';
      }).join('') || '<li>No files picked.</li>';
    });
    function download(name, text) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }
    var di = root.querySelector('#shipDownloadIndex');
    if (di) di.addEventListener('click', function () {
      download('uss-nimitz-fury-index.json', JSON.stringify({
        ship: 'USS-NIMITZ-FURY', landing: 'bridge.html', version: '2.12.22',
        decks: PUBLIC_DECKS, silos: ['1 Bridge landing','2 Listen top level gated door only: index.html#listen'],
        database: 'D1 main; public metadata only on this site'
      }, null, 2));
    });
    var dl = root.querySelector('#shipDownloadList');
    if (dl) dl.addEventListener('click', function () {
      download('ship-file-list.json', JSON.stringify(picked.map(function (f) {
        return { name: f.name, size: f.size, type: f.type };
      }), null, 2));
    });
  }

  /* FPV landing — first-person viewscreen after login (?fpv=1) or preview.
     Never auto-blocks normal Bridge access. Tap Enter/Skip/Esc to leave. */
  function fpv() {
    var box = el('<div class="ship-fpv" role="dialog" aria-label="FPV Bridge landing">'
      + '<canvas></canvas><div class="frame"></div><div class="hud">'
      + '<h2>USS-NIMITZ-FURY — Bridge</h2><p>Welcome aboard, Robert. I\'m Eve, and I\'m right here with you.</p>'
      + '<button type="button" id="fpvEnter">Enter Bridge</button>'
      + '<button type="button" class="ghost" id="fpvSkip">Skip</button></div></div>');
    document.body.appendChild(box);
    var cv = box.querySelector('canvas'), ctx = cv.getContext('2d'), stars = [], raf = 0;
    function size() { cv.width = innerWidth; cv.height = innerHeight; }
    size(); addEventListener('resize', size);
    for (var i = 0; i < 160; i++) stars.push({ x: Math.random(), y: Math.random(), z: Math.random() });
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function draw() {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
      stars.forEach(function (s) {
        if (!reduce) { s.z -= 0.004; if (s.z <= 0) s.z = 1; }
        var x = (s.x - .5) / s.z * cv.width + cv.width / 2, y = (s.y - .5) / s.z * cv.height + cv.height / 2;
        ctx.fillStyle = '#ffb612'; ctx.fillRect(x, y, Math.max(1, 3 * (1 - s.z)), Math.max(1, 3 * (1 - s.z)));
      });
      raf = requestAnimationFrame(draw);
    }
    function close() { cancelAnimationFrame(raf); box.classList.remove('on'); box.remove(); }
    box.querySelector('#fpvEnter').addEventListener('click', close);
    box.querySelector('#fpvSkip').addEventListener('click', close);
    addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    box.classList.add('on'); draw();
    prefetchPublic();
  }

  function mount() {
    var host = document.querySelector('[data-ship-tree]') || document.querySelector('.wrap') || document.body;
    if (!document.getElementById('shipTree') && /(bridge|tree)\.html/.test(location.pathname)) {
      var node = el(MENU);
      if (host === document.body) host.appendChild(node); else host.insertBefore(node, host.children[1] || null);
      wireFiles(node);
    }
    if (/[?&]fpv=1/.test(location.search)) fpv();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.ShipTree = { fpv: fpv, prefetchPublic: prefetchPublic, decks: PUBLIC_DECKS };
})();
