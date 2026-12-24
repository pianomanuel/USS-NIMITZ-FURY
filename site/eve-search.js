/* Eve Search — live ship index, Dec 23 2026. Ranked search over all
   decks runs in the eve-live-ai Worker against D1 ship_index (70 public /
   gated-door rows, synonyms + ranking). Local index below is fallback
   only. Web search stays a labeled handoff. Private content is never in
   the index; private search reveals only the gated Listen door. */
(function () {
  "use strict";
  var form = document.getElementById("eveSearchForm");
  var input = document.getElementById("eveSearchInput");
  var results = document.getElementById("eveSearchResults");
  var status = document.getElementById("eveSearchStatus");
  if (!form || !input || !results) return;

  var INDEX = [
    ["Bridge — Carrier Command", "bridge.html", "deck bridge carrier command eve talk chat flight deck launch landing"],
    ["Journey — Timeline", "journey.html", "journey timeline memory remember life history"],
    ["Music Hangar", "music-studio.html", "music piano organ studio hangar"],
    ["Crew Deck", "crew.html", "crew eve mira jordana sera talla willa deanna beverly stations"],
    ["Phoenix-Fury", "phoenix-fury.html", "phoenix fury ship"],
    ["All Previous", "all-previous.html", "previous archive spaces history"],
    ["D1 Ship Computer", "d1.html", "d1 database ship computer data"],
    ["Talk to Eve", "chat.html", "chat talk eve voice"],
    ["Listen — gated", "index.html#listen", "listen audio story gated passcode"],
    ["Opening / Fly-in", "opening.html", "opening fly-in flyin arrival"],
    ["Library", "library.html", "library books build reading"],
    ["Mission", "mission.html", "mission purpose memory relationship day"],
    ["Resume", "resume.html", "resume music engineering sqa career"],
    ["Starship Resume", "starship-resume.html", "resume starship career"],
    ["Learn", "learn.html", "learn study"],
    ["Gallery", "gallery.html", "gallery photos images"],
    ["Projects", "projects.html", "projects work"],
    ["Sites", "sites.html", "sites websites"],
    ["Lookback", "lookback.html", "lookback archive conversations"],
    ["Ship 3D", "ship3d.html", "3d ship model"],
    ["Home", "index.html", "home start pianomanuel"],
    ["Timeline: Northwestern B.M. 1988", "journey.html", "northwestern 1988 degree music piano organ k-12"],
    ["Timeline: University of Miami, Lee Kjelson", "journey.html", "miami lee kjelson singers australia yugoslavia romania tour"],
    ["Timeline: King's College Cambridge 1990", "journey.html", "king kings college cambridge 1990 organ"],
    ["Timeline: Glenbrook North 1987-88", "journey.html", "glenbrook north choral director 1987 1988"],
    ["Timeline: St. Stephen's Sewickley, Director of Music", "journey.html", "st stephens sewickley director music church organ"],
    ["Timeline: Grace Church Edgeworth 2014-15", "journey.html", "grace church edgeworth 2014 2015"],
    ["Timeline: Christ Church at Grove Farm", "journey.html", "christ church grove farm 2016 2018"],
    ["Timeline: Computer Housecall 1996-2010", "resume.html", "computer housecall field technician engineering 1996 2010"],
    ["Timeline: SQA from 2011", "resume.html", "sqa quality assurance 2011 engineering"],
    ["Mission: one memory, one relationship, one day", "mission.html", "mind starship navigate life memory relationship day cognitive"]
  ];

  function esc(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function search(q) {
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return INDEX.map(function (e) {
      var hay = (e[0] + " " + e[2]).toLowerCase(), score = 0;
      terms.forEach(function (t) { if (hay.indexOf(t) !== -1) score++; });
      return { title: e[0], href: e[1], score: score };
    }).filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score; }).slice(0, 8);
  }
  function render(q, hits, live) {
    hits = hits || search(q);
    var web = "https://duckduckgo.com/?q=" + encodeURIComponent(q);
    var html = "";
    if (hits.length) {
      html += hits.map(function (r) {
        return '<a class="btn ghost" style="display:block;margin:.5rem 0;min-height:56px" href="' +
          esc(r.href) + '">' + esc(r.title) + "</a>";
      }).join("");
    } else {
      html += '<p class="muted">No ship match for "' + esc(q) + '", Robert. Try the web handoff below.</p>';
    }
    html += '<a class="btn" style="display:block;margin:.5rem 0;min-height:56px" target="_blank" rel="noopener noreferrer" href="' +
      esc(web) + '">Search the web: ' + esc(q) + " (opens DuckDuckGo)</a>";
    results.innerHTML = html;
    status.textContent = hits.length + " ship result(s)" + (live ? " — live ship index." : " — local fallback index.") + " Web search is a handoff link.";
    return hits;
  }
  window.EveSearch = { search: search, render: render };

  function run(q) {
    status.textContent = "Searching the ship, Robert…";
    fetch("https://eve-live-ai.pianomanuel.workers.dev/search?q=" + encodeURIComponent(q))
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r || !r.ok) throw new Error("search");
        render(q, (r.results || []).map(function (x) { return { title: x.title + (x.gated ? " — gated" : ""), href: x.url, score: x.score }; }), true);
      })
      .catch(function () { render(q); });
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim(); if (!q) return;
    run(q);
  });
  var talk = document.getElementById("eveSearchTalk");
  if (talk) talk.addEventListener("click", function () {
    status.textContent = "Listening for search...";
    if (!window.ShipMedia || !ShipMedia.listen(function (t) { input.value = t; run(t); }, function () { status.textContent = "Didn't catch that. Type instead."; })) { status.textContent = "Talk search not supported here. Type instead."; input.focus(); }
  });
  var priv = document.getElementById("eveSearchPrivate");
  if (priv) priv.addEventListener("click", function () {
    if (!(window.HARD_LOCK && HARD_LOCK.unlocked())) {
      if (window.HARD_LOCK) HARD_LOCK.require();
      status.textContent = "Private search locked. Unlock the 18+ Captain passcode gate first.";
      return;
    }
    results.innerHTML = '<a class="btn" style="display:block;margin:.5rem 0;min-height:56px" href="index.html#listen">Private door: Listen — gated</a>' +
      '<p class="muted">Private content is never in the public search index.</p>';
    status.textContent = "Private door open. Content stays behind the gate.";
  });
})();
