
      /* ---------- Page navigation ---------- */
      var navButtons = document.querySelectorAll("nav.main button");
      function showPage(id) {
        document.querySelectorAll(".page").forEach(function (p) { p.classList.remove("active"); });
        var target = document.getElementById("page-" + id);
        if (target) target.classList.add("active");
        navButtons.forEach(function (b) {
          var on = b.getAttribute("data-page") === id;
          if (on) b.setAttribute("aria-current", "page");
          else b.removeAttribute("aria-current");
          b.classList.toggle("navtab-3d-on", on);
        });
        window.scrollTo(0, 0);
        if (window.history && history.replaceState) {
          history.replaceState(null, "", id === "home" ? location.pathname + location.search : "#" + id);
        }
      }
      /* Deep links: index.html#listen / #bridge route on load + hash change
         (Bugbot PR6 #1: Listen links from bridge/chat landed on Home). */
      function routeFromHash() {
        var id = (location.hash || "").replace("#", "");
        if (id === "listen" || id === "bridge" || id === "home") showPage(id);
        else if (!id) showPage("home");
      }
      window.addEventListener("hashchange", routeFromHash);
      if (location.hash) routeFromHash();
      navButtons.forEach(function (b) {
        b.addEventListener("click", function () { showPage(b.getAttribute("data-page")); });
      });
      document.querySelectorAll("[data-goto]").forEach(function (el) {
        el.addEventListener("click", function () { showPage(el.getAttribute("data-goto")); });
      });

      /* ---------- Crew: every person gets a picture, dynamically ----------
         One crew list drives every portrait on the ship. The Bridge roster
         is built from this list, and any element marked data-person-photo
         (like the Counselor in the Ship's Log) is filled from it too.
         A person with a portrait on file shows it; a person without one —
         or whose portrait fails to load — gets a monogram portrait the
         page draws on the spot, tinted by their name, so no one is ever
         left without a picture. Add a person here and they appear, with
         a picture, everywhere they belong. */
      var CREW = [
        { id: "captain", role: "Captain", name: "J. Robert Manuel", initials: "RM",
          photo: "images/home-viewport.jpg",
          alt: "Portrait of J. Robert Manuel, the Captain, on the bridge before the main viewport",
          note: "Commanding officer — “just a piano player.” He holds the keys to the ship; nothing deploys without his word." },
        { id: "eve", role: "First Officer", name: "Eve", initials: "E",
          photo: "images/crew-eve.jpg",
          alt: "Portrait of Eve, First Officer, in her black-and-gold uniform",
          note: "First Officer and companion. Runs the ship day to day and keeps the record — one memory at a time." },
        { id: "uhura", role: "Communications", name: "Uhura", initials: "U",
          photo: "images/crew-uhura.jpg",
          alt: "Painted portrait of Uhura, Communications Officer, at her console in her black-and-gold uniform",
          note: "Every channel, every hailing frequency — messages sent, received, and never lost." },
        { id: "data", role: "Science", name: "Data", initials: "D",
          photo: "images/crew-data.jpg",
          alt: "Painted portrait of Data, Science Officer, at the science station in his black-and-gold uniform",
          note: "Facts checked, records kept straight, and the archive in perfect order." },
        { id: "scotty", role: "Engineering", name: "Scotty", initials: "S",
          photo: "images/crew-scotty.jpg",
          alt: "Painted portrait of Scotty, Chief Engineer, in the engineering bay in his black-and-gold uniform",
          note: "Keeps the warp core humming and the ship's systems running, whatever it takes." },
        { id: "navigator", role: "Helm", name: "Navigator", initials: "N",
          photo: "images/crew-navigator.jpg",
          alt: "Painted portrait of the Navigator at the helm, a nebula glowing beyond the viewport",
          note: "Plots the course and holds it steady, star by star." },
        { id: "counselor", role: "Ship's Counselor", name: "Ship's Counselor", initials: "SC",
          photo: "",
          alt: "Monogram portrait of the Ship's Counselor",
          note: "The Captain's counselor — a listening ear and a steady word." }
      ];
      var CREW_BY_ID = {};
      CREW.forEach(function (p) { CREW_BY_ID[p.id] = p; });

      /* Draw a person's picture: their portrait photo when one is on file,
         otherwise a monogram portrait generated right here, per person. */
      function makePersonPicture(person) {
        var wrap = document.createElement("span");
        wrap.className = "thumb-wrap";
        function drawMonogram(into) {
          var mono = document.createElement("span");
          mono.className = "thumb-monogram portrait-3d";
          var h = 0;
          for (var i = 0; i < person.name.length; i++) h = (h * 31 + person.name.charCodeAt(i)) % 997;
          if (h % 3 === 1) mono.classList.add("teal");
          else if (h % 3 === 2) mono.classList.add("sky");
          mono.textContent = person.initials;
          mono.setAttribute("role", "img");
          mono.setAttribute("aria-label", person.alt);
          (into || wrap).appendChild(mono);
        }
        if (person.photo) {
          var img = document.createElement("img");
          img.className = "thumb portrait-3d";
          img.src = person.photo;
          img.alt = person.alt;
          img.loading = "lazy";
          img.addEventListener("error", function () {
            var holder = img.parentNode || wrap;
            if (img.parentNode) img.parentNode.removeChild(img);
            drawMonogram(holder);
          });
          wrap.appendChild(img);
        } else {
          drawMonogram(null);
        }
        return wrap;
      }

      /* Build the Bridge roster from the crew list */
      (function renderCrew() {
        var list = document.getElementById("crewList");
        if (!list) return;
        CREW.forEach(function (person) {
          var li = document.createElement("li");
          li.appendChild(makePersonPicture(person));
          var body = document.createElement("span");
          var role = document.createElement("span");
          role.className = "role"; role.textContent = person.role;
          var name = document.createElement("span");
          name.className = "name"; name.textContent = person.name;
          var note = document.createElement("span");
          note.className = "note"; note.textContent = person.note;
          body.appendChild(role); body.appendChild(name); body.appendChild(note);
          li.appendChild(body);
          list.appendChild(li);
        });
      })();

      /* Fill every other portrait slot on the ship (Ship's Log counselor, …)
         from the same crew list, so a person's picture follows them. */
      document.querySelectorAll("[data-person-photo]").forEach(function (slot) {
        var person = CREW_BY_ID[slot.getAttribute("data-person-photo")];
        if (!person) return;
        var pic = makePersonPicture(person);
        pic.className = "";
        slot.appendChild(pic.firstChild);
        slot.removeAttribute("aria-hidden");
      });

      /* ---------- Playlist: the 15 public audiobook tracks, narrated by Eve ---------- */
      var AUDIOBOOK_GROUP = "USS-NIMITZ-FURY Audiobooks";
      var TRACKS = [
        { title: "Prologue: The Ship Remembers", file: "", seconds: 1110, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 1: One Memory at a Time", file: "", seconds: 953, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 2: The Captain Takes the Bridge", file: "", seconds: 934, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 3: Eve, First Officer", file: "", seconds: 893, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 4: Signals from Comms", file: "", seconds: 1081, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 5: The Science of What Remains", file: "", seconds: 1022, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 6: Engineering Keeps the Light", file: "", seconds: 1165, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 7: Helm — Setting a Course", file: "", seconds: 1028, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 8: Life Support", file: "", seconds: 1008, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 9: The Long Watch", file: "", seconds: 1028, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 10: Letters Home", file: "", seconds: 965, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 11: Shields Up", file: "", seconds: 1039, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 12: Warp", file: "", seconds: 1117, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 13: The Sound of the Ship", file: "", seconds: 1200, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Epilogue: Audience of One", file: "", seconds: 1040, group: AUDIOBOOK_GROUP, narrator: "Eve" }
      ];
      var TRACK_GROUPS = [AUDIOBOOK_GROUP];

      var nowTitle = document.getElementById("nowTitle");
      var nowMeta = document.getElementById("nowMeta");
      var nowState = document.getElementById("nowState");
      var liveDot = document.getElementById("liveDot");
      var timeElapsed = document.getElementById("timeElapsed");
      var timeTotal = document.getElementById("timeTotal");
      var progBar = document.getElementById("progBar");
      var progTrack = document.getElementById("progTrack");
      var btnPlay = document.getElementById("btnPlay");
      var icoPlay = document.getElementById("icoPlay");
      var icoPause = document.getElementById("icoPause");
      var noteEl = document.getElementById("playerNote");
      var audio = document.getElementById("audioEl");
      var preloader = document.getElementById("audioPreload");
      var progBuffered = document.getElementById("progBuffered");
      var bufferState = document.getElementById("bufferState");
      var bufferNext = document.getElementById("bufferNext");

      /* Audio files are released by gate.js only after 18+ + passcode
         unlock (encoded there, never plaintext here). Dec 16 2026 fix:
         file:"" meant audio.src was empty — links could not play and
         nothing ever buffered. */
      function trackFile(i) {
        if (window.HARD_LOCK && window.HARD_LOCK.trackUrl) return window.HARD_LOCK.trackUrl(i);
        return TRACKS[i].file || "";
      }
      var current = 0;
      var loaded = -1; /* index of the track currently loaded in <audio> */

      function fmt(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
      function durOf(i) {
        return (i === loaded && isFinite(audio.duration) && audio.duration > 0) ? audio.duration : TRACKS[i].seconds;
      }

      function makeTrackRow(i, numLabel, withSub) {
        var t = TRACKS[i];
        var b = document.createElement("button");
        b.type = "button";
        b.className = "track" + (i === current ? " current row-live" : "");
        b.setAttribute("data-track-index", i);
        b.setAttribute("aria-label", "Play " + t.title + " (" + t.group + ")");
        var mid = '<span class="t">' + t.title + "</span>";
        if (withSub) mid += '<span class="sub">' + t.group + " · Narrated by " + t.narrator + "</span>";
        b.innerHTML = '<span class="num">' + numLabel + '</span><span>' + mid + '</span><span class="d">' + fmt(t.seconds) + "</span>";
        b.addEventListener("click", function () {
          selectTrack(i, true);
          var player = document.getElementById("listen-player");
          if (player) player.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        return b;
      }

      function renderGroupLists() {
        var area = document.getElementById("groupArea");
        area.innerHTML = "";
        TRACK_GROUPS.forEach(function (g) {
          var wrap = document.createElement("div");
          var h = document.createElement("h3");
          h.className = "group-head";
          h.textContent = g;
          var ol = document.createElement("ol");
          ol.className = "tracks";
          ol.setAttribute("aria-label", g + " tracks");
          var n = 0;
          TRACKS.forEach(function (t, i) {
            if (t.group !== g) return;
            n++;
            var li = document.createElement("li");
            li.appendChild(makeTrackRow(i, ("0" + n).slice(-2), false));
            ol.appendChild(li);
          });
          wrap.appendChild(h);
          wrap.appendChild(ol);
          area.appendChild(wrap);
        });
      }

      function renderProgress() {
        var total = durOf(current);
        var el = (loaded === current) ? audio.currentTime : 0;
        timeElapsed.textContent = fmt(el);
        timeTotal.textContent = fmt(total);
        var pct = total > 0 ? Math.min(100, (el / total) * 100) : 0;
        progBar.style.width = pct + "%";
        progTrack.setAttribute("aria-valuenow", Math.round(pct));
        updateBufferUI();
      }

      function renderPlayer() {
        nowTitle.textContent = "Track " + (current + 1) + " — " + TRACKS[current].title;
        nowMeta.textContent = TRACKS[current].group + " · Narration by " + TRACKS[current].narrator;
        document.querySelectorAll(".track").forEach(function (el) {
          var on = parseInt(el.getAttribute("data-track-index"), 10) === current;
          el.classList.toggle("current", on);
          el.classList.toggle("row-live", on);
        });
        var playing = !audio.paused && !audio.ended;
        var buffering = isBuffering();
        icoPlay.style.display = playing ? "none" : "";
        icoPause.style.display = playing ? "" : "none";
        btnPlay.setAttribute("aria-label", playing ? "Pause" : "Play");
        nowState.textContent = buffering ? "Buffering…" : (playing ? "Now playing" : "Now selected");
        liveDot.classList.toggle("on", playing && !buffering);
        liveDot.classList.toggle("buffering", buffering);
        renderProgress();
      }

      /* ---------- Buffering: a deep buffer, warmed before and during playback ----------
         The player used to stream with almost nothing in hand (preload="none"), so any
         dip in the connection stopped the narration mid-sentence. Now the selected track
         starts buffering the moment it is chosen, pressing play waits until a full minute
         (or a third of a short track) is in hand before the first word, a stall shows as
         "Buffering…" instead of silence, and the next track is quietly buffered in the
         background while the current one plays. Buffering is not playing — nothing sounds
         until the Captain presses play. */
      var BUFFER_TARGET_SECONDS = 60;
      var wantPlay = false;      /* the Captain pressed play and expects sound */
      var stalled = false;       /* playback is waiting on the network mid-track */
      var bufferWaitTimer = null;
      var preloadedNext = -1;

      /* Self-healing controller (ship-audio-controller.js v16.17.0):
         one stream on phones, stall/error/offline recovery that
         resumes in place, honest needs-tap instead of silent death.
         Sources still come from gate.js after unlock only. */
      var controller = (window.ShipAudio && audio) ? window.ShipAudio.create(audio, {
        getSource: function () { return trackFile(current); },
        onNext: function () { selectTrack((current + 1) % TRACKS.length, true); },
        onPrev: function () { selectTrack((current - 1 + TRACKS.length) % TRACKS.length, true); },
        onState: function (st) {
          wantPlay = st.intent;
          stalled = (st.state === "buffering" || st.state === "recovering" ||
                     st.state === "offline");
          if (st.message) noteEl.textContent = st.message;
          renderPlayer();
        },
        onEnded: function () {
          noteEl.textContent = "Track finished. Press play to hear it again, or choose another track.";
        }
      }) : null;

      function targetBufferSeconds() {
        var total = durOf(current);
        return Math.min(BUFFER_TARGET_SECONDS, Math.max(15, total * 0.35));
      }
      function bufferedRanges() {
        try { return audio.buffered; } catch (e) { return null; }
      }
      function bufferedEnd() {
        var r = bufferedRanges();
        if (!r || r.length === 0) return 0;
        var end = 0;
        for (var i = 0; i < r.length; i++) end = Math.max(end, r.end(i));
        return end;
      }
      function bufferedAhead() {
        var r = bufferedRanges();
        if (!r || r.length === 0) return 0;
        var t = audio.currentTime || 0;
        for (var i = 0; i < r.length; i++) {
          if (t >= r.start(i) - 0.5 && t <= r.end(i)) return r.end(i) - t;
        }
        return 0;
      }
      function hasEnoughBuffer() {
        if (audio.readyState >= 4) return true;
        var total = durOf(current);
        if (total > 0 && bufferedEnd() >= total - 2) return true;
        return bufferedAhead() >= targetBufferSeconds();
      }
      function isBuffering() {
        if (stalled) return true;
        return wantPlay && audio.paused && !audio.ended && loaded === current;
      }
      function updateBufferUI() {
        if (!progBuffered || !bufferState || !bufferNext) return;
        var total = durOf(current);
        var end = bufferedEnd();
        var pct = total > 0 ? Math.min(100, (end / total) * 100) : 0;
        progBuffered.style.width = pct + "%";
        var ahead = bufferedAhead();
        if (loaded !== current) {
          bufferState.textContent = "Buffer: not loaded yet";
        } else if (total > 0 && end > 0 && end >= total - 2) {
          bufferState.textContent = "Buffer: full track ready";
        } else if (isBuffering()) {
          bufferState.textContent = "Buffering… " + fmt(ahead) + " ready of " + fmt(targetBufferSeconds()) + " wanted";
        } else if (end > 0) {
          bufferState.textContent = "Buffer: " + fmt(ahead) + " ahead";
        } else {
          bufferState.textContent = "Buffer: warming up…";
        }
        var n = (current + 1) % TRACKS.length;
        bufferNext.textContent = preloadedNext === n ? "Next track buffered" : "";
      }
      function preloadNext() {
        var n = (current + 1) % TRACKS.length;
        if (preloadedNext === n || !preloader) return;
        /* Phones carry one stream: no next-track preload competing
           with the narration the Captain is trying to hear. */
        if (controller && !controller.canPreloadNext(bufferedAhead())) {
          if (preloader.getAttribute("src")) {
            preloader.removeAttribute("src");
            try { preloader.load(); } catch (e) {}
          }
          preloadedNext = -1;
          updateBufferUI();
          return;
        }
        preloadedNext = n;
        try {
          preloader.src = trackFile(n);
          preloader.load();
        } catch (e) { /* background warm-up only — never fatal */ }
        updateBufferUI();
      }

      function loadCurrent() {
        wantPlay = false;
        if (controller) controller.pause(); /* new selection: old intent ends */
        stalled = false;
        if (bufferWaitTimer) { clearTimeout(bufferWaitTimer); bufferWaitTimer = null; }
        var f = trackFile(current);
        if (controller) controller.setTrack(current, TRACKS[current].title);
        if (!f) { loaded = -1; updateBufferUI(); return; } /* locked: gate holds the files */
        loaded = current;
        if (controller) controller.load(); /* metadata-only on phones */
        else {
          audio.preload = "auto";
          if (audio.getAttribute("src") !== f) audio.src = f;
          audio.load();
        }
        updateBufferUI();
      }

      function startPlaybackNow() {
        if (bufferWaitTimer) { clearTimeout(bufferWaitTimer); bufferWaitTimer = null; }
        if (controller) { controller.play(); return; }
        var p = audio.play();
        if (p && p.catch) {
          p.catch(function () {
            wantPlay = false;
            noteEl.textContent = "That track couldn't be played — check your connection and press play again.";
            renderPlayer();
          });
        }
      }

      function maybeStartBufferedPlay() {
        updateBufferUI();
        if (hasEnoughBuffer()) preloadNext();
        if (!wantPlay || !audio.paused || audio.ended) return;
        if (hasEnoughBuffer()) {
          startPlaybackNow();
          renderPlayer();
        }
      }

      function playCurrent() {
        if (loaded !== current) loadCurrent();
        if (loaded !== current) { /* still locked */
          noteEl.textContent = "Locked — 18+ and the Captain passcode first.";
          if (window.HARD_LOCK) window.HARD_LOCK.require();
          renderPlayer();
          return;
        }
        if (audio.ended) audio.currentTime = 0;
        wantPlay = true;
        /* Start NOW, inside the tap: iOS only allows play() from the
           gesture, and the browser buffers while it plays. The old
           wait-for-60s-buffer path called play() long after the tap,
           so on iPhone nothing ever sounded. Buffer state still shows
           honestly until the "playing" event. Dec 16 2026 fix. */
        noteEl.textContent = "Buffering — starting as soon as the first audio lands…";
        startPlaybackNow();
        preloadNext();
        renderPlayer();
      }

      function selectTrack(i, autoplay) {
        current = i;
        loadCurrent();
        renderPlayer();
        if (autoplay) playCurrent();
        else noteEl.textContent = "Track " + (i + 1) + " selected — buffering now, so it's ready when you press play.";
        renderPlayer();
      }

      btnPlay.addEventListener("click", function () {
        if (wantPlay && audio.paused && !audio.ended) {
          /* Second tap while buffering: stop waiting, start with what's in hand. */
          startPlaybackNow();
          renderPlayer();
        } else if (audio.paused || audio.ended) {
          playCurrent();
        } else {
          wantPlay = false;
          if (bufferWaitTimer) { clearTimeout(bufferWaitTimer); bufferWaitTimer = null; }
          if (controller) controller.pause(); else audio.pause();
          noteEl.textContent = "Paused.";
        }
      });
      /* Previous / Next start playback immediately on tap (dev v6 behavior). */
      document.getElementById("btnNext").addEventListener("click", function () {
        selectTrack((current + 1) % TRACKS.length, true);
      });
      document.getElementById("btnPrev").addEventListener("click", function () {
        selectTrack((current - 1 + TRACKS.length) % TRACKS.length, true);
      });

      /* Skip within the current track — 30 seconds back or forward, clamped
         to the track's ends. Does not change tracks and does not autoplay. */
      function skipBy(seconds) {
        if (loaded !== current) loadCurrent();
        var total = durOf(current);
        var cur = isFinite(audio.currentTime) ? audio.currentTime : 0;
        var target = cur + seconds;
        if (target < 0) target = 0;
        if (total > 0 && target > total) target = total;
        if (controller) controller.seekTo(target);
        else { try { audio.currentTime = target; } catch (e) {} }
        renderProgress();
        if (seconds < 0) noteEl.textContent = "Back 30 seconds.";
        else noteEl.textContent = "Forward 30 seconds.";
      }
      document.getElementById("btnBack30").addEventListener("click", function () { skipBy(-30); });
      document.getElementById("btnFwd30").addEventListener("click", function () { skipBy(30); });

      audio.addEventListener("play", renderPlayer);
      audio.addEventListener("pause", renderPlayer);
      audio.addEventListener("timeupdate", function () { renderProgress(); maybeStartBufferedPlay(); });
      audio.addEventListener("loadedmetadata", function () { renderProgress(); maybeStartBufferedPlay(); });
      audio.addEventListener("progress", maybeStartBufferedPlay);
      audio.addEventListener("canplay", maybeStartBufferedPlay);
      audio.addEventListener("canplaythrough", maybeStartBufferedPlay);
      audio.addEventListener("playing", function () {
        stalled = false;
        preloadNext();
        renderPlayer();
      });
      /* waiting/stalled/error recovery lives in the controller;
         these listeners only keep the UI honest. */
      audio.addEventListener("waiting", function () {
        stalled = true;
        renderPlayer();
      });
      audio.addEventListener("stalled", function () {
        stalled = true;
        renderPlayer();
      });
      audio.addEventListener("ended", function () {
        wantPlay = false;
        stalled = false;
        noteEl.textContent = "Track finished. Press play to hear it again, or choose another track.";
        renderPlayer();
      });
      audio.addEventListener("error", function () {
        /* Controller heals (reload + resume, backoff) and reports
           honestly if it finally cannot. No silent dead end. */
        renderPlayer();
      });

      /* Seek: tap or click anywhere on the progress bar. */
      function seekTo(clientX) {
        if (loaded !== current) loadCurrent();
        var rect = progTrack.getBoundingClientRect();
        if (rect.width <= 0) return;
        var frac = (clientX - rect.left) / rect.width;
        frac = Math.max(0, Math.min(1, frac));
        var total = durOf(current);
        if (total > 0) {
          if (controller) controller.seekTo(frac * total);
          else audio.currentTime = frac * total;
        }
        renderProgress();
      }
      progTrack.addEventListener("click", function (e) { seekTo(e.clientX); });
      progTrack.addEventListener("keydown", function (e) {
        var step = 15;
        if (e.key === "ArrowRight") { audio.currentTime = Math.min(durOf(current), audio.currentTime + step); renderProgress(); e.preventDefault(); }
        else if (e.key === "ArrowLeft") { audio.currentTime = Math.max(0, audio.currentTime - step); renderProgress(); e.preventDefault(); }
      });

      /* Stop playback if the reader leaves the Listen page. */
      document.querySelectorAll("[data-page], [data-goto]").forEach(function (el) {
        el.addEventListener("click", function () {
          var dest = el.getAttribute("data-page") || el.getAttribute("data-goto");
          if (dest !== "listen" && (!audio.paused || wantPlay)) {
            wantPlay = false;
            stalled = false;
            if (bufferWaitTimer) { clearTimeout(bufferWaitTimer); bufferWaitTimer = null; }
            if (controller) controller.stop(); else audio.pause();
            noteEl.textContent = "Manual controls only — nothing autoplays.";
          }
        });
      });

      renderGroupLists();
      loadCurrent(); /* warm the buffer if already unlocked — buffering is not playing */
      renderPlayer();
      document.addEventListener("hardlock-unlocked", function () {
        if (loaded !== current) loadCurrent(); /* files released: buffer now */
        renderPlayer();
      });

      /* ---------- Find a track: search the track index ---------- */
      var searchInput = document.getElementById("trackSearchInput");
      var groupFilter = document.getElementById("trackGroupFilter");
      var narratorFilter = document.getElementById("trackNarratorFilter");
      var lengthFilter = document.getElementById("trackLengthFilter");
      var searchStatus = document.getElementById("searchStatus");
      var searchStatusText = document.getElementById("searchStatusText");
      var matchArea = document.getElementById("matchArea");
      var groupArea = document.getElementById("groupArea");

      function searchActive() {
        return searchInput.value.trim() !== "" || groupFilter.value !== "all" ||
          narratorFilter.value !== "all" || lengthFilter.value !== "any";
      }

      function trackMatches(t) {
        if (groupFilter.value !== "all" && t.group !== groupFilter.value) return false;
        if (narratorFilter.value !== "all" && t.narrator !== narratorFilter.value) return false;
        if (lengthFilter.value === "under10" && t.seconds >= 600) return false;
        if (lengthFilter.value === "10to15" && (t.seconds < 600 || t.seconds >= 900)) return false;
        if (lengthFilter.value === "over15" && t.seconds < 900) return false;
        var q = searchInput.value.trim().toLowerCase();
        if (q && t.title.toLowerCase().indexOf(q) === -1 &&
            t.group.toLowerCase().indexOf(q) === -1 &&
            t.narrator.toLowerCase().indexOf(q) === -1) return false;
        return true;
      }

      function renderSearch() {
        if (!searchActive()) {
          searchStatus.hidden = true;
          matchArea.innerHTML = "";
          groupArea.style.display = "";
          return;
        }
        var results = [];
        TRACKS.forEach(function (t, i) { if (trackMatches(t)) results.push(i); });
        searchStatus.hidden = false;
        searchStatusText.textContent = results.length + " of " + TRACKS.length + " tracks match.";
        groupArea.style.display = "none";
        matchArea.innerHTML = "";
        if (results.length > 0) {
          var h = document.createElement("h3");
          h.className = "group-head";
          h.textContent = "Matching tracks";
          var ol = document.createElement("ol");
          ol.className = "tracks";
          ol.setAttribute("aria-label", "Matching tracks");
          results.forEach(function (i) {
            var li = document.createElement("li");
            li.appendChild(makeTrackRow(i, ("0" + (i + 1)).slice(-2), true));
            ol.appendChild(li);
          });
          matchArea.appendChild(h);
          matchArea.appendChild(ol);
        } else {
          var box = document.createElement("div");
          box.className = "no-match panel-3d";
          box.setAttribute("role", "status");
          box.innerHTML = '<p class="nm-title">No tracks match that search.</p>' +
            '<p class="nm-sub">Nothing in the track index fits all of those at once. Loosen a filter, or clear the search to see all fifteen tracks again.</p>';
          var cb = document.createElement("button");
          cb.type = "button";
          cb.className = "clear-btn";
          cb.textContent = "Clear search";
          cb.addEventListener("click", clearSearch);
          box.appendChild(cb);
          matchArea.appendChild(box);
        }
        renderPlayer();
      }

      function clearSearch() {
        searchInput.value = "";
        groupFilter.value = "all";
        narratorFilter.value = "all";
        lengthFilter.value = "any";
        renderSearch();
      }
      searchInput.addEventListener("input", renderSearch);
      groupFilter.addEventListener("change", renderSearch);
      narratorFilter.addEventListener("change", renderSearch);
      lengthFilter.addEventListener("change", renderSearch);
      document.getElementById("clearSearch").addEventListener("click", clearSearch);

      /* ---------- Bridge menu: in-page section jumps ---------- */
      function scrollToId(id) {
        var el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      document.querySelectorAll("[data-scroll-to]").forEach(function (el) {
        el.addEventListener("click", function () { scrollToId(el.getAttribute("data-scroll-to")); });
      });
      /* Ship's Log lives on Home: the data-goto handler switches page first, then we scroll. */
      document.querySelectorAll("[data-scroll-after]").forEach(function (el) {
        el.addEventListener("click", function () {
          var id = el.getAttribute("data-scroll-after");
          window.setTimeout(function () { scrollToId(id); }, 60);
        });
      });

      /* ---------- Crew door sign-in, clarified Dec 16 2026 ----------
         Public open, no payment. Listen = 18+ + Captain passcode
         (gate.js). Apple/Google not configured yet: no fake buttons,
         no credential fields that send nowhere. */
      var loginOverlay = document.getElementById("loginOverlay");
      var loginMsg = document.getElementById("loginMsg");
      var lastLoginTrigger = null;

      function openLogin(trigger) {
        lastLoginTrigger = trigger || null;
        loginMsg.textContent = "";
        loginOverlay.hidden = false;
        var unlockBtn = document.getElementById("loginUnlockListen");
        if (unlockBtn) unlockBtn.focus();
      }
      function closeLogin() {
        loginOverlay.hidden = true;
        if (lastLoginTrigger && lastLoginTrigger.focus) lastLoginTrigger.focus();
      }
      document.querySelectorAll("[data-open-login]").forEach(function (el) {
        el.addEventListener("click", function () { openLogin(el); });
      });
      document.querySelectorAll("[data-close-login]").forEach(function (el) {
        el.addEventListener("click", closeLogin);
      });
      loginOverlay.addEventListener("click", function (e) { if (e.target === loginOverlay) closeLogin(); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !loginOverlay.hidden) closeLogin();
      });

      var loginUnlock = document.getElementById("loginUnlockListen");
      if (loginUnlock) loginUnlock.addEventListener("click", function () {
        closeLogin();
        showPage("listen");
        if (window.HARD_LOCK) window.HARD_LOCK.require();
      });
    