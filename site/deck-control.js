/* deck-control.js — Public Deck Control Panel (v16.17.0)
   Everything on the deck: stations, rooms, status, and navigation.
   Mounts on the Bridge. Public-clean. No gate required.
   Fixes prior control-panel logic that only appeared inside gated Listen. */
(function () {
  "use strict";
  var STATIONS = [
    { label: "Bridge", href: "bridge.html", note: "Command and crew seats" },
    { label: "Talk to Eve / Talk to Eve", href: "chat.html", note: "Knowledge + voice" },
    { label: "Journey Deck", href: "journey.html", note: "One memory at a time" },
    { label: "Mission", href: "mission.html", note: "Why the ship exists" },
    { label: "Lookback", href: "lookback.html", note: "Public timeline" },
    { label: "Listen", href: "index.html#listen", note: "Audiobooks (gate on private)" },
    { label: "Gallery", href: "gallery.html", note: "Images" },
    { label: "Projects", href: "projects.html", note: "Work list" },
    { label: "Make a Website", href: "sites.html", note: "Site builder" },
    { label: "VIP tour", href: "vip-tour.html", note: "Guided walk" },
    { label: "Languages Floor", href: "learn.html", note: "Practice" },
    { label: "3-D ship", href: "ship3d.html", note: "Model view" }
  ];
  var SYSTEMS = [
    "GitHub — shipyard", "Jira — orders", "Confluence — record",
    "Cloudflare — DNS & audio", "Gmail & Calendar — comms",
    "Voice — Eve speaks", "MemoryBox — pocket ship"
  ];

  function mount() {
    if (document.getElementById("deckControl")) return;
    var anchor = document.querySelector("#decks-title") || document.querySelector("h2");
    if (!anchor) return;
    var sec = document.createElement("section");
    sec.id = "deckControl";
    sec.className = "card";
    sec.setAttribute("aria-labelledby", "deckControlTitle");
    sec.style.cssText = "margin:1.4rem 0;padding:1rem;border:1px solid #8a6d1f;border-radius:14px;background:#111;";
    anchor.parentNode.insertBefore(sec, anchor.nextSibling);
    render(sec);
  }

  function btn(label, href) {
    var a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    a.className = "btn";
    a.style.cssText = "margin:4px;display:inline-block;min-height:48px;padding:10px 16px;text-decoration:none;";
    return a;
  }

  function render(sec) {
    sec.innerHTML = "";
    var h = document.createElement("h3");
    h.id = "deckControlTitle";
    h.textContent = "Deck Control Panel";
    h.style.color = "#d4af37";
    h.style.marginTop = "0";
    sec.appendChild(h);

    var p = document.createElement("p");
    p.className = "muted";
    p.textContent = "All public stations from the Bridge. One tap moves the ship.";
    sec.appendChild(p);

    var row = document.createElement("div");
    row.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin:0.6rem 0;";
    STATIONS.forEach(function (s) {
      row.appendChild(btn(s.label, s.href));
    });
    sec.appendChild(row);

    var sh = document.createElement("p");
    sh.textContent = "Ship systems";
    sh.style.color = "#d4af37";
    sec.appendChild(sh);
    var chips = document.createElement("div");
    chips.className = "chips";
    SYSTEMS.forEach(function (sys) {
      var li = document.createElement("span");
      li.className = "chip";
      li.textContent = sys;
      chips.appendChild(li);
    });
    sec.appendChild(chips);

    var status = document.createElement("p");
    status.id = "deckStatus";
    status.setAttribute("role", "status");
    status.className = "muted";
    status.textContent = "Status: all public decks nominal. Private content remains gated.";
    sec.appendChild(status);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
