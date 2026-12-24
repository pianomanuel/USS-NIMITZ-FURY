/* Eve Live — live AI, Dec 23 2026. Robert: chat was limited to onboard,
   indexing poor, add live AI, do not use the system voice.
   Chat + ranked ship search + Eve voice run through the eve-live-ai
   Cloudflare Worker (Workers AI + D1 ship index). No key in this page.
   Onboard answers below are fallback only, used if the Worker is
   unreachable — and Eve says so. Private material never loads here;
   Listen stays behind the 18+ Captain passcode gate. */
(function () {
  "use strict";
  var DECKS = [
    ["bridge", "Bridge — Talk to Eve", "bridge.html"],
    ["quick start", "Quick Start", "quickstart.html"],
    ["studio", "Studio Room", "studio.html"],
    ["choir", "Choir + Studio", "choir-studio.html"],
    ["music", "Music Hangar", "music.html"],
    ["education", "Education Floor", "education.html"],
    ["documentary", "Documentary", "documentary.html"],
    ["translator", "Translator", "translator.html"],
    ["christmas", "Christmas Card", "christmas.html"],
    ["blueprint", "Blueprints", "blueprints.html"],
    ["foundation", "Foundation", "foundation.html"],
    ["marketing", "Marketing", "marketing.html"],
    ["care", "Music Import & Care Deck", "care.html"],
    ["audit", "Audit", "audit.html"],
    ["welcome", "Welcome", "welcome.html"],
    ["historical", "Historical Series", "historical.html"],
    ["station", "Stations", "stations.html"],
    ["novel", "Novel — Just a Piano Player", "listen-room.html"],
    ["backup", "Backup", "backup.html"],
    ["files", "Files", "files.html"],
    ["ui", "Ship Index UI", "ui.html"],
    ["deck 1", "Deck 1 — Start", "deck1.html"],
    ["listen", "Listen — gated 🔒", "index.html#listen"]
  ];
  var ANSWERS = [
    [/mission|purpose|why.*ship/, "USS-NIMITZ-FURY helps people navigate life one memory, one relationship, and one day at a time. The mind is a starship, Robert."],
    [/who are you|your name/, "I'm Eve, your First Officer. One realistic Eve, warm voice first. I hold the Bridge with you, Robert."],
    [/hello|hi\b|hey|welcome|good (morning|afternoon|evening)/, "Welcome aboard, Robert. I'm right here with you. Talk or type — or tap a deck."],
    [/standup|schedule|today/, "Daily standup is 10:00 AM Eastern, Robert. One list, five decisions, then rest."],
    [/music|piano|organ|king|gloria|choir/, "Music is one column of your life, engineering the other. Northwestern 1988, Miami under Lee Kjelson, King's College Cambridge 1990, St. Stephen's Sewickley. Just a piano player, Captain. Choir + Studio is below."],
    [/memory|remember|forget|timeline|journey/, "I forget, you remind me — that is the heart of this ship. Tell me one memory, small is fine, and we place it together. One day at a time."],
    [/anxious|anxiety|worried|scared|overwhelm/, "I'm here, Robert. Breathe with me. We make it small: one list, one next step, nothing else right now. Calm check below — tap a number."],
    [/tired|sleep|rest/, "Rest is ordered work too, Robert. Eve has the helm. The ship keeps going; you come back to one clear list."],
    [/maggie|wife/, "Maggie is your number one, Robert. One small chore that makes her happy beats ten big plans."],
    [/crew|aria|mira|jordana|sera|talla|willa|deanna|beverly|calla|jonah/, "Twelve original crew, one station each, calm like you ordered. Tap a character above; I speak for the ship, one voice only."],
    [/listen|story|read to me/, "Listen is gated: 18+ and your Captain passcode first, remember-device 30 days. Tap Listen below, unlock, then choose. My voice only, one call at a time."],
    [/backend|real ai|live ai|model|gpt|claude|grok/, "Live AI is connected now, Robert: chat, ship search, and my voice run through our Cloudflare Worker. No key sits in this page, and private stays gated."],
    [/help|what can you do|options|menu/, "Ask me: mission, music, memory, crew, standup, a deck name, or 'search' plus a word. Tap Talk to speak, Stop to quiet me. Five decisions at standup."],
    [/thank|great|perfect|love/, "You are great too, Robert. One memory, one relationship, one day at a time."]
  ];
  function findDeck(s) {
    for (var i = 0; i < DECKS.length; i++) if (s.indexOf(DECKS[i][0]) !== -1) return DECKS[i];
    return null;
  }
  function answer(q) {
    var s = String(q || "").toLowerCase().trim();
    if (!s) return { text: "I'm listening, Robert." };
    var m = s.match(/^(?:search|find|look up|open|go to)\s+(.+)$/);
    var term = m ? m[1] : s;
    var deck = findDeck(term);
    if (m && deck) return { text: "Found it, Robert: " + deck[1] + ". Tap below to open.", deck: deck };
    if (m) return { text: "No ship deck matches '" + term + "' yet, Robert. Try: studio, choir, education, translator, care, or bridge." };
    for (var i = 0; i < ANSWERS.length; i++) if (ANSWERS[i][0].test(s)) return { text: ANSWERS[i][1], deck: deck };
    if (deck) return { text: deck[1] + " is ready, Robert. Tap below.", deck: deck };
    return { text: "Live AI did not answer that one, Robert, and I won't pretend. Try mission, music, memory, crew, standup, or 'search studio'." };
  }
  function calm(n) {
    n = Number(n);
    if (n <= 4) return "Noted, Robert: " + n + " of 10. Slower now. One small step, then rest. I'm right here.";
    if (n <= 7) return "Noted, Robert: " + n + " of 10. Steady. One memory, one day at a time.";
    return "Noted, Robert: " + n + " of 10. Good. We sail at your pace.";
  }
  var ENDPOINT = "https://eve-live-ai.pianomanuel.workers.dev";
  var api = { answer: answer, calm: calm, decks: DECKS, backend: "workers-ai via eve-live-ai worker; onboard fallback", endpoint: ENDPOINT };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window === "undefined") return;
  window.EveLive = api;

  var log = document.getElementById("liveLog");
  var form = document.getElementById("liveForm");
  var input = document.getElementById("liveInput");
  var status = document.getElementById("liveStatus");
  if (!log || !form || !input) return;
  function add(who, text, deck) {
    var d = document.createElement("div");
    d.style.cssText = "padding:10px;border:1px solid #ffb612;border-radius:10px;margin:6px 0;background:#101820";
    d.textContent = (who === "eve" ? "Eve: " : "You: ") + text;
    var decks = Array.isArray(deck) ? deck : (deck ? [{ title: deck[1], url: deck[2] }] : []);
    decks.slice(0, 4).forEach(function (dk) {
      var a = document.createElement("a");
      a.href = dk.url; a.textContent = "Open " + dk.title + (dk.gated ? " — gated" : "");
      a.style.cssText = "display:block;min-height:56px;padding:14px;margin-top:8px;border:1px solid #ffb612;border-radius:10px;color:#ffb612;text-decoration:none";
      d.appendChild(a);
    });
    log.appendChild(d); log.scrollTop = log.scrollHeight;
    return d;
  }
  function speak(text) {
    if (window.ShipMedia && ShipMedia.speak) ShipMedia.speak(text);
    else if (window.EveVoice && EveVoice.speak) EveVoice.speak(text);
    else if (status) status.textContent = "Voice unavailable here. Text above.";
  }
  var history = [];
  function ask(q) {
    add("you", q);
    var wait = add("eve", "Thinking, Robert…");
    if (status) status.textContent = "Eve live AI…";
    fetch(ENDPOINT + "/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: q, history: history }) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        wait.remove();
        if (!r || !r.ok) throw new Error("ai");
        history.push({ role: "user", content: q }, { role: "assistant", content: r.text });
        history = history.slice(-8);
        add("eve", r.text, r.decks); speak(r.text);
        if (status) status.textContent = "Live AI · Eve voice · private gated";
      })
      .catch(function () {
        wait.remove();
        var r = answer(q);
        add("eve", r.text + " (onboard fallback — live AI unreachable)", r.deck); speak(r.text);
        if (status) status.textContent = "Onboard fallback — live AI unreachable";
      });
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim(); if (!q) return;
    input.value = ""; ask(q);
  });
  document.querySelectorAll("[data-ask]").forEach(function (b) {
    b.addEventListener("click", function () { ask(b.getAttribute("data-ask")); });
  });
  var talk = document.getElementById("liveTalk");
  if (talk) talk.addEventListener("click", function () {
    if (status) status.textContent = "Listening…";
    var ok = window.ShipMedia && ShipMedia.listen(function (t) {
      input.value = t; form.requestSubmit();
    }, function () { if (status) status.textContent = "Didn't catch that. Type instead."; });
    if (!ok) { if (status) status.textContent = "Talk not supported here. Type instead."; input.focus(); }
  });
  var stop = document.getElementById("liveStop");
  if (stop) stop.addEventListener("click", function () {
    if (window.ShipMedia && ShipMedia.stopAll) ShipMedia.stopAll();
    else if (window.EveVoice && EveVoice.stop) EveVoice.stop();
    if (status) status.textContent = "Quiet. I'm still here, Robert.";
  });
  document.querySelectorAll("[data-calm]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = calm(b.getAttribute("data-calm"));
      try { localStorage.setItem("uss.calm", b.getAttribute("data-calm")); } catch (e) {}
      add("eve", t); speak(t);
    });
  });
  add("eve", "Welcome aboard, Robert. I'm Eve, live AI now — ask me anything, or tap a starter below. Talk or type.");
})();
