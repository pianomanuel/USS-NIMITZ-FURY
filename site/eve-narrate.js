/* Eve Narrate — Listen Room, Dec 23 2026.
   Eve reads Robert's own words back slowly, paragraph by paragraph,
   one voice only through ShipMedia (single driver). Nothing is sent
   anywhere: text stays on this device, never stored, never uploaded.
   Private collection titles/media never load in this file. */
(function () {
  "use strict";
  var queue = [], idx = 0, timer = null, paused = false, onState = null;

  function chunk(text) {
    var paras = String(text || "").split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
    var out = [];
    paras.forEach(function (p) {
      while (p.length > 550) {
        var cut = p.lastIndexOf(". ", 550);
        if (cut < 200) cut = p.lastIndexOf(" ", 550);
        if (cut < 200) cut = 550;
        out.push(p.slice(0, cut + 1).trim());
        p = p.slice(cut + 1).trim();
      }
      if (p) out.push(p);
    });
    return out;
  }
  function state(s) { if (onState) onState(s, idx, queue.length); }
  function speaking() {
    if (window.EveVoice && EveVoice.speaking) return EveVoice.speaking();
    return ("speechSynthesis" in window) && (speechSynthesis.speaking || speechSynthesis.pending);
  }
  function speakCurrent() {
    if (idx >= queue.length) { stop(); state("done"); return; }
    state("reading");
    var ok = window.ShipMedia && ShipMedia.speak
      ? ShipMedia.speak(queue[idx], { rate: 0.88 })
      : (window.EveVoice && EveVoice.speak(queue[idx], { rate: 0.88 }));
    if (!ok) { state("unavailable"); return; }
    clearInterval(timer);
    var idle = 0;
    timer = setInterval(function () {
      if (paused) return;
      if (speaking()) { idle = 0; return; }
      /* two quiet checks = paragraph finished; breathe, then next */
      if (++idle < 2) return;
      clearInterval(timer);
      idx++;
      if (idx < queue.length) setTimeout(speakCurrent, 700);
      else { queue = []; idx = 0; state("done"); }
    }, 400);
  }
  function narrate(text, cb) {
    onState = cb || null;
    queue = chunk(text); idx = 0; paused = false;
    if (!queue.length) { state("empty"); return false; }
    speakCurrent();
    return true;
  }
  function pause() {
    if ("speechSynthesis" in window && speechSynthesis.speaking) {
      speechSynthesis.pause(); paused = true; state("paused"); return true;
    }
    return false;
  }
  function resume() {
    if ("speechSynthesis" in window && speechSynthesis.paused) {
      speechSynthesis.resume(); paused = false; state("reading"); return true;
    }
    return false;
  }
  function stop() {
    clearInterval(timer); queue = []; idx = 0; paused = false;
    if (window.ShipMedia && ShipMedia.stopAll) ShipMedia.stopAll();
    else if (window.EveVoice && EveVoice.stop) EveVoice.stop();
  }
  var api = { narrate: narrate, pause: pause, resume: resume, stop: stop, chunk: chunk,
              progress: function () { return { at: idx, of: queue.length, paused: paused }; } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.EveNarrate = api;
})();
