/* Eve Menu — Dec 22, 2026. Story / Listen / General Chat / Search.
   Database at Eve's disposal, honestly: D1 public metadata (linked,
   read-only here — no database changes), the ship public search index,
   and the clean public timeline. Private database/Listen content is never
   in client code; it stays behind the 18+ Captain passcode gate.
   No server AI/search key in client. Eve voice sole spoken route. */
(function () {
  "use strict";
  var panel = document.getElementById("eveMenuPanel");
  var status = document.getElementById("eveMenuStatus");
  if (!panel) return;
  var STORY = "Welcome aboard, Robert. I'm Eve, and I'm right here with you. " +
    "This ship is your mind made a starship: one memory, one relationship, " +
    "one day at a time. Music on one side, engineering on the other, and " +
    "you at the conn. Private stories stay behind your gate in Listen.";
  function speak(t) {
    document.querySelectorAll("audio,video").forEach(function (a) { a.pause(); });
    if (window.EveVoice && EveVoice.speak) EveVoice.speak(t);
    else if (status) status.textContent = "Voice unavailable here. Text above.";
  }
  function show(html) { panel.innerHTML = html; panel.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
  function btn(id, label, ghost) {
    return '<button type="button" id="' + id + '"' + (ghost ? ' class="ghost"' : "") +
      ' style="min-height:56px;margin:.4rem .4rem .4rem 0">' + label + "</button>";
  }
  var modes = {
    story: function () {
      show("<h3>Story</h3><p>" + STORY + "</p>" +
        btn("eveStoryRead", "Read story aloud") +
        '<a class="btn ghost" style="min-height:56px" href="journey.html">Journey story</a> ' +
        '<a class="btn ghost" style="min-height:56px" href="mission.html">Mission story</a>' +
        "<p class=\"muted\">Private stories: Listen, gated 18+ passcode.</p>");
      document.getElementById("eveStoryRead").addEventListener("click", function () { speak(STORY); });
      status.textContent = "Story open, Robert.";
    },
    listen: function () {
      if (!(window.HARD_LOCK && HARD_LOCK.unlocked())) {
        show("<h3>Listen — gated</h3><p>18+ and your Captain passcode first, Robert. " +
          "Private database and stories never load before unlock.</p>" +
          btn("eveListenUnlock", "Unlock Listen"));
        document.getElementById("eveListenUnlock").addEventListener("click", function () {
          if (window.HARD_LOCK) HARD_LOCK.require();
          status.textContent = "Gate open. Unlock, then tap Listen again.";
        });
        status.textContent = "Listen locked. Gate first.";
        return;
      }
      show("<h3>Listen — unlocked</h3><p>Your gated stories, my voice only.</p>" +
        '<a class="btn" style="min-height:56px" href="index.html#listen">Open Listen</a>');
      status.textContent = "Listen unlocked.";
    },
    chat: function () {
      show("<h3>General Chat</h3><p>Talk or type below, Robert. I answer from the " +
        "ship database at my disposal: D1 public metadata, ship index, clean timeline. " +
        "No server AI key in this page — honest limit, nothing faked.</p>" +
        btn("eveChatTalk2", "Talk to Eve"));
      var input = document.getElementById("eveChatInput");
      document.getElementById("eveChatTalk2").addEventListener("click", function () {
        var t = document.getElementById("eveTalk"); if (t) t.click();
      });
      document.getElementById("eveBridgeChat").scrollIntoView({ behavior: "smooth" });
      if (input) input.focus();
      status.textContent = "General chat ready.";
    },
    search: function () {
      show("<h3>Search</h3><p>Search decks, pages, timeline — or tell me in chat: " +
        "\"search music\". Web is a labeled handoff.</p>" + btn("eveSearchGo", "Open Eve Search"));
      document.getElementById("eveSearchGo").addEventListener("click", function () {
        document.getElementById("eveSearch").scrollIntoView({ behavior: "smooth" });
        var i = document.getElementById("eveSearchInput"); if (i) i.focus();
      });
      document.getElementById("eveSearch").scrollIntoView({ behavior: "smooth" });
      status.textContent = "Search ready.";
    }
  };
  ["Story", "Listen", "Chat", "Search"].forEach(function (name) {
    var el = document.getElementById("eveMenu" + name);
    if (el) el.addEventListener("click", modes[name.toLowerCase()]);
  });
  /* Opening 45s line1: base64 chunks -> blob video, clean, no organ/faces. */
  var play = document.getElementById("eveOpeningPlay");
  if (play) play.addEventListener("click", function () {
    var v = document.getElementById("eveOpeningVideo");
    play.disabled = true; play.textContent = "Loading opening...";
    var parts = [], chain = Promise.resolve();
    for (var i = 0; i < 6; i++) (function (n) {
      chain = chain.then(function () {
        return fetch("media/opening45-" + n + ".b64").then(function (r) {
          if (!r.ok) throw new Error("chunk " + n); return r.text();
        }).then(function (t) { parts[n] = t.trim(); });
      });
    })(i);
    chain.then(function () {
      var bin = atob(parts.join("")), bytes = new Uint8Array(bin.length);
      for (var j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
      v.src = URL.createObjectURL(new Blob([bytes], { type: "video/mp4" }));
      v.style.display = "block"; play.style.display = "none"; v.play();
      status.textContent = "Opening playing, Robert.";
    }).catch(function () {
      play.disabled = false; play.textContent = "Play Opening (45s)";
      status.textContent = "Opening failed to load. Try again.";
    });
  });
})();
