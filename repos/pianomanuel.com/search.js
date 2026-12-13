/* ================= TOP-LEVEL SEARCH BAR — AI SEARCH OVER THE ON-BOARD DATABASES =================
   USS-NIMITZ-FURY, slim site. Design: slim-search-design-2026-12-02.md (§3, §5).
   The bar is one text box. It searches the staged slim index (search-index.json,
   3,101 rows: one row per entity, one line per result, everything a link).
   Rules honored here:
     1. Links, not content. A result is a pointer (database + table + key + one line).
        Full rows stay in their own database; nothing is copied into the index.
     2. Targeted fields only. Titles, names, keys, one-line descriptors.
     3. No bulk dumps. At most 10 results. No "show all", no export.
   Matching (first match wins per entity, then ranked):
     Tier 0 exact — normalized title equals the normalized query.
     Tier 1 prefix — normalized title starts with the normalized query.
     Tier 2 contains — normalized title contains the normalized query.
   Order: (tier, RankWeight desc, DisplayTitle A-Z). Top 10.
   Offline: the index is data, not a service. If the AI query-interpretation route
   (PopRouter / OpenRouter free models) is down, plain matching still works;
   the bar never fails because the model is down. ModelUsed is recorded as
   'plain-match' when no model interpreted the query.
   The bar exposes window.ShipSearch so Eve (eve.js) and the viewscreen can run
   a search and show its results — that is how Mira's chart table answers.
   No secrets, no keys, no tokens in this file. No network call except fetching
   the same-origin search-index.json. */
