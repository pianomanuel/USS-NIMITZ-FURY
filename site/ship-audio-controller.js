/* ship-audio-controller.js — self-healing mobile audio (v16.17.0)
   Robert, Dec 16 2026: "Links do not play. No audio prior to buffer" /
   "It may be asking too much of the iPhone" / "New audio controller
   that self heals."

   One audio element does the work. On a phone (or Save-Data / slow
   connection) nothing else competes with it: no next-track preload,
   metadata-only until the Captain actually chooses a track. If the
   stream stalls, errors, drops offline, or the phone interrupts it,
   the controller heals itself — reloads and resumes where it left
   off, with backoff — and only asks for a tap when the browser
   itself demands one (autoplay policy). It never autoplays, never
   stores a media URL, and never touches the 18+ gate: sources are
   handed in by the caller, already unlocked. */
(function (root) {
  "use strict";

  var MAX_ATTEMPTS = 5;
  var BACKOFF_MS = [800, 1600, 3200, 6400, 12000];
  var STALL_MS = 7000;        /* waiting/stalled this long -> heal */
  var FROZEN_MS = 8000;       /* "playing" but clock frozen -> heal */
  var HEALTHY_RESET_MS = 20000;
  var SAVE_EVERY_MS = 5000;

  function profile(nav, win) {
    nav = nav || {};
    var conn = nav.connection || {};
    var ua = nav.userAgent || "";
    var coarse = false;
    try {
      coarse = !!(win && win.matchMedia &&
        win.matchMedia("(pointer: coarse)").matches);
    } catch (e) { coarse = false; }
    var mobile = /iPhone|iPad|iPod|Android/i.test(ua) || coarse;
    var slow = !!conn.saveData ||
      /^(slow-2g|2g|3g)$/.test(conn.effectiveType || "");
    var constrained = mobile || slow;
    return {
      mobile: mobile,
      constrained: constrained,
      saveData: !!conn.saveData,
      effectiveType: conn.effectiveType || "",
      /* Phones get one stream at a time. Desktop on a fast link may
         warm the next track, and only once this one is well ahead. */
      preloadNext: !constrained,
      preload: constrained ? "metadata" : "auto"
    };
  }

  function create(audio, opts) {
    opts = opts || {};
    var nav = opts.navigator ||
      (typeof navigator !== "undefined" ? navigator : {});
    var win = opts.window || root;
    var doc = opts.document ||
      (typeof document !== "undefined" ? document : null);
    var storage = opts.storage || null;
    if (!storage) {
      try { storage = win && win.sessionStorage; } catch (e) { storage = null; }
    }
    var setT = opts.setTimeout || setTimeout;
    var clearT = opts.clearTimeout || clearTimeout;
    var setI = opts.setInterval || setInterval;
    var clearI = opts.clearInterval || clearInterval;
    var now = opts.now || function () { return Date.now(); };
    var prof = profile(nav, win);

    var state = "idle";       /* idle|locked|loading|buffering|playing|
                                 paused|recovering|needs-tap|offline|error */
    var intent = false;       /* the Captain pressed play and expects sound */
    var trackIndex = -1;
    var trackTitle = "";
    var generation = 0;       /* stale play() promises are ignored */
    var attempts = 0;
    var healthySince = 0;
    var lastTime = 0;
    var lastProgressAt = 0;
    var lastSaveAt = 0;
    var stallTimer = null;
    var retryTimer = null;
    var watchdog = null;
    var resumeAt = null;      /* position to restore after a heal */
    var interrupted = false;  /* phone paused us, not the Captain */
    var destroyed = false;
    var log = [];

    function diag(type) {
      log.push({
        t: now(), type: type, state: state, attempt: attempts,
        ready: audio.readyState, network: audio.networkState,
        at: Math.round((audio.currentTime || 0) * 10) / 10
      });
      if (log.length > 40) log.shift();
    }
    function emit(message) {
      diag("state:" + state);
      if (opts.onState) {
        opts.onState({
          state: state, intent: intent, attempts: attempts,
          profile: prof, message: message || ""
        });
      }
    }
    function setState(next, message) {
      var changed = next !== state;
      state = next;
      if (changed || message) emit(message);
    }
    function source() {
      try { return opts.getSource ? (opts.getSource() || "") : ""; }
      catch (e) { return ""; }
    }
    function savePosition() {
      if (!storage || trackIndex < 0) return;
      try {
        /* Track + position only. Never a URL, never a passcode. */
        storage.setItem("uss.audio.v1", JSON.stringify({
          track: trackIndex,
          at: Math.floor(audio.currentTime || 0),
          t: now()
        }));
        lastSaveAt = now();
      } catch (e) { /* private mode: position simply is not kept */ }
    }
    function savedPosition(index) {
      if (!storage) return 0;
      try {
        var raw = storage.getItem("uss.audio.v1");
        if (!raw) return 0;
        var s = JSON.parse(raw);
        if (s && s.track === index && s.at > 5) return s.at;
      } catch (e) { /* ignore */ }
      return 0;
    }

    function clearTimers() {
      if (stallTimer) { clearT(stallTimer); stallTimer = null; }
      if (retryTimer) { clearT(retryTimer); retryTimer = null; }
    }
    function startWatchdog() {
      if (watchdog) return;
      lastProgressAt = now();
      lastTime = audio.currentTime || 0;
      watchdog = setI(function () {
        if (destroyed || !intent) return;
        var t = audio.currentTime || 0;
        if (t > lastTime + 0.25) {
          lastTime = t;
          lastProgressAt = now();
          if (!healthySince) healthySince = now();
          if (attempts && now() - healthySince > HEALTHY_RESET_MS) {
            attempts = 0; /* healed and stayed healed: forgive */
          }
          if (now() - lastSaveAt > SAVE_EVERY_MS) savePosition();
          return;
        }
        if (audio.ended) return;
        var frozenFor = now() - lastProgressAt;
        if (!audio.paused && frozenFor > FROZEN_MS) {
          heal("frozen");
        } else if (audio.paused && state === "buffering" &&
                   frozenFor > STALL_MS + 4000) {
          heal("buffer-timeout");
        }
      }, 1000);
    }
    function stopWatchdog() {
      if (watchdog) { clearI(watchdog); watchdog = null; }
    }

    function applyResume() {
      if (resumeAt == null) return;
      var target = resumeAt;
      resumeAt = null;
      try {
        if (isFinite(audio.duration) && audio.duration > 0) {
          target = Math.min(target, Math.max(0, audio.duration - 2));
        }
        if (Math.abs((audio.currentTime || 0) - target) > 1) {
          audio.currentTime = target;
        }
      } catch (e) { /* seek can throw before metadata; play still tries */ }
    }

    function playNow() {
      var gen = generation;
      var p;
      try { p = audio.play(); } catch (e) { p = Promise.reject(e); }
      if (p && p.catch) {
        p.catch(function (err) {
          if (destroyed || gen !== generation) return; /* stale: a newer tap won */
          var name = err && err.name;
          if (name === "AbortError") return; /* pause/load interrupted us: normal */
          if (name === "NotAllowedError") {
            /* The browser wants a fresh tap. Do not loop against it. */
            setState("needs-tap",
              "Tap play once more — the phone wants a fresh tap to start sound.");
            return;
          }
          heal("play-" + (name || "error"));
        });
      }
      return p;
    }

    function loadSource(autoplay) {
      var src = source();
      if (!src) {
        intent = false;
        setState("locked", "Locked — 18+ and the Captain passcode first.");
        return false;
      }
      generation++;
      audio.preload = prof.preload;
      var current = audio.getAttribute ? audio.getAttribute("src") : audio.src;
      if (current !== src) audio.src = src;
      try { audio.load(); } catch (e) { /* heal path will retry */ }
      setState(intent ? "buffering" : "loading");
      if (autoplay) playNow();
      return true;
    }

    /* The heal ladder. Each rung is stronger; position is kept.
       1 nudge play · 2 reload same source · 3 reload, step back 2s ·
       4 ask caller for a fresh source · 5 stop honestly, ask for tap. */
    function heal(reason) {
      if (destroyed || !intent) return;
      if (nav && nav.onLine === false) {
        setState("offline",
          "Offline — holding your place. It will resume when the connection returns.");
        return; /* do not burn attempts with no network */
      }
      if (attempts >= MAX_ATTEMPTS) {
        intent = false;
        clearTimers();
        setState("error",
          "That track still won't load. Check the connection, then tap play to try again.");
        diag("give-up:" + reason);
        return;
      }
      attempts++;
      healthySince = 0;
      var at = audio.currentTime || 0;
      resumeAt = attempts >= 3 ? Math.max(0, at - 2) : at;
      setState("recovering",
        "Connection dipped — healing the stream and resuming where you left off…");
      diag("heal:" + reason);
      clearTimers();
      var delay = BACKOFF_MS[Math.min(attempts - 1, BACKOFF_MS.length - 1)];
      retryTimer = setT(function () {
        retryTimer = null;
        if (destroyed || !intent) return;
        if (attempts === 1 && audio.readyState >= 2) {
          applyResume();
          playNow();
        } else {
          loadSource(true); /* fresh source() on every rung past the nudge */
        }
        lastProgressAt = now();
      }, delay);
    }

    function armStallTimer() {
      if (stallTimer) clearT(stallTimer);
      stallTimer = setT(function () {
        stallTimer = null;
        if (intent && !audio.ended &&
            (audio.paused || audio.readyState < 3)) {
          heal("stall");
        }
      }, STALL_MS);
    }

    /* --- media events --- */
    var handlers = {
      playing: function () {
        interrupted = false;
        if (stallTimer) { clearT(stallTimer); stallTimer = null; }
        lastProgressAt = now();
        lastTime = audio.currentTime || 0;
        if (!healthySince) healthySince = now();
        setState("playing", "Playing — recorded narration by Eve.");
        mediaSessionState();
      },
      canplay: function () {
        applyResume();
        if (intent && audio.paused && state !== "needs-tap") playNow();
        else if (!intent) setState("paused");
      },
      loadedmetadata: function () { applyResume(); },
      waiting: function () {
        if (intent) {
          setState("buffering",
            "Buffering — loading more before it continues…");
          armStallTimer();
        }
      },
      stalled: function () { if (intent) armStallTimer(); },
      pause: function () {
        savePosition();
        if (!intent) { setState("paused"); mediaSessionState(); }
        /* intent still true = the phone interrupted us (call, route
           change, lock screen). Keep intent; resume on return. */
        else interrupted = true;
      },
      ended: function () {
        intent = false;
        attempts = 0;
        clearTimers();
        stopWatchdog();
        savePosition();
        setState("paused");
        if (opts.onEnded) opts.onEnded();
      },
      error: function () {
        var code = audio.error && audio.error.code;
        if (code === 1) return; /* MEDIA_ERR_ABORTED: our own load/pause */
        heal("media-error-" + (code || "?"));
      },
      timeupdate: function () {
        var t = audio.currentTime || 0;
        if (t > lastTime + 0.25) {
          lastTime = t;
          lastProgressAt = now();
        }
      }
    };
    Object.keys(handlers).forEach(function (name) {
      audio.addEventListener(name, handlers[name]);
    });

    function onOnline() {
      diag("online");
      if (intent && audio.paused && !audio.ended) {
        attempts = 0;
        loadSource(true);
      }
    }
    function onOffline() {
      diag("offline");
      if (intent) {
        setState("offline",
          "Offline — holding your place. It will resume when the connection returns.");
      }
    }
    function onVisibility() {
      if (!doc) return;
      if (doc.hidden) { savePosition(); return; }
      if (intent && interrupted && audio.paused && !audio.ended) {
        interrupted = false;
        playNow(); /* may land in needs-tap: honest, one tap */
      }
    }
    function onPageHide() { savePosition(); }
    if (win && win.addEventListener) {
      win.addEventListener("online", onOnline);
      win.addEventListener("offline", onOffline);
      win.addEventListener("pagehide", onPageHide);
    }
    if (doc && doc.addEventListener) {
      doc.addEventListener("visibilitychange", onVisibility);
    }

    function mediaSessionState() {
      try {
        if (nav && nav.mediaSession) {
          nav.mediaSession.playbackState =
            state === "playing" ? "playing" : "paused";
        }
      } catch (e) { /* lock-screen controls are a bonus, never fatal */ }
    }
    function mediaSessionMeta() {
      try {
        if (!nav || !nav.mediaSession ||
            typeof MediaMetadata === "undefined") return;
        nav.mediaSession.metadata = new MediaMetadata({
          title: trackTitle || "USS-NIMITZ-FURY",
          artist: "Eve, First Officer",
          album: "USS-NIMITZ-FURY Audiobooks"
        });
        var ms = nav.mediaSession;
        ms.setActionHandler("play", function () { api.play(); });
        ms.setActionHandler("pause", function () { api.pause(); });
        ms.setActionHandler("seekbackward", function () { api.skipBy(-30); });
        ms.setActionHandler("seekforward", function () { api.skipBy(30); });
        if (opts.onNext) ms.setActionHandler("nexttrack", opts.onNext);
        if (opts.onPrev) ms.setActionHandler("previoustrack", opts.onPrev);
      } catch (e) { /* ignore */ }
    }

    var api = {
      profile: prof,
      state: function () {
        return {
          state: state, intent: intent, attempts: attempts,
          track: trackIndex, profile: prof
        };
      },
      diagnostics: function () { return log.slice(); },
      /* Desktop-fast only, and only when well ahead. Phones: never. */
      canPreloadNext: function (bufferedAheadSeconds) {
        return prof.preloadNext && state === "playing" &&
          (bufferedAheadSeconds || 0) >= 30;
      },
      setTrack: function (index, title) {
        if (index !== trackIndex) {
          generation++;
          attempts = 0;
          clearTimers();
          resumeAt = null;
        }
        trackIndex = index;
        trackTitle = title || "";
        mediaSessionMeta();
      },
      /* Load without sound (buffer warm-up after unlock). On phones
         this is metadata-only until play, so the switch is not asked
         to carry two streams or a whole track up front. */
      load: function () {
        var src = source();
        if (!src) { setState("locked"); return false; }
        var current = audio.getAttribute ?
          audio.getAttribute("src") : audio.src;
        if (current === src && audio.readyState >= 1) return true;
        generation++;
        audio.preload = prof.preload;
        if (current !== src) audio.src = src;
        try { audio.load(); } catch (e) { /* play path heals */ }
        if (!intent) setState("loading");
        return true;
      },
      /* Explicit tap only. play() runs synchronously inside the tap
         so iOS grants sound; buffering happens while it plays. */
      play: function () {
        var src = source();
        if (!src) {
          intent = false;
          setState("locked", "Locked — 18+ and the Captain passcode first.");
          return false;
        }
        intent = true;
        interrupted = false;
        attempts = 0;
        clearTimers();
        startWatchdog();
        if (audio.ended) { try { audio.currentTime = 0; } catch (e) {} }
        var current = audio.getAttribute ?
          audio.getAttribute("src") : audio.src;
        if (current !== src) {
          generation++;
          audio.preload = "auto"; /* chosen track: full stream welcome */
          audio.src = src;
          try { audio.load(); } catch (e) { /* heal path */ }
        } else {
          audio.preload = "auto";
        }
        setState("buffering",
          "Buffering — starting as soon as the first audio lands…");
        lastProgressAt = now();
        playNow();
        return true;
      },
      pause: function () {
        intent = false;
        interrupted = false;
        clearTimers();
        stopWatchdog();
        try { audio.pause(); } catch (e) {}
        savePosition();
        setState("paused");
      },
      stop: function () { api.pause(); setState("idle"); },
      seekTo: function (seconds) {
        resumeAt = null;
        try { audio.currentTime = Math.max(0, seconds || 0); } catch (e) {
          resumeAt = Math.max(0, seconds || 0);
        }
        lastProgressAt = now();
        savePosition();
      },
      skipBy: function (seconds) {
        var total = isFinite(audio.duration) ? audio.duration : 0;
        var target = (audio.currentTime || 0) + seconds;
        if (target < 0) target = 0;
        if (total > 0 && target > total) target = total;
        api.seekTo(target);
      },
      restorePosition: function () {
        var at = savedPosition(trackIndex);
        if (at > 0) resumeAt = at;
        return at;
      },
      destroy: function () {
        destroyed = true;
        clearTimers();
        stopWatchdog();
        Object.keys(handlers).forEach(function (name) {
          if (audio.removeEventListener) {
            audio.removeEventListener(name, handlers[name]);
          }
        });
        if (win && win.removeEventListener) {
          win.removeEventListener("online", onOnline);
          win.removeEventListener("offline", onOffline);
          win.removeEventListener("pagehide", onPageHide);
        }
        if (doc && doc.removeEventListener) {
          doc.removeEventListener("visibilitychange", onVisibility);
        }
      }
    };
    diag("created");
    return api;
  }

  var api = { create: create, profile: profile, version: "16.17.0" };
  if (root) root.ShipAudio = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
