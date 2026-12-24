/* ShipMedia — THE driver. One elegant manager for her voice, ears, eyes.
   No page makes its own mic/camera/speech call: all route through here,
   so calls never stack, compete, or confuse the driver (Dec 22 2026).
   The ship is a lady: one call at a time, never competing with herself.
   - speak(): stops listening first, Eve voice only, pauses media.
   - listen(): singleton SpeechRecognition; a new request replaces the old.
   - camera()/micStream(): singleton getUserMedia promise+stream, reused,
     released on stopAll()/pagehide. No redundant permission prompts.
   - stopAll(): voice, listening, camera, mic — all quiet. */
(function () {
  "use strict";
  var rec = null, recGen = 0, camP = null, camS = null, micP = null, micS = null;
  var lastSpeak = "", lastSpeakAt = 0;
  function pauseMedia() { document.querySelectorAll("audio,video").forEach(function (m) { try { m.pause(); } catch (e) {} }); }
  function stopListening() { recGen++; if (rec) { try { rec.abort(); } catch (e) {} rec = null; } }
  function speak(text, opts) {
    var now = Date.now();
    if (text === lastSpeak && now - lastSpeakAt < 800) return true; /* duplicate tap, one call */
    lastSpeak = text; lastSpeakAt = now;
    stopListening();
    /* Eve live AI voice only — never the system voice (Dec 23 2026). */
    if (window.EveVoice && EveVoice.speak) return EveVoice.speak(text, opts || {});
    pauseMedia();
    if (opts && opts.onend) opts.onend();
    return false;
  }
  /* listen(onText, onError, opts) or listen(lang, onText, onError).
     opts: {lang, interim, onInterim, onEnd}. A new listen replaces the
     old one — never two recognizers, never listening while speaking. */
  function listen(onText, onError, opts) {
    if (typeof onText === "string") { opts = { lang: onText }; onText = onError; onError = null; }
    opts = opts || {};
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return false;
    stopListening(); /* replace, never stack */
    if (window.EveVoice && EveVoice.stop) EveVoice.stop();
    pauseMedia();
    var gen = ++recGen, r = new SR(); rec = r;
    r.lang = opts.lang || "en-US"; r.interimResults = !!opts.interim; r.continuous = false;
    r.onresult = function (ev) {
      if (gen !== recGen) return;
      var interim = "", finalText = "";
      for (var i = ev.resultIndex || 0; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) finalText += ev.results[i][0].transcript;
        else interim += ev.results[i][0].transcript;
      }
      if (interim && opts.onInterim) opts.onInterim(interim);
      if (finalText && onText) onText(finalText);
    };
    r.onerror = function (e) { if (gen === recGen && onError) onError(e); };
    r.onend = function () { if (rec === r) rec = null; if (gen === recGen && opts.onEnd) opts.onEnd(); };
    try { r.start(); } catch (e) { rec = null; return false; }
    return true;
  }
  function stream(kind) {
    var isCam = kind === "camera";
    if (isCam ? camP : micP) return isCam ? camP : micP; /* reuse in-flight/live */
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error("mediaDevices unavailable"));
    var p = navigator.mediaDevices.getUserMedia(isCam ? { video: true, audio: false } : { audio: true, video: false })
      .then(function (s) { if (isCam) camS = s; else micS = s; return s; })
      .catch(function (e) { if (isCam) camP = null; else micP = null; throw e; });
    if (isCam) camP = p; else micP = p;
    return p;
  }
  function release(kind) {
    var s = kind === "camera" ? camS : micS;
    if (s) s.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
    if (kind === "camera") { camS = null; camP = null; } else { micS = null; micP = null; }
  }
  function stopAll() {
    stopListening();
    if (window.EveVoice && EveVoice.stop) EveVoice.stop();
    pauseMedia(); release("camera"); release("mic");
  }
  window.addEventListener("pagehide", stopAll);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { stopListening(); if (window.EveVoice && EveVoice.stop) EveVoice.stop(); }
  });
  window.ShipMedia = {
    speak: speak, listen: listen, stopListening: stopListening, stopAll: stopAll,
    camera: function () { return stream("camera"); },
    micStream: function () { return stream("mic"); },
    releaseCamera: function () { release("camera"); },
    releaseMic: function () { release("mic"); },
    state: function () { return { listening: !!rec, camera: !!camS, mic: !!micS, speaking: !!(window.EveVoice && EveVoice.speaking && EveVoice.speaking()) }; }
  };
})();
