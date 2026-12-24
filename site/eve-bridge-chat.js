/* Eve Bridge AI chat — Dec 22, 2026. Clean public manifest chat.
   Honest limit: no AI backend connected; answers from ship manifest below.
   Voice: EveVoice sole route, track audio paused first.
   Private mode: speech only after 18+ Captain passcode gate unlock. */
(function () {
  "use strict";
  var log = document.getElementById("eveChatLog");
  var form = document.getElementById("eveChatForm");
  var input = document.getElementById("eveChatInput");
  var status = document.getElementById("eveChatStatus");
  if (!log || !form || !input) return;
  var privateMode = false;

  var ANSWERS = [
    [/mission|ship|fury|purpose/, "USS-NIMITZ-FURY helps people navigate life one memory, one relationship, and one day at a time. The mind is a starship, Robert."],
    [/bridge|deck|station/, "This is the Bridge, Deck 1, the Alpha. From here: Journey, Listen, Crew, Library, and me. Tap a deck below, or ask me where to go."],
    [/crew|mira|jordana|sera|talla|willa|deanna|beverly/, "Crew stations: Eve First Officer, Mira Ops, Jordana Engineering, Sera Quinn Engineering and SQA, Talla Security, Willa Conn, Deanna Counsel, Beverly Medical."],
    [/music|piano|organ|king/, "Music is one column of your life, engineering the other. Northwestern, Miami under Lee Kjelson, King's College Cambridge in 1990, St. Stephen's Sewickley. Just a piano player, Captain."],
    [/journey|timeline|memory|remember/, "Journey holds your timeline. I forget, you remind me — that is the heart of this ship. Open Journey from the Bridge decks."],
    [/listen|story|audio/, "Listen is gated: 18+ and your Captain passcode first. Tap Listen, unlock, then Story 1 or the other story. My voice only."],
    [/hello|hi|hey|welcome/, "Welcome aboard, Robert. I'm right here. Ask me about the mission, crew, Bridge, Journey, or Listen."],
    [/who are you|eve/, "I'm Eve, your First Officer on USS-NIMITZ-FURY. Short dark bob, black and gold. I hold the Bridge with you."]
  ];

  function add(who, text) {
    var d = document.createElement("div");
    d.className = "eve-msg " + who;
    d.textContent = (who === "eve" ? "Eve: " : "You: ") + text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  }
  function speak(text) {
    if (privateMode && !(window.HARD_LOCK && HARD_LOCK.unlocked())) {
      if (window.HARD_LOCK) HARD_LOCK.require();
      status.textContent = "Private speech locked. Unlock 18+ gate first.";
      return;
    }
    document.querySelectorAll("audio").forEach(function (a) { a.pause(); });
    if (window.EveVoice && EveVoice.speak) EveVoice.speak(text);
    else status.textContent = "Voice unavailable on this device. Text reply above.";
  }
  function answer(q) {
    var s = q.toLowerCase();
    for (var i = 0; i < ANSWERS.length; i++) if (ANSWERS[i][0].test(s)) return ANSWERS[i][1];
    return "I'm here, Robert. Ask me again and I'll answer online.";
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim(); if (!q) return;
    input.value = "";
    add("you", q);
    var m = q.match(/^(?:search|find|look up)\s+(.+)$/i);
    if (m && window.EveSearch) {
      var hits = EveSearch.render(m[1]);
      document.getElementById("eveSearchInput").value = m[1];
      document.getElementById("eveSearch").scrollIntoView({ behavior: "smooth" });
      var sa = hits.length
        ? "Found " + hits.length + " on the ship, Robert. Top match: " + hits[0].title + ". Results below, tappable. Web handoff there too."
        : "No ship match, Robert. Web search handoff is below the search box.";
      add("eve", sa); speak(sa); return;
    }
    status.textContent="Eve is thinking online...";
    var ask=window.EveOnline?EveOnline.ask:function(q){return fetch("https://ship-hub.pianomanuel.workers.dev/command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:q})}).then(function(r){return r.json();}).then(function(d){return d.text;});};
    ask(q).then(function(a){add("eve",a);speak(a);status.textContent="Eve online — D1 first, live AI";}).catch(function(){var a=answer(q);add("eve",a);speak(a);});
  });
  document.getElementById("eveTalk").addEventListener("click", function () {
    status.textContent = "Listening...";
    if (!window.ShipMedia || !ShipMedia.listen(function (t) { input.value = t; form.requestSubmit(); }, function () { status.textContent = "Didn't catch that. Type instead."; })) { status.textContent = "Talk input not supported here. Type instead."; input.focus(); }
  });
  document.getElementById("eveStop").addEventListener("click", function () {
    if (window.speechSynthesis) speechSynthesis.cancel();
    document.querySelectorAll("audio").forEach(function (a) { a.pause(); });
    status.textContent = "Voice stopped.";
  });
  document.getElementById("evePrivate").addEventListener("click", function () {
    privateMode = true;
    if (window.HARD_LOCK && !HARD_LOCK.unlocked()) { HARD_LOCK.require(); status.textContent = "Private mode: unlock 18+ gate. Speech stays locked until then."; }
    else status.textContent = "Private mode unlocked.";
  });
  document.getElementById("eveClose").addEventListener("click", function () {
    document.getElementById("eveBridgeChat").style.display = "none";
    document.getElementById("eveOpen").style.display = "inline-block";
  });
  document.getElementById("eveOpen").addEventListener("click", function () {
    document.getElementById("eveBridgeChat").style.display = "block";
    this.style.display = "none";
    input.focus();
  });

  add("eve", "Welcome aboard, Robert. I'm right here. Talk or type.");
})();
