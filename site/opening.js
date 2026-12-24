/* USS-NIMITZ-FURY — Floating Open (original, v16.13.0 — lengthened to 45s Dec 16, 2026)
   Robert, Dec 16 2026: "instead of a static fly in, maybe create the
   floating into space like a famous space-film open, but not that film."
   So: our own words, our own ship, drifting — ivory and gold, centered,
   rising slowly through a starfield. No borrowed
   text, music, or styling. Skip / Enter / Esc always available.
   Reduced motion: still stars, all words at once, no auto-dismiss. */
(function () {
  "use strict";
  var LINES = [
    ["gold", "Somewhere between memory and morning"],
    ["ship-name", "USS-NIMITZ-FURY"],
    ["", "A ship keeps her lights on for anyone"],
    ["", "whose mind does not always keep what it should."],
    ["", "One memory. One relationship. One day at a time."],
    ["", "You forget — we remind you."],
    ["gold", "Welcome aboard, Captain"]
  ];
  var reduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var standalone = /opening\.html$/.test(location.pathname);

  var root = document.createElement("div");
  root.id = "floatingOpen";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", "Opening: floating into space aboard the USS-NIMITZ-FURY");
  root.innerHTML =
    '<canvas aria-hidden="true"></canvas><div class="fo-nebula" aria-hidden="true"></div>' +
    '<svg class="fo-ship" viewBox="0 0 300 120" aria-hidden="true">' +
    '<ellipse cx="118" cy="46" rx="104" ry="20" fill="#17181c" stroke="#d4af37" stroke-width="2"/>' +
    '<ellipse cx="118" cy="38" rx="46" ry="13" fill="#0c0c0e" stroke="#e8cf7a"/>' +
    '<circle cx="118" cy="30" r="5" fill="#ffe9b0"/>' +
    '<path d="M150 58 L216 82 L238 82 L196 58 Z" fill="#17181c" stroke="#d4af37"/>' +
    '<rect x="196" y="70" width="86" height="13" rx="6" fill="#17181c" stroke="#d4af37"/>' +
    '<rect x="206" y="74" width="66" height="4" rx="2" fill="#86c5e8"/>' +
    '<rect x="196" y="92" width="86" height="13" rx="6" fill="#17181c" stroke="#d4af37"/>' +
    '<rect x="206" y="96" width="66" height="4" rx="2" fill="#86c5e8"/>' +
    '<circle cx="52" cy="48" r="2.4" fill="#ffd98a"/><circle cx="88" cy="52" r="2.4" fill="#ffd98a"/>' +
    '<circle cx="150" cy="52" r="2.4" fill="#ffd98a"/><circle cx="184" cy="46" r="2.4" fill="#ffd98a"/></svg>' +
    '<div class="fo-words"></div>' +
    '<p class="fo-sr">The USS-NIMITZ-FURY floats through deep space. ' +
    'One memory, one relationship, one day at a time. You forget, we remind you.</p>' +
    '<div class="fo-actions">' +
    '<button type="button" class="primary" data-fo="enter">Enter the Bridge</button>' +
    '<button type="button" data-fo="skip">Skip the opening</button></div>';
  var words = root.querySelector(".fo-words");
  LINES.forEach(function (l) {
    var p = document.createElement("p");
    p.className = "fo-line" + (l[0] ? " " + l[0] : "");
    p.textContent = l[1];
    words.appendChild(p);
  });
  document.body.appendChild(root);
  document.documentElement.style.overflow = "hidden";

  /* Starfield: slow parallax drift toward the viewer, canvas only. */
  var canvas = root.querySelector("canvas"), ctx = canvas.getContext("2d");
  var stars = [], raf = 0, t0 = performance.now();
  function size() {
    canvas.width = root.clientWidth; canvas.height = root.clientHeight;
    stars = [];
    for (var i = 0; i < 340; i++) stars.push({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      z: 0.25 + Math.random() * 0.75, r: Math.random() * 1.5 + 0.3,
      tw: Math.random() * Math.PI * 2
    });
  }
  function draw(now) {
    var t = (now - t0) / 1000;
    ctx.fillStyle = "#010102"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    stars.forEach(function (s) {
      var y = (s.y + t * 7 * s.z) % canvas.height;
      var x = s.x + Math.sin(t * 0.14 + s.tw) * 6 * s.z;
      ctx.globalAlpha = 0.35 + 0.6 * s.z * (0.7 + 0.3 * Math.sin(t * 1.6 + s.tw));
      ctx.fillStyle = s.z > 0.8 ? "#fff6dd" : "#cfd8ea";
      ctx.beginPath(); ctx.arc(x, y, s.r * s.z + 0.3, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (!reduced) raf = requestAnimationFrame(draw);
  }
  size(); draw(t0);
  window.addEventListener("resize", size);

  var closed = false, timer = 0;
  function close(goBridge) {
    if (closed) return; closed = true;
    cancelAnimationFrame(raf); clearTimeout(timer);
    root.hidden = true;
    document.documentElement.style.overflow = "";
    document.removeEventListener("keydown", onKey);
    if (standalone) { location.href = goBridge ? "bridge.html" : "index.html"; return; }
    if (goBridge) {
      if (typeof window.showPage === "function") window.showPage("bridge");
      var el = document.getElementById("bridge-title") ||
               document.getElementById("bridge3dMount");
      if (el) el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
    document.dispatchEvent(new CustomEvent("uss:opening-done"));
  }
  function onKey(e) { if (e.key === "Escape") close(false); }
  document.addEventListener("keydown", onKey);
  root.querySelector('[data-fo="enter"]').addEventListener("click", function () { close(true); });
  root.querySelector('[data-fo="skip"]').addEventListener("click", function () { close(false); });
  root.querySelector('[data-fo="enter"]').focus({ preventScroll: true });
  /* Drift ends on its own after the last line lands; never traps anyone. */
  if (!reduced) timer = setTimeout(function () { close(false); }, 45000);
  window.ussFloatingOpen = { close: close };
})();
