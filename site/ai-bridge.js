/* ai-bridge.js — AI Bridge v16.6.0
   One command surface: Eve + the 12 crew. Type or speak; Eve routes
   to a crew member, a ship room, or the ship's public knowledge.
   Public deck only: no keys, no private material, Listen stays gated. */
(function (root) {
  "use strict";
  var CREW = [
    ["eve","Eve","First Officer"],["mira","Mira","Chart table — Search"],
    ["jordana","Jordana","Jira station"],["sera","Sera Quinn","Confluence station"],
    ["talla","Talla","GitHub station"],["willa","Willa","Archive station"],
    ["deanna","Deanna","Voice station"],["beverly","Beverly","Music & wellbeing"],
    ["aurelia","Aurelia Voss","Navigator"],["kaia","Kaia Solenne","Chief Engineer"],
    ["noor","Noor Amara","Archivist"],["celeste","Celeste Marlowe","Listening Officer"]
  ];
  var ROUTES = [
    [/jira|ticket|backlog|sprint/, "Jordana has the orders board, Captain.", "https://pianomanuel.atlassian.net/browse/USS-2736", "Open Jira USS"],
    [/confluence|wiki|record/, "Sera keeps the ship record, Captain.", "https://pianomanuel.atlassian.net/wiki/spaces/USS", "Open Confluence USS"],
    [/github|project|publish|shipyard/, "Talla and Kaia mind the shipyard, Captain.", "projects.html", "Open GitHub Projects"],
    [/journey|personal journey|journey deck/, "The Journey Deck is a room that is also a deck, Captain — one memory, one relationship, one day.", "journey.html", "Open the Journey Deck"],
    [/lookback|past|conversation|archive|memory|remember/, "Noor and Mira hold the archive, Captain — one memory at a time.", "lookback.html", "Open Lookback"],
    [/make a (web)?site|website|new site/, "Willa can branch a new site off the live domain, Captain. Say: Make a site, then its name.", "sites.html", "Open Website Factory"],
    [/listen|audio|story|stories/, "Listen is behind the Captain's gate, Captain — 18+ and passcode, as ordered.", "index.html#listen", "Go to gated Listen"],
    [/chat|talk to eve/, "I am right here, Captain — or open full chat with me.", "chat.html", "Talk to Eve"],
    [/hundred|pages100|100 pages|library pages/, "The hundred pages are on the public deck, Captain.", "pages100/pages/index.html", "Open the hundred pages"],
    [/fly|fly-in|fly in/, "Course plotted, Captain. Ninety-five seconds, or skip straight to me.", "index.html#bridge", "Fly in again"],
    [/status|systems|report/, "All public stations report green, Captain: Bridge, Eve, crew, chat, and the hundred pages. Private decks stay private.", null, null],
    [/help|what can you do|commands/, "Ask for any crew member by name, or say Jira, Confluence, GitHub, Lookback, make a site, Listen, status — or ask me anything about the ship.", null, null]
  ];
  function route(text) {
    var t = String(text || "").toLowerCase().trim();
    if (!t) return { kind: "empty", say: "I am listening, Captain. Ask me, or name any of the crew." };
    for (var i = 0; i < CREW.length; i++) {
      var first = CREW[i][1].split(" ")[0].toLowerCase();
      if (t === first || t.indexOf(first + " ") === 0 || t.indexOf(" " + first) > -1) {
        return { kind: "crew", id: CREW[i][0], name: CREW[i][1], role: CREW[i][2],
                 say: CREW[i][1] + ", " + CREW[i][2] + " — at her station, Captain." };
      }
    }
    for (var j = 0; j < ROUTES.length; j++) {
      if (ROUTES[j][0].test(t)) return { kind: "route", say: ROUTES[j][1], url: ROUTES[j][2], label: ROUTES[j][3] };
    }
    return { kind: "knowledge", say: null };
  }
  function score(chunk, words) {
    var s = 0, hay = JSON.stringify(chunk).toLowerCase();
    words.forEach(function (w) { if (w.length > 2 && hay.indexOf(w) > -1) s++; });
    return s;
  }
  function answerFromKnowledge(data, text) {
    var words = String(text).toLowerCase().split(/[^a-z0-9]+/);
    var chunks = Array.isArray(data) ? data : (data.chunks || data.items || []);
    var best = null, bestScore = 0;
    chunks.forEach(function (c) { var s = score(c, words); if (s > bestScore) { bestScore = s; best = c; } });
    if (!best || !bestScore) return "I do not have that on the public deck yet, Captain. Try Talk to Eve, or name a crew member and I will bring her to you.";
    var body = best.text || best.body || best.content || best.summary || "";
    var title = best.title || best.name || "Ship record";
    return title + " — " + String(body).slice(0, 420);
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { route: route, answerFromKnowledge: answerFromKnowledge, CREW: CREW };
    return;
  }
  function speak(text) {
    if (!("speechSynthesis" in root)) return;
    try { if (root.ShipMedia && root.ShipMedia.speak) root.ShipMedia.speak(text);
      else if (root.EveVoice && root.EveVoice.speak) root.EveVoice.speak(text); } catch (e) {}
  }
  function init() {
    var mount = document.querySelector("[data-ai-bridge]");
    if (!mount) return;
    mount.innerHTML =
      '<section class="ai-bridge" aria-labelledby="ai-bridge-title">' +
      '<h2 id="ai-bridge-title">AI Bridge — Eve &amp; the crew</h2>' +
      '<p class="ab-sub">One command surface, Captain. Type or speak. Eve routes you to crew, rooms, and the ship record.</p>' +
      '<form class="ab-row"><label class="sr-only" for="abInput">Ask Eve or name a crew member</label>' +
      '<input id="abInput" type="text" autocomplete="off" placeholder="Ask Eve — or say Mira, Jira, status, make a site…" />' +
      '<button type="submit">Ask Eve</button>' +
      '<button type="button" id="abMic">Listen</button>' +
      '<button type="button" id="abVoice" aria-pressed="false">Voice: off</button></form>' +
      '<div class="ab-chips" role="group" aria-label="Crew and commands"></div>' +
      '<p class="ab-out" id="abOut" role="status" aria-live="polite">Eve: Welcome to the AI Bridge, Captain. All 12 crew are at their stations.</p>' +
      '<div class="ab-status" id="abStatus" aria-label="Station status"></div></section>';
    var out = mount.querySelector("#abOut"), input = mount.querySelector("#abInput");
    var voiceOn = false, knowledge = null;
    function show(text, url, label) {
      out.textContent = "Eve: " + text;
      if (url && label) { var a = document.createElement("a");
        a.href = url; a.textContent = " " + label + " →"; out.appendChild(a); }
      if (voiceOn) speak(text);
    }
    function bringCrew(id, name) {
      var card = document.querySelector('[data-crew="' + id + '"]');
      if (!card) return;
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      card.classList.add("crew-highlight");
      setTimeout(function () { card.classList.remove("crew-highlight"); }, 4000);
      var talk = card.querySelector("button");
      if (talk) talk.focus({ preventScroll: true });
    }
    function ask(text) {
      var r = route(text);
      if (r.kind === "crew") { show(r.say); bringCrew(r.id, r.name); return; }
      if (r.kind === "route" || r.kind === "empty") { show(r.say, r.url, r.label); return; }
      show("Searching the ship record, Captain…");
      var done = function (data) { show(answerFromKnowledge(data, text)); };
      if (knowledge) { done(knowledge); return; }
      fetch("knowledge.json").then(function (res) { return res.json(); })
        .then(function (data) { knowledge = data; done(data); })
        .catch(function () { show("The ship record did not answer, Captain. Try Talk to Eve."); });
    }
    mount.querySelector("form").addEventListener("submit", function (ev) {
      ev.preventDefault(); ask(input.value); });
    var chips = mount.querySelector(".ab-chips");
    CREW.forEach(function (c) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = c[1];
      b.addEventListener("click", function () { input.value = c[1]; ask(c[1]); });
      chips.appendChild(b);
    });
    ["Status", "Jira", "Lookback", "Make a site"].forEach(function (label) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = label;
      b.addEventListener("click", function () { input.value = label; ask(label); });
      chips.appendChild(b);
    });
    var voiceBtn = mount.querySelector("#abVoice");
    voiceBtn.addEventListener("click", function () {
      voiceOn = !voiceOn; voiceBtn.textContent = "Voice: " + (voiceOn ? "on" : "off");
      voiceBtn.setAttribute("aria-pressed", String(voiceOn));
      if (voiceOn) speak("Voice on, Captain. I have the conn beside you.");
    });
    mount.querySelector("#abMic").addEventListener("click", function () {
      if (!window.ShipMedia || !ShipMedia.listen) { show("This browser does not offer listening, Captain. Type to me, or open Talk to Eve.", "chat.html", "Talk to Eve"); return; }
      show("Listening, Captain…");
      var ok = ShipMedia.listen(function (said) { input.value = said; ask(said); },
        function () { show("I did not catch that, Captain. Type it and I will answer."); });
      if (!ok) show("Listening did not start, Captain. Type to me instead.");
    });
    var status = mount.querySelector("#abStatus");
    [["Bridge","bridge.html"],["Eve chat","chat.html"],["Hundred pages","pages100/pages/index.html"]]
      .forEach(function (pair) {
        var span = document.createElement("span");
        span.innerHTML = '<span class="ab-dot"></span>' + pair[0];
        status.appendChild(span);
        fetch(pair[1], { method: "HEAD" }).then(function (res) {
          span.querySelector(".ab-dot").className = "ab-dot " + (res.ok ? "ok" : "bad");
        }).catch(function () { span.querySelector(".ab-dot").className = "ab-dot bad"; });
      });
    root.USSBridgeAI = { ask: ask, route: route, crew: CREW };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(typeof window !== "undefined" ? window : this);
