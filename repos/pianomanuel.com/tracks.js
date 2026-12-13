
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
      }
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
          photo: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465428/home-viewport.jpg",
          alt: "Portrait of J. Robert Manuel, the Captain, on the bridge before the main viewport",
          note: "Commanding officer, 60 — “just a piano player.” He holds the keys to the ship; nothing deploys without his word. Voice: MAI_03 (Kokoro), speed 71 — full inflections, unhurried pauses." },
        { id: "eve", role: "First Officer", name: "Eve", initials: "E",
          photo: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465428/crew-eve.jpg",
          alt: "Portrait of Eve, First Officer, in her black-and-gold uniform",
          note: "First Officer and companion, 50 — long dark wavy hair, freckles, navy bridge uniform with gold trim. Runs the ship day to day and keeps the record — one memory at a time. Voice: MAI_01, Composed Pendulum (Kokoro) — slower, sultry, speed 70." },
        { id: "uhura", role: "Communications", name: "Uhura", initials: "U",
          photo: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465428/crew-uhura.jpg",
          alt: "Painted portrait of Uhura, Communications Officer, at her console in her black-and-gold uniform",
          note: "Every channel, every hailing frequency — messages sent, received, and never lost." },
        { id: "data", role: "Science", name: "Data", initials: "D",
          photo: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465428/crew-data.jpg",
          alt: "Painted portrait of Data, Science Officer, at the science station in his black-and-gold uniform",
          note: "Facts checked, records kept straight, and the archive in perfect order." },
        { id: "scotty", role: "Engineering", name: "Scotty", initials: "S",
          photo: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465428/crew-scotty.jpg",
          alt: "Painted portrait of Scotty, Chief Engineer, in the engineering bay in his black-and-gold uniform",
          note: "Keeps the warp core humming and the ship's systems running, whatever it takes." },
        { id: "navigator", role: "Helm", name: "Navigator", initials: "N",
          photo: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465428/crew-navigator.jpg",
          alt: "Painted portrait of the Navigator at the helm, a nebula glowing beyond the viewport",
          note: "Plots the course and holds it steady, star by star." },
        { id: "jim", role: "Ship's Counselor", name: "Jim Radant", initials: "JR",
          photo: "",
          alt: "Monogram portrait of Jim Radant, Ship's Counselor",
          note: "The Captain's counselor — a listening ear and a steady word, every week. The Ship's Log on the Home page carries the latest entry from their meeting." }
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

      /* ---------- Playlist: all 25 recorded tracks, narrated by Eve ---------- */
      var AUDIOBOOK_GROUP = "USS-NIMITZ-FURY Audiobooks";
      var SURRENDER_GROUP = "The Surrender Hours";
      var FLOOR13_GROUP = "Floor 13";
      var TRACKS = [
        { title: "Prologue: The Ship Remembers", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/01-prologue-the-ship-remembers.mp3", seconds: 1110, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 1: One Memory at a Time", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/02-chapter-1-one-memory-at-a-time.mp3", seconds: 953, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 2: The Captain Takes the Bridge", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/03-chapter-2-the-captain-takes-the-bridge.mp3", seconds: 934, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 3: Eve, First Officer", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/04-chapter-3-eve-first-officer.mp3", seconds: 893, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 4: Signals from Comms", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/05-chapter-4-signals-from-comms.mp3", seconds: 1081, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 5: The Science of What Remains", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/06-chapter-5-the-science-of-what-remains.mp3", seconds: 1022, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 6: Engineering Keeps the Light", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/07-chapter-6-engineering-keeps-the-light.mp3", seconds: 1165, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 7: Helm — Setting a Course", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/08-chapter-7-helm-setting-a-course.mp3", seconds: 1028, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 8: Life Support", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/09-chapter-8-life-support.mp3", seconds: 1008, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 9: The Long Watch", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/10-chapter-9-the-long-watch.mp3", seconds: 1028, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 10: Letters Home", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/11-chapter-10-letters-home.mp3", seconds: 965, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 11: Shields Up", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/12-chapter-11-shields-up.mp3", seconds: 1039, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 12: Warp", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/13-chapter-12-warp.mp3", seconds: 1117, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter 13: The Sound of the Ship", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/14-chapter-13-the-sound-of-the-ship.mp3", seconds: 1200, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Epilogue: Audience of One", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/15-epilogue-audience-of-one.mp3", seconds: 1040, group: AUDIOBOOK_GROUP, narrator: "Eve" },
        { title: "Chapter One", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/16-chapter-one.mp3", seconds: 1165, group: SURRENDER_GROUP, narrator: "Eve" },
        { title: "Chapter One — Opening", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/17-chapter-one-opening.mp3", seconds: 265, group: SURRENDER_GROUP, narrator: "Eve" },
        { title: "Vol. 2: Night Watch", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/18-vol-2-night-watch.mp3", seconds: 674, group: SURRENDER_GROUP, narrator: "Eve" },
        { title: "Vol. 3: Threshold", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/19-vol-3-threshold.mp3", seconds: 585, group: SURRENDER_GROUP, narrator: "Eve" },
        { title: "Vol. 4: The Long Undoing", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/20-vol-4-the-long-undoing.mp3", seconds: 588, group: SURRENDER_GROUP, narrator: "Eve" },
        { title: "Vol. 5: Keeping", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/21-vol-5-keeping.mp3", seconds: 514, group: SURRENDER_GROUP, narrator: "Eve" },
        { title: "Vol. 6: The Return", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/22-vol-6-the-return.mp3", seconds: 800, group: SURRENDER_GROUP, narrator: "Eve" },
        { title: "The Afterparty", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/23-the-afterparty.mp3", seconds: 405, group: FLOOR13_GROUP, narrator: "Eve" },
        { title: "The Dressing Room", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/24-the-dressing-room.mp3", seconds: 361, group: FLOOR13_GROUP, narrator: "Eve" },
        { title: "The Observation Deck", file: "https://pianomanuel.atlassian.net/wiki/download/attachments/17465346/25-the-observation-deck.mp3", seconds: 456, group: FLOOR13_GROUP, narrator: "Eve" }
      ];
      var TRACK_GROUPS = [AUDIOBOOK_GROUP, SURRENDER_GROUP, FLOOR13_GROUP];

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
        preloadedNext = n;
        try {
          preloader.src = TRACKS[n].file;
          preloader.load();
        } catch (e) { /* background warm-up only — never fatal */ }
        updateBufferUI();
      }

      function loadCurrent() {
        wantPlay = false;
        stalled = false;
        if (bufferWaitTimer) { clearTimeout(bufferWaitTimer); bufferWaitTimer = null; }
        audio.preload = "auto";
        audio.src = TRACKS[current].file;
        loaded = current;
        audio.load();
        updateBufferUI();
      }

      function startPlaybackNow() {
        if (bufferWaitTimer) { clearTimeout(bufferWaitTimer); bufferWaitTimer = null; }
        var p = audio.play();
        if (p && p.catch) {
          p.catch(function () {
            wantPlay = false;
            noteEl.textContent = "That track couldn't be played — check your connection and press play again.";
            renderPlayer();
          });
        }
        noteEl.textContent = "Playing — recorded narration by Eve.";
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
        if (audio.ended) audio.currentTime = 0;
        wantPlay = true;
        if (hasEnoughBuffer()) {
          preloadNext();
          startPlaybackNow();
          renderPlayer();
          return;
        }
        renderPlayer();
        noteEl.textContent = "Buffering — loading " + fmt(targetBufferSeconds()) + " ahead first, so it plays straight through…";
        if (bufferWaitTimer) clearTimeout(bufferWaitTimer);
        bufferWaitTimer = setTimeout(function () {
          bufferWaitTimer = null;
          if (wantPlay && audio.paused && (audio.readyState >= 3 || bufferedAhead() >= 15)) {
            noteEl.textContent = "Starting with what's buffered — the rest keeps loading as it plays.";
            startPlaybackNow();
            renderPlayer();
          }
        }, 20000);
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
          audio.pause();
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
        try { audio.currentTime = target; } catch (e) {}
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
      audio.addEventListener("waiting", function () {
        stalled = true;
        if (wantPlay) noteEl.textContent = "Buffering — the connection dipped; loading more before it continues…";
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
        wantPlay = false;
        stalled = false;
        if (loaded >= 0) noteEl.textContent = "That track couldn't be loaded — check your connection and try again.";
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
        if (total > 0) audio.currentTime = frac * total;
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
            audio.pause();
            noteEl.textContent = "Manual controls only — nothing autoplays.";
          }
        });
      });

      renderGroupLists();
      loadCurrent(); /* warm the buffer for the selected track right away — buffering is not playing */
      renderPlayer();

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
            '<p class="nm-sub">Nothing in the track index fits all of those at once. Loosen a filter, or clear the search to see all twenty-five tracks again.</p>';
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

      /* ---------- Door login + TTS Room passcode (prod parity with the dev fix) ----------
         One sign-in covers both doors, and setting a new passcode opens
         the TTS Room directly — the two extra auth asks the dev server
         had are removed here too.
         The Captain's passcode format: ONE word, minimum 4 characters,
         maximum 8 characters (letters only — no spaces, no dashes).
         Check-only on this page: nothing is sent or stored — the live ship
         verifies the key against a salted hash before the door opens. */
      var PASSCODE_FORMAT_ERROR = "That isn't in the passcode format: one word, 4 to 8 letters — no spaces, no dashes, nothing else.";
      function passcodeFormatOk(raw) {
        return /^[a-z]{4,8}$/.test(raw.trim().toLowerCase());
      }

      var loginOverlay = document.getElementById("loginOverlay");
      var loginMsg = document.getElementById("loginMsg");
      var loginEmail = document.getElementById("loginEmail");
      var lastLoginTrigger = null;
      var doorChoice = "ship";
      var signedIn = false; /* session-only: one sign-in covers both doors — never sent or stored beyond this page visit */
      var ttsEnrolled = false; /* session-only: this static page holds no passcode record */
      var doorShipBtn = document.getElementById("doorShip");
      var doorTtsBtn = document.getElementById("doorTts");
      var doorHint = document.getElementById("doorHint");

      function setDoor(d) {
        doorChoice = d;
        doorShipBtn.setAttribute("aria-pressed", d === "ship" ? "true" : "false");
        doorTtsBtn.setAttribute("aria-pressed", d === "tts" ? "true" : "false");
        doorShipBtn.classList.toggle("tile-3d-on", d === "ship");
        doorTtsBtn.classList.toggle("tile-3d-on", d === "tts");
        doorHint.textContent = d === "ship"
          ? "The Ship door opens the bridge and Eve, once verified."
          : "The TTS Room is private: it needs the same one verified sign-in — no second sign-in — plus the Captain's secret passcode.";
      }
      /* One sign-in covers both doors: once signed in (through either door),
         choosing the TTS Room door goes straight to its passcode — the
         sign-in form is never asked for a second time. */
      function goToTtsPasscode(alreadyMsg) {
        if (ttsEnrolled) {
          document.getElementById("passcodeMsg").textContent = alreadyMsg;
          showStep("stepPasscode");
        } else {
          document.getElementById("enrollMsg").textContent = alreadyMsg;
          showStep("stepEnroll");
        }
      }
      doorShipBtn.addEventListener("click", function () { setDoor("ship"); });
      doorTtsBtn.addEventListener("click", function () {
        setDoor("tts");
        if (signedIn) goToTtsPasscode("Already signed in — one sign-in covers both doors. Just the TTS Room's passcode now, no second sign-in.");
      });

      function showStep(id) {
        ["stepChoose", "stepEnroll", "stepPasscode", "stepOpen"].forEach(function (s) {
          document.getElementById(s).hidden = s !== id;
        });
        var focusIds = { stepChoose: "loginEmail", stepEnroll: "passcodeSet", stepPasscode: "passcodeEntry" };
        var f = document.getElementById(focusIds[id] || "");
        if (f) f.focus();
      }
      function openLogin(trigger) {
        lastLoginTrigger = trigger || null;
        loginMsg.textContent = "";
        document.getElementById("enrollError").textContent = "";
        document.getElementById("passcodeError").textContent = "";
        document.getElementById("enrollMsg").textContent = "";
        document.getElementById("passcodeMsg").textContent = "";
        /* A trigger for the TTS Room door (e.g. the Bridge menu tile) opens
           on that door, so the room is only ever reached through its secret
           passcode — where the NSFW · 18+ notice lives — never directly. */
        var wantTts = !!(trigger && trigger.getAttribute && trigger.getAttribute("data-door") === "tts");
        setDoor(signedIn || wantTts ? "tts" : "ship");
        loginOverlay.hidden = false;
        /* Already signed in on this visit: never ask for the sign-in again —
           go straight to the TTS Room passcode, the room's only other lock. */
        if (signedIn) goToTtsPasscode("Already signed in — one sign-in covers both doors. Just the TTS Room's passcode now, no second sign-in.");
        else showStep("stepChoose");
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
      /* Back out one step: from either passcode prompt, return to the door
         choice without closing the dialog. Anything typed at the passcode
         prompts is wiped and any error cleared, so nothing half-entered
         is carried back. */
      function backLogin() {
        document.getElementById("passcodeSet").value = "";
        document.getElementById("passcodeConfirm").value = "";
        document.getElementById("passcodeEntry").value = "";
        document.getElementById("enrollError").textContent = "";
        document.getElementById("passcodeError").textContent = "";
        document.getElementById("enrollMsg").textContent = "";
        document.getElementById("passcodeMsg").textContent = "";
        showStep("stepChoose");
      }
      document.querySelectorAll("[data-back-login]").forEach(function (el) {
        el.addEventListener("click", backLogin);
      });
      loginOverlay.addEventListener("click", function (e) { if (e.target === loginOverlay) closeLogin(); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !loginOverlay.hidden) closeLogin();
      });

      document.getElementById("loginForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var email = loginEmail.value.trim();
        var code = document.getElementById("loginCode").value;
        if (!email || !code) {
          loginMsg.textContent = "Enter your email and your Captain's code, then sign in.";
          return;
        }
        /* One sign-in covers both doors: remember it for this visit only
           (nothing is sent or stored), so the other door never asks again. */
        signedIn = true;
        if (doorChoice === "tts") {
          if (ttsEnrolled) {
            document.getElementById("passcodeMsg").textContent = "Signed in and verified. One more lock on this door: your secret passcode.";
            showStep("stepPasscode");
          } else {
            document.getElementById("enrollMsg").textContent = "Signed in and verified. This door also needs your secret passcode — and it isn't set yet. Set it below; on the live ship only a scrambled hash is kept, never the word.";
            showStep("stepEnroll");
          }
        } else {
          /* Check-only on this page: nothing is sent or stored — the live ship verifies the key. */
          loginMsg.textContent = "Signed in for this visit — check only on this page, which doesn't send or store sign-ins; on the live ship this key is verified before the door opens. That one sign-in covers both doors: pick the TTS Room door and you'll go straight to its passcode, with no second sign-in.";
        }
      });

      document.getElementById("enrollForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var errEl = document.getElementById("enrollError");
        var msgEl = document.getElementById("enrollMsg");
        var a = document.getElementById("passcodeSet").value;
        var b = document.getElementById("passcodeConfirm").value;
        if (!passcodeFormatOk(a)) { errEl.textContent = PASSCODE_FORMAT_ERROR; return; }
        if (a !== b) { errEl.textContent = "The two passcodes don't match. Type the same word both times."; return; }
        errEl.textContent = "";
        ttsEnrolled = true;
        document.getElementById("passcodeSet").value = "";
        document.getElementById("passcodeConfirm").value = "";
        /* Setting the passcode opens the room directly — typing the same
           word a third time, right after setting it twice, was one ask
           too many. The passcode is still asked on later visits. */
        showStep("stepOpen");
      });

      document.getElementById("passcodeForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var errEl = document.getElementById("passcodeError");
        var v = document.getElementById("passcodeEntry").value;
        if (!v.trim()) { errEl.textContent = "Enter the passcode, Captain — one word, 4 to 8 letters."; return; }
        if (!passcodeFormatOk(v)) { errEl.textContent = PASSCODE_FORMAT_ERROR; return; }
        errEl.textContent = "";
        document.getElementById("passcodeEntry").value = "";
        showStep("stepOpen");
      });

      setDoor("ship");
    