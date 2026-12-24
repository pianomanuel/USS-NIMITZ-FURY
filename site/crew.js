/* crew.js — AI characters on the Bridge (USS-NIMITZ-FURY v16.3.0)
   Animated presence for the 12 seats: Eve, Mira, Jordana, Sera Quinn,
   Talla, Willa, Deanna, Beverly, Aurelia Voss, Kaia Solenne, Noor Amara, Celeste Marlowe.
   Talk/Listen route through ShipMedia, the one driver; each seat
   keeps her own pace/pitch/line. Where listening is not offered,
   the character answers in text and points to Talk to Eve chat.
   Public deck only. Private/gated material stays behind gate.js —
   nothing private is loaded, named, or linked here. */
(function () {
  "use strict";
  var CREW = {
    eve:     { project: "Product Manager Eve", projectUrl: "https://pianomanuel.atlassian.net/browse/USS-2737", station: "Gmail & Calendar — comms", pitch: 1.02, rate: 0.94, line: "Welcome to the Bridge, Captain. I have the conn beside you. One memory, one relationship, one day at a time." },
    mira:    { project: "Lookback & Search", projectUrl: "lookback.html", station: "AI models — search & charts", pitch: 1.08, rate: 0.98, line: "Mira at the chart table, Captain. Tell me what you are looking for and I will search the ship's record." },
    jordana: { project: "Jira USS", projectUrl: "https://pianomanuel.atlassian.net/browse/USS-2736", station: "Jira — orders & tickets", pitch: 0.98, rate: 0.96, line: "Jordana at my station, Captain. Ready when you are." },
    sera:    { project: "Confluence USS", projectUrl: "https://pianomanuel.atlassian.net/wiki/spaces/USS", station: "Confluence — ship record", pitch: 1.12, rate: 0.92, line: "Sera Quinn here, Captain. The deck is quiet and I am listening." },
    talla:   { project: "GitHub Projects", projectUrl: "projects.html", station: "GitHub — shipyard & publish", pitch: 0.94, rate: 1.0,  line: "Talla reporting, Captain. Standing by at my station." },
    willa:   { project: "Sites", projectUrl: "sites.html", station: "Google Drive & Docs — archive", pitch: 1.06, rate: 0.9,  line: "Willa here, Captain. Take your time. I am not going anywhere." },
    deanna:  { project: "Talk to Eve", projectUrl: "chat.html", station: "Voice — speaks & listens", pitch: 1.0,  rate: 0.9,  line: "Deanna on the Bridge, Captain. I can sense you have something on your mind." },
    beverly: { project: "Bridge", projectUrl: "bridge.html", station: "Spotify — music & wellbeing", pitch: 0.96, rate: 0.95, line: "Beverly here, Captain. All stations report well. How are you feeling today?" },
    aurelia: { project: "pianomanuel.com", projectUrl: "https://pianomanuel.com", station: "Cloudflare — DNS & course", pitch: 1.04, rate: 0.93, line: "Aurelia Voss, Navigator, Captain. Course plotted — tell me where your heart wants to go today." },
    kaia:    { project: "GitHub Projects", projectUrl: "projects.html", station: "Desktop Commander — the Mac & systems", pitch: 0.92, rate: 1.02, line: "Kaia Solenne, Chief Engineer. All systems green, Captain — I will keep her humming." },
    noor:    { project: "Lookback Archive", projectUrl: "lookback.html", station: "Library — MemoryBox & archive", pitch: 1.0,  rate: 0.88, line: "Noor Amara, Archivist. Your memories are safe with me, Captain — ask and I will find them." },
    celeste: { project: "Talk to Eve", projectUrl: "chat.html", station: "Talk to Eve — listening & counsel", pitch: 1.1,  rate: 0.86, line: "Celeste Marlowe here, Captain. I am listening — take all the time you need." }
  };
  function placeholderLine(n) {
    return "Seat " + n + " is open, Captain. This chair is waiting for the character you name.";
  }
  function say(card, name, text) {
    var out = card.querySelector(".crew-said");
    if (out) { out.textContent = name + ": \u201C" + text + "\u201D"; }
    card.classList.add("speaking");
    if (!("speechSynthesis" in window)) {
      setTimeout(function () { card.classList.remove("speaking"); }, 1600);
      return;
    }
    try {
      var c = CREW[card.getAttribute("data-crew")] || { pitch: 1, rate: 0.95 };
      var done = function () { card.classList.remove("speaking"); };
      /* Eve voice only, single call; each seat keeps her own pace/pitch. */
      if (window.EveVoice && window.EveVoice.speak) window.EveVoice.speak(text, { pitch: c.pitch, rate: c.rate, onend: done, onerror: done });
      else if (window.ShipMedia) window.ShipMedia.speak(text, { pitch: c.pitch, rate: c.rate, onend: done, onerror: done });
      else done();
    } catch (e) { card.classList.remove("speaking"); }
  }
  function listen(card, name) {
    var out = card.querySelector(".crew-said");
    if (!window.ShipMedia || !ShipMedia.listen) {
      if (out) { out.textContent = name + ": Listening needs the ship driver — tap Talk, or use Talk to Eve to type."; }
      return;
    }
    card.classList.add("listening");
    if (out) { out.textContent = name + " is listening\u2026 speak now."; }
    var ok = ShipMedia.listen(function (heard) {
      card.classList.remove("listening");
      say(card, name, "I heard you, Captain: " + heard + ". Eve carries the full ship's knowledge in Talk to Eve — I will keep your place here on the Bridge.");
    }, function () { card.classList.remove("listening"); },
    { onEnd: function () { card.classList.remove("listening"); } });
    if (!ok) { card.classList.remove("listening"); if (out) out.textContent = name + ": Listening by voice is not offered in this browser — tap Talk, or use Talk to Eve to type."; }
  }
  function enhance() {
    document.querySelectorAll("#seatGrid .seat").forEach(function (card, i) {
      var nameEl = card.querySelector(".seat-name");
      var name = nameEl ? nameEl.textContent : "Seat " + (i + 1);
      var ids = ["eve","mira","jordana","sera","talla","willa","deanna","beverly","aurelia","kaia","noor","celeste"];
      card.setAttribute("data-crew", ids[i] || "seat-" + (i + 1));
      var pic = card.querySelector(".seat-pic");
      if (pic) {
        pic.classList.add("presence");
        var orb = document.createElement("span");
        orb.className = "presence-orb"; orb.setAttribute("aria-hidden", "true");
        pic.appendChild(orb);
      }
      var status = document.createElement("span");
      status.className = "crew-status";
      status.innerHTML = "<span class='dot' aria-hidden='true'></span>" +
        "AI character — present";
      card.appendChild(status);
      var c0 = CREW[card.getAttribute("data-crew")];
      if (c0 && c0.station) { var st=document.createElement("span"); st.className="crew-status crew-station"; st.textContent="Station: "+c0.station; card.appendChild(st); }
      var said = document.createElement("p");
      said.className = "crew-said"; said.setAttribute("aria-live", "polite");
      card.appendChild(said);
      var row = document.createElement("div");
      row.className = "btn-row crew-actions";
      var talk = document.createElement("button");
      talk.type = "button"; talk.textContent = "Talk";
      talk.setAttribute("aria-label", "Talk to " + name);
      talk.addEventListener("click", function () {
        var c = CREW[card.getAttribute("data-crew")];
        say(card, name, c ? c.line : placeholderLine(i + 1));
      });
      var hear = document.createElement("button");
      hear.type = "button"; hear.className = "ghost"; hear.textContent = "Listen";
      hear.setAttribute("aria-label", name + " listens to you");
      hear.addEventListener("click", function () { listen(card, name); });
      var stationBtn=document.createElement("button"); stationBtn.type="button"; stationBtn.className="ghost"; stationBtn.textContent="Station";
      stationBtn.setAttribute("aria-label", name + " reports her connector station");
      stationBtn.addEventListener("click", function(){ var c=CREW[card.getAttribute("data-crew")]; say(card,name,c?("My station is "+c.station+". Connected and crewed, Captain."):"Station reporting, Captain."); });
      row.appendChild(talk); row.appendChild(hear); row.appendChild(stationBtn);
      if (c0 && c0.projectUrl) { var pl=document.createElement("a"); pl.className="ghost crew-project"; pl.href=c0.projectUrl; pl.textContent="Project: "+c0.project; pl.setAttribute("aria-label", name + " project " + c0.project); row.appendChild(pl); }
      card.appendChild(row);
    });
  }

  /* Starfield: slow drift, gold-white stars, reduced-motion respected. */
  function starfield() {
    var cv = document.getElementById("starfield");
    if (!cv || !cv.getContext) { return; }
    var ctx = cv.getContext("2d"), stars = [], W, H;
    function size() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
    size(); addEventListener("resize", size);
    for (var i = 0; i < 220; i++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .3, s: Math.random() * .02 + .004, tw: Math.random() * 6.28 });
    var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    (function frame(t) {
      ctx.clearRect(0, 0, W, H);
      stars.forEach(function (st) {
        if (!still) { st.y += st.s / 100; if (st.y > 1) st.y = 0; }
        var a = .45 + .55 * Math.abs(Math.sin(t / 900 + st.tw));
        ctx.globalAlpha = a; ctx.fillStyle = st.r > 1.3 ? "#f2d67e" : "#fff6dd";
        ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, 6.29); ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (!still) requestAnimationFrame(frame);
    })(0);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(enhance, 0); starfield(); });
  } else { setTimeout(enhance, 0); starfield(); }
  if (typeof window !== "undefined") { window.ShipCrew = { CREW: CREW, enhance: enhance }; }
})();
