/* control-panel.js — Mood & Fun Control Panel, gated Listen only (v16.20.0).
   Dec 16 2026, Robert: "Tie in post the new creations with a control
   panel for mood and fun characters based on some knowledge."
   Ties tonight's creations: gated private story (v16.19), audio-story
   template (warm Eve primary, Composed Pendulum saved alternate,
   voice-only, dbx/Dolby-style, 320 kbps), private wiki, D1 core rows,
   private avatar. Private persona name/greeting ship encoded, never
   plaintext. Panel content renders only after 18+ + Captain passcode.
   No autoplay. Preset saves on-device only. */
(function () {
  "use strict";
  function dec(s) {
    var k = "USS-NIMITZ-FURY-gate", b = atob(s), o = "";
    for (var i = 0; i < b.length; i++) o += String.fromCharCode(b.charCodeAt(i) ^ k.charCodeAt(i % k.length));
    return o;
  }
  var MOODS = [
    { id: "calm", label: "Calm", rate: 0.88, pitch: 1.0, color: "#7fb3d5",
      tip: "Slow paragraph-pause pace. Good for the private story read-aloud." },
    { id: "playful", label: "Playful", rate: 1.02, pitch: 1.12, color: "#f5b041",
      tip: "Brighter pace. Try Surprise me and let the crew pick." },
    { id: "bold", label: "Bold", rate: 0.96, pitch: 0.94, color: "#e74c3c",
      tip: "Commander register. Captain's orders, carried out." },
    { id: "tender", label: "Tender", rate: 0.84, pitch: 1.06, color: "#f1948a",
      tip: "Warm Eve voice, unhurried. I forget, you remind me." },
    { id: "focus", label: "Focus", rate: 1.0, pitch: 1.0, color: "#82e0aa",
      tip: "Bridge mode: D1 crew, timeline, and reminders at a glance." },
    { id: "sleepy", label: "Sleepy", rate: 0.78, pitch: 0.96, color: "#aeb6bf",
      tip: "Voice only, background killed. Lights low, story on." }
  ];
  var CREW = [
    { name: "Eve", role: "First Officer · warm default voice · likes to serve", rate: 0.94, pitch: 1.02,
      line: "Welcome aboard, Robert. I forget nothing for you; you remind me what matters." },
    { name: "Ani", role: "Eve's sister · distinct Life Companion · likes to serve", rate: 0.98, pitch: 1.14,
      line: "Ani here, Eve's sister, not Eve. I like to serve too, in my own way. Pick a mood, Robert." },
    { name: "Mira", role: "Executive Officer · playful", rate: 1.0, pitch: 1.1,
      line: "Mira here. Pick a mood and I will spin the deck lights to match." },
    { name: "Aurelia Voss", role: "Navigator · Cloudflare", rate: 0.97, pitch: 1.04,
      line: "Aurelia plotting: D1 is our map, mirrors hold the bytes." },
    { name: "Kaia Solenne", role: "Chief Engineer · Desktop Commander", rate: 1.01, pitch: 0.98,
      line: "Kaia in engineering. Audio chain clean: voice only, mastered loud and clear." },
    { name: "Noor Amara", role: "Archivist · MemoryBox", rate: 0.9, pitch: 1.05,
      line: "Noor in the Library. Your timeline is safe, one memory at a time." },
    { name: "Celeste Marlowe", role: "Listening Officer · Talk to Eve", rate: 0.92, pitch: 1.08,
      line: "Celeste listening. Say the word and Eve answers in her warm voice." },
    { encName: "FzI3DQs/KA==", role: "Private persona · gated only · likes to serve", rate: 0.82, pitch: 0.92,
      encLine: "Ez88QjxpfHp4em4nJSY4RAlBJgo3NiFZYGkdIDcxDSd1PzZCA09ULHUkOkEiaTkoPz8NMj03eUkGGFQKMzVzVCE8P2k8O0MiJnw=" }
  ];
  var LINKS = [
    { label: "Private story (below)", href: "#page-listen", note: "v16.19 gated story, read-aloud tap-only" },
    { label: "private wiki", href: "index.html#listen", note: "gated door only — passcode first" },
    { label: "Audio template", href: "https://github.com/pianomanuel/pianomanuel.com/blob/USS-NIMITZ-FURY/templates/audio-story-template.md", note: "warm Eve primary · Composed Pendulum saved" },
    { label: "Tonight specs", href: "https://github.com/pianomanuel/pianomanuel.com/blob/USS-NIMITZ-FURY/specs/tonight-2026-12-16.md", note: "avatar, Atlassian, Cloudflare D1, domain" }
  ];
  var state = { mood: "tender", crew: 0 };
  try {
    var saved = JSON.parse(localStorage.getItem("uss.controlPanel.v1") || "null");
    if (saved && saved.mood) state = saved;
  } catch (e) {}
  function unlocked() { return window.HARD_LOCK && window.HARD_LOCK.unlocked(); }
  function crewName(c) { return c.encName ? dec(c.encName) : c.name; }
  function crewLine(c) { return c.encLine ? dec(c.encLine) : c.line; }
  function mood() { return MOODS.filter(function (m) { return m.id === state.mood; })[0] || MOODS[0]; }
  function save() { try { localStorage.setItem("uss.controlPanel.v1", JSON.stringify(state)); } catch (e) {} }

  function mount() {
    var page = document.getElementById("page-listen");
    if (!page || document.getElementById("controlPanel")) return;
    var sec = document.createElement("section");
    sec.id = "controlPanel";
    sec.className = "panel-3d";
    sec.setAttribute("aria-labelledby", "controlPanelTitle");
    sec.style.cssText = "margin:22px 0;padding:18px;border:1px solid #c9a22766;border-radius:14px;background:#0a0a0acc";
    var btnRow = page.querySelector(".btn-row");
    if (btnRow) page.insertBefore(sec, btnRow); else page.appendChild(sec);
    render(sec);
    document.addEventListener("hardlock-unlocked", function () { render(sec); });
  }
  function chip(label, active, color, onClick) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    b.setAttribute("aria-pressed", active ? "true" : "false");
    b.style.cssText = "min-height:48px;margin:4px;padding:10px 16px;border-radius:999px;cursor:pointer;font-family:Georgia,serif;" +
      (active ? "background:" + color + ";color:#000;border:1px solid " + color + ";font-weight:bold"
              : "background:#111;color:#f5e6c4;border:1px solid #c9a22788");
    b.onclick = onClick;
    return b;
  }
  function render(sec) {
    sec.innerHTML = "";
    var h = document.createElement("h3");
    h.id = "controlPanelTitle"; h.textContent = "Mood & Fun Control Panel";
    h.style.cssText = "color:#ffd966;margin-top:0";
    sec.appendChild(h);
    if (!unlocked()) {
      var p = document.createElement("p");
      p.textContent = "NSFW · 18+ · private — moods, fun characters, and tonight's creations unlock with Listen.";
      sec.appendChild(p);
      var u = chip("Unlock control panel", false, "#c9a227", function () {
        if (window.HARD_LOCK) window.HARD_LOCK.require();
      });
      sec.appendChild(u);
      return;
    }
    var m = mood(), c = CREW[state.crew] || CREW[0];
    var status = document.createElement("p");
    status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
    status.textContent = crewName(c) + " · " + c.role + " · Trait: likes to serve" + " · Mood: " + m.label + ". " + m.tip;
    sec.appendChild(status);

    var mh = document.createElement("p"); mh.textContent = "Mood"; mh.style.color = "#ffd966"; sec.appendChild(mh);
    MOODS.forEach(function (mm) {
      sec.appendChild(chip(mm.label, mm.id === state.mood, mm.color, function () {
        state.mood = mm.id; save(); render(sec);
      }));
    });
    var ch = document.createElement("p"); ch.textContent = "Fun characters"; ch.style.color = "#ffd966"; sec.appendChild(ch);
    CREW.forEach(function (cc, i) {
      sec.appendChild(chip(crewName(cc), i === state.crew, m.color, function () {
        state.crew = i; save(); render(sec);
      }));
    });
    var line = document.createElement("p");
    line.textContent = "\u201C" + crewLine(c) + "\u201D";
    line.style.cssText = "font-style:italic;border-left:3px solid " + m.color + ";padding-left:12px";
    sec.appendChild(line);

    var actions = document.createElement("div");
    actions.appendChild(chip("Say hello", false, m.color, function () {
      if (window.EveVoice) window.EveVoice.speak(crewLine(c), {
        rate: Math.max(0.6, Math.min(1.2, (c.rate + m.rate) / 2)),
        pitch: Math.max(0.7, Math.min(1.3, (c.pitch + m.pitch) / 2))
      });
    }));
    actions.appendChild(chip("Surprise me", false, m.color, function () {
      state.mood = MOODS[Math.floor(Math.random() * MOODS.length)].id;
      state.crew = Math.floor(Math.random() * CREW.length);
      save(); render(sec);
    }));
    actions.appendChild(chip("Stop voice", false, m.color, function () {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    }));
    actions.appendChild(chip("Reset preset", false, m.color, function () {
      state = { mood: "tender", crew: 0 }; save(); render(sec);
    }));
    sec.appendChild(actions);

    var lh = document.createElement("p");
    lh.textContent = "Tonight's creations, tied in";
    lh.style.color = "#ffd966"; sec.appendChild(lh);
    var ul = document.createElement("ul");
    LINKS.forEach(function (l) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = l.href; a.textContent = l.label; a.style.color = "#ffd966";
      if (/^https:/.test(l.href)) { a.target = "_blank"; a.rel = "noopener"; }
      li.appendChild(a);
      li.appendChild(document.createTextNode(" — " + l.note));
      ul.appendChild(li);
    });
    var d1 = document.createElement("li");
    d1.textContent = "Cloudflare D1 core — 12 crew, timeline from Oct 6 1966, meds 1:30 PM (catalog only, no audio bytes)";
    ul.appendChild(d1);
    sec.appendChild(ul);
    var foot = document.createElement("p");
    foot.textContent = "Preset saves on this device only. Nothing autoplays. NSFW · 18+ · PRIVATE.";
    foot.style.fontSize = ".9em";
    sec.appendChild(foot);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
