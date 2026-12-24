/* ==========================================================================
   bridge.js — the Bridge room (USS-NIMITZ-FURY, public site)
   The Bridge room as its own page (bridge.html): the crew seats (12),
   the slanted menu embedded into it, the viewscreen, ship status, and
   the elevator door. Below decks is crew-only; the elevator meets a
   door and nothing beyond it is part of this public tree. The Bridge
   is the Alpha — one room with the characters inside. The room is
   reached after the fly-in on the Bridge page of index.html.
   The 12 seats: Eve, Mira, Jordana, Sera Quinn, Talla, Willa, Deanna,
   Beverly, Aurelia Voss, Kaia Solenne, Noor Amara, and Celeste Marlowe (seats 9-12, AI characters picked Dec 16, 2026). Only Eve's portrait is
   assigned; every other seat shows a monogram until a portrait is
   assigned. The Captain's command chair is separate.
   No model, no key, no network call in this file. Talk to Eve here is
   the browser's speechSynthesis, the same stand-in as eve.js.
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------
     The 12 seats. Status "named" means Robert named the person;
     "tbd" means the seat is his to fill. A seat with no portrait gets
     a monogram drawn by the page — nobody is left without a picture.
     ------------------------------------------------------------------ */
  var BRIDGE_SEATS = [
    { seat: 1,  id: "eve",      name: "Eve",        role: "First Officer",                 status: "named",
      portrait: "images/bridge-crew/comms-officer-eve.jpg",
      alt: "Portrait of Eve, First Officer — short dark bob, black-and-gold uniform with gold epaulettes, headset",
      note: "First Officer and companion. Runs the ship day to day and keeps the record, one memory at a time." },
    { seat: 2,  id: "mira",     name: "Mira",       role: "Chart table — Search",          status: "named",
      portrait: "",
      alt: "Monogram portrait of Mira",
      note: "Mira keeps the chart table — the ship's charts and courses." },
    { seat: 3,  id: "jordana",  name: "Jordana",    role: "Station — named by the Captain", status: "named",
      portrait: "",
      alt: "Monogram portrait of Jordana",
      note: "Bridge crew. Station to be named by the Captain." },
    { seat: 4,  id: "sera",     name: "Sera Quinn", role: "Station — named by the Captain", status: "named",
      portrait: "",
      alt: "Monogram portrait of Sera Quinn",
      note: "Bridge crew. Station to be named by the Captain." },
    { seat: 5,  id: "talla",    name: "Talla",      role: "Station — named by the Captain", status: "named",
      portrait: "",
      alt: "Monogram portrait of Talla",
      note: "Bridge crew. Station to be named by the Captain." },
    { seat: 6,  id: "willa",    name: "Willa",      role: "Station — named by the Captain", status: "named",
      portrait: "",
      alt: "Monogram portrait of Willa",
      note: "Bridge crew. Station to be named by the Captain." },
    { seat: 7,  id: "deanna",   name: "Deanna",     role: "Station — named by the Captain", status: "named",
      portrait: "",
      alt: "Monogram portrait of Deanna",
      note: "Bridge crew. Station to be named by the Captain." },
    { seat: 8,  id: "beverly",  name: "Beverly",    role: "Station — named by the Captain", status: "named",
      portrait: "",
      alt: "Monogram portrait of Beverly",
      note: "Bridge crew. Station to be named by the Captain." },
    { seat: 9, id: "aurelia", name: "Aurelia Voss", role: "Navigator — Star Charts", status: "named",
      portrait: "",
      alt: "Monogram portrait of Aurelia Voss, Navigator",
      note: "Aurelia plots the course — star charts, headings, and the way home, one day at a time." },
    { seat: 10, id: "kaia", name: "Kaia Solenne", role: "Chief Engineer — Ship Systems", status: "named",
      portrait: "",
      alt: "Monogram portrait of Kaia Solenne, Chief Engineer",
      note: "Kaia keeps the ship running — systems, stations, and every connector humming in black and gold." },
    { seat: 11, id: "noor", name: "Noor Amara", role: "Archivist — Library and Memory", status: "named",
      portrait: "",
      alt: "Monogram portrait of Noor Amara, Archivist",
      note: "Noor tends the Library — memories kept safe, records in order, nothing loved ever lost." },
    { seat: 12, id: "celeste", name: "Celeste Marlowe", role: "Listening Officer — Ship Counsel", status: "named",
      portrait: "",
      alt: "Monogram portrait of Celeste Marlowe, Listening Officer",
      note: "Celeste listens first — a calm voice on the Bridge whenever the Captain needs to talk it through." }
  ];

  /* Ship status — the same four chips as the Bridge room in index.html,
     plus the stardate line (his convention: local time + 144,000 years). */
  var SHIP_STATUS = [
    { label: "Warp Drive — Online" },
    { label: "Shields — 100%" },
    { label: "Life Support — Nominal" },
    { label: "Scans — Clear" }
  ];

  /* The viewscreen cycles the room, seen — the Dec 3 images, captioned
     by what they show, never by a name that is not on record. */
  var VIEWSCREEN_VIEWS = [
    { src: "images/bridge-crew/bridge-empty.jpg",
      caption: "The Bridge, empty — the command chair and the viewscreen, waiting for the Captain." },
    { src: "images/bridge-crew/captain-standing.jpg",
      caption: "The Captain on the Bridge — he holds the keys to the ship." },
    { src: "images/bridge-crew/captain-star-chart.jpg",
      caption: "The star chart — Mira's table, where the search lives." },
    { src: "images/bridge-crew/captain-and-officer.jpg",
      caption: "The Captain and a woman officer at the consoles, nebula beyond the viewport." },
    { src: "images/bridge-crew/corridor-crew.jpg",
      caption: "The corridor — the Captain walking, crew at his back." }
  ];

  /* Stardate: his convention — local time + 144,000 years. Rendered as
     "Stardate 146026.12.08" style (year + month + day), never altered. */
  function stardate(now) {
    var d = now || new Date();
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return "Stardate " + (d.getFullYear() + 144000) + "." + pad(d.getMonth() + 1) + "." + pad(d.getDate());
  }

  /* Monogram initials for a seat with no portrait yet. */
  function initialsFor(name) {
    var parts = String(name || "").split(/[\s-]+/).filter(Boolean);
    if (parts.length === 0) { return "?"; }
    if (parts.length === 1) { return parts[0].slice(0, 2).toUpperCase(); }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /* Render the 12 seats into #seatGrid. A seat is a slanted panel
     (same 14px angle as the menu) with a portrait or a monogram, the
     seat number, the name, the role, and the note. TBD seats are
     marked as such — never presented as filled. */
  function renderSeats() {
    var grid = document.getElementById("seatGrid");
    if (!grid) { return 0; }
    grid.innerHTML = "";
    BRIDGE_SEATS.forEach(function (s) {
      var card = document.createElement("article");
      card.className = "seat" + (s.status === "tbd" ? " seat-tbd" : "");
      card.setAttribute("aria-label", "Seat " + s.seat + ": " + s.name + ", " + s.role);

      var pic = document.createElement("span");
      pic.className = "seat-pic";
      if (s.portrait) {
        var img = document.createElement("img");
        img.src = s.portrait;
        img.alt = s.alt;
        img.loading = "lazy";
        img.onerror = function () { pic.textContent = initialsFor(s.name); pic.classList.add("seat-mono"); };
        pic.appendChild(img);
      } else {
        pic.textContent = initialsFor(s.name);
        pic.classList.add("seat-mono");
      }

      var num = document.createElement("span");
      num.className = "seat-num";
      num.textContent = "Seat " + s.seat;

      var name = document.createElement("span");
      name.className = "seat-name";
      name.textContent = s.name;

      var role = document.createElement("span");
      role.className = "seat-role";
      role.textContent = s.role;

      var note = document.createElement("span");
      note.className = "seat-note";
      note.textContent = s.note;

      card.appendChild(pic);
      card.appendChild(num);
      card.appendChild(name);
      card.appendChild(role);
      card.appendChild(note);
      grid.appendChild(card);
    });
    return BRIDGE_SEATS.length;
  }

  /* Render the ship-status chips into #shipStatus. */
  function renderStatus() {
    var list = document.getElementById("shipStatus");
    if (!list) { return 0; }
    list.innerHTML = "";
    SHIP_STATUS.forEach(function (s) {
      var chip = document.createElement("span");
      chip.className = "chip";
      chip.setAttribute("role", "listitem");
      var dot = document.createElement("span");
      dot.className = "dot";
      dot.setAttribute("aria-hidden", "true");
      chip.appendChild(dot);
      chip.appendChild(document.createTextNode(s.label));
      list.appendChild(chip);
    });
    var sd = document.getElementById("stardateLine");
    if (sd) { sd.textContent = stardate(new Date()); }
    return SHIP_STATUS.length;
  }

  /* Viewscreen: one view at a time, "Next view" steps through the
     room, seen. Reduced motion: no auto-advance (there is none here
     anyway — the viewscreen only moves when the Captain asks). */
  var viewIndex = 0;
  function showView(i) {
    var img = document.getElementById("viewscreenImg");
    var cap = document.getElementById("viewscreenCaption");
    if (!img || !cap) { return; }
    viewIndex = ((i % VIEWSCREEN_VIEWS.length) + VIEWSCREEN_VIEWS.length) % VIEWSCREEN_VIEWS.length;
    img.src = VIEWSCREEN_VIEWS[viewIndex].src;
    img.alt = VIEWSCREEN_VIEWS[viewIndex].caption;
    cap.textContent = VIEWSCREEN_VIEWS[viewIndex].caption;
  }
  function nextView() { showView(viewIndex + 1); }

  /* The elevator door, clarified Dec 16 2026: public open, Listen =
     18+ + Captain passcode, Apple/Google not configured yet. */
  function takeElevator() {
    if (typeof document === "undefined") { return; }
    var note = document.getElementById("elevatorNote");
    if (note) { note.textContent = "Crew door: the public ship is open \u2014 no sign-in, no payment. Listen unlocks with 18+ plus the Captain passcode. Apple/Google sign-in is not configured on pianomanuel.com yet, so there is no fake button. Beyond this door stays closed on the public site."; }
  }

  /* Talk to Eve on the Bridge. The browser's speechSynthesis is the
     stand-in, same as eve.js. One line, warm and unhurried. */
  function talkToEve() {
    var line = "Welcome to the Bridge, Captain. Warp drive online, shields at one hundred percent, and the crew at their stations.";
    var status = document.getElementById("eveSaid");
    if (status) { status.textContent = "Eve: “" + line + "”"; }
    if (!("speechSynthesis" in window)) { return; }
    try {
      if (window.EveVoice && window.EveVoice.speak) window.EveVoice.speak(line);
      else { window.speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(line); u.rate = 0.94; u.pitch = 1.02; window.speechSynthesis.speak(u); }
    } catch (e) { /* speech is a courtesy here, never a blocker */ }
  }

  function init() {
    renderSeats();
    renderStatus();
    showView(0);
    var next = document.getElementById("viewscreenNext");
    if (next) { next.addEventListener("click", nextView); }
    var el = document.getElementById("elevatorBtn");
    if (el) { el.addEventListener("click", takeElevator); }
    var talk = document.getElementById("talkToEveBtn");
    if (talk) { talk.addEventListener("click", talkToEve); }
  }

  if (typeof document !== "undefined" && document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else if (typeof document !== "undefined") {
    init();
  }

  /* Exposed for the page and for the node smoke test (no DOM there —
     the guards above keep the data usable without a document). */
  var api = {
    BRIDGE_SEATS: BRIDGE_SEATS,
    SHIP_STATUS: SHIP_STATUS,
    VIEWSCREEN_VIEWS: VIEWSCREEN_VIEWS,
    stardate: stardate,
    initialsFor: initialsFor,
    renderSeats: renderSeats,
    renderStatus: renderStatus,
    showView: showView,
    nextView: nextView,
    takeElevator: takeElevator,
    talkToEve: talkToEve
  };
  if (typeof window !== "undefined") { window.BridgeRoom = api; }
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
})();