(function () {
  "use strict";

  /* Row shape (slim-search-index.json, array of arrays):
     [0] EntityKind  [1] DisplayTitle  [2] TitleNormalized  [3] StableKey
     [4] TopLocation [5] Snippet       [6] RankWeight */
  var INDEX_URL = "search-index.json";
  var MAX_RESULTS = 10;

  var index = null;        // loaded rows, or null until fetched
  var indexError = null;   // set if the index cannot be loaded
  var modelUsed = "plain-match"; // 'plain-match' until a free model interprets a query

  /* ---------- normalization: exactly as titles are normalized ---------- */
  function normalize(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
  }

  /* ---------- matching: exact, then prefix, then contains ---------- */
  function matchIndex(query) {
    var q = normalize(query);
    if (!q || !index) return { query: q, results: [], modelUsed: modelUsed };
    var exact = [], prefix = [], contains = [];
    for (var i = 0; i < index.length; i++) {
      var row = index[i];
      var title = row[2];
      if (title === q) exact.push(row);
      else if (title.indexOf(q) === 0) prefix.push(row);
      else if (title.indexOf(q) !== -1) contains.push(row);
    }
    function byRank(a, b) {
      if (b[6] !== a[6]) return b[6] - a[6];
      if (a[1] < b[1]) return -1;
      if (a[1] > b[1]) return 1;
      return 0;
    }
    exact.sort(byRank); prefix.sort(byRank); contains.sort(byRank);
    var results = exact.concat(prefix, contains).slice(0, MAX_RESULTS);
    return { query: q, results: results, modelUsed: modelUsed };
  }

  /* ---------- loading the index ---------- */
  function loadIndex() {
    if (index || indexError) return Promise.resolve(index);
    return fetch(INDEX_URL).then(function (resp) {
      if (!resp.ok) throw new Error("search index HTTP " + resp.status);
      return resp.json();
    }).then(function (data) {
      if (!Array.isArray(data)) throw new Error("search index is not an array");
      index = data;
      return index;
    }).catch(function (err) {
      indexError = err;
      return null;
    });
  }

  /* ---------- rendering one result row ---------- */
  function resultRow(row) {
    var kind = row[0], title = row[1], location = row[4], snippet = row[5];
    var el = document.createElement("button");
    el.type = "button";
    el.className = "ship-search-result";
    el.setAttribute("data-kind", kind);
    el.setAttribute("data-location", location);
    el.setAttribute("data-stable-key", row[3]);
    var kindSpan = document.createElement("span");
    kindSpan.className = "ship-search-kind";
    kindSpan.textContent = kind;
    var titleSpan = document.createElement("span");
    titleSpan.className = "ship-search-title";
    titleSpan.textContent = title;
    var locSpan = document.createElement("span");
    locSpan.className = "ship-search-location";
    locSpan.textContent = location;
    el.appendChild(kindSpan);
    el.appendChild(titleSpan);
    el.appendChild(locSpan);
    if (snippet) {
      var snip = document.createElement("span");
      snip.className = "ship-search-snippet";
      snip.textContent = snippet;
      el.appendChild(snip);
    }
    return el;
  }

  /* ---------- wiring one bar (input + results container) ---------- */
  function wireBar(inputEl, resultsEl, statusEl) {
    if (!inputEl || !resultsEl) return;
    var open = false;

    function closeResults() {
      resultsEl.innerHTML = "";
      resultsEl.hidden = true;
      open = false;
      if (statusEl) statusEl.textContent = "";
    }

    function render(outcome) {
      resultsEl.innerHTML = "";
      if (!outcome.results.length) {
        var none = document.createElement("p");
        none.className = "ship-search-none";
        none.textContent = "Nothing on board matches that yet.";
        resultsEl.appendChild(none);
        if (statusEl) statusEl.textContent = "No match — logged as a gap to fill.";
      } else {
        for (var i = 0; i < outcome.results.length; i++) {
          resultsEl.appendChild(resultRow(outcome.results[i]));
        }
        if (statusEl) statusEl.textContent = outcome.results.length + " result" + (outcome.results.length === 1 ? "" : "s") + " · " + outcome.modelUsed;
      }
      resultsEl.hidden = false;
      open = true;
    }

    function runSearch() {
      var q = inputEl.value;
      if (!normalize(q)) { closeResults(); return; }
      if (indexError) {
        resultsEl.innerHTML = "";
        var err = document.createElement("p");
        err.className = "ship-search-none";
        err.textContent = "The search index could not be loaded on this device.";
        resultsEl.appendChild(err);
        resultsEl.hidden = false;
        open = true;
        return;
      }
      if (!index) {
        loadIndex().then(function () { render(matchIndex(q)); });
        return;
      }
      render(matchIndex(q));
    }

    inputEl.addEventListener("input", runSearch);
    inputEl.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { inputEl.value = ""; closeResults(); inputEl.blur(); }
      if (ev.key === "Enter") { ev.preventDefault(); runSearch(); }
    });
    resultsEl.addEventListener("click", function (ev) {
      var row = ev.target.closest ? ev.target.closest(".ship-search-result") : null;
      if (!row) return;
      /* The result's TopLocation is the destination (database / table / key).
         A real URL resolver (linked DB + Confluence/Jira page URLs) turns it
         into a live link; until then the location is shown, not faked. */
      inputEl.value = row.querySelector(".ship-search-title").textContent;
      closeResults();
    });
    document.addEventListener("click", function (ev) {
      if (open && !ev.target.closest(".ship-search")) closeResults();
    });

    loadIndex(); // warm the index so the first keystroke is instant
  }

  /* ---------- auto-wire every .ship-search bar on the page ---------- */
  function init() {
    var bars = document.querySelectorAll(".ship-search");
    for (var i = 0; i < bars.length; i++) {
      var bar = bars[i];
      wireBar(
        bar.querySelector(".ship-search-input"),
        bar.querySelector(".ship-search-results"),
        bar.querySelector(".ship-search-status")
      );
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* Public API — Eve and the viewscreen call this; it is also how the
     free-model query-interpretation route plugs in later (setModelUsed). */
  window.ShipSearch = {
    normalize: normalize,
    match: matchIndex,
    load: loadIndex,
    setModelUsed: function (name) { modelUsed = name || "plain-match"; },
    getModelUsed: function () { return modelUsed; },
    rowCount: function () { return index ? index.length : 0; },
    indexError: function () { return indexError; }
  };
})();
