/* No poppet, no persistence (Dec 21–22 2026, Robert's orders).
   The floating Eve dock popup is removed entirely; stored menu state
   is deleted on load and nothing is written back. What stays: on the
   Talk to Eve page
   Eve's spoken replies require the 18+ passcode gate first, and the
   Listen story buttons unlock-then-open instead of only scrolling. */
(function () {
  "use strict";
  try { localStorage.removeItem("uss.eve.v1"); } catch (e) {}
  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  function unlocked() {
    return !!(window.HARD_LOCK && HARD_LOCK.unlocked && HARD_LOCK.unlocked());
  }
  function stopAudio() {
    document.querySelectorAll("audio").forEach(function (a) { a.pause(); });
  }
  /* Talk to Eve: no spoken Eve reply before the gate opens. */
  function guardVoice() {
    if (page !== "chat.html" || !window.EveVoice || EveVoice.__gateGuarded) return;
    var orig = EveVoice.speak.bind(EveVoice);
    EveVoice.speak = function (text, opts) {
      if (!unlocked()) { if (window.HARD_LOCK) HARD_LOCK.require(); return; }
      stopAudio();
      return orig(text, opts);
    };
    EveVoice.__gateGuarded = true;
  }
  /* Listen: Story buttons open the gate first, then the story. */
  function openStory(id) {
    var s = document.getElementById(id);
    if (!unlocked()) { if (window.HARD_LOCK) HARD_LOCK.require(); return; }
    if (s) {
      var btn = s.querySelector("button");
      if (btn && /unlock to read/i.test(btn.textContent)) btn.click();
      s.scrollIntoView({ behavior: "smooth" });
    }
  }
  function wireListen() {
    var bar = document.getElementById("ttsFixBar");
    if (!bar || bar.__wired) return;
    bar.__wired = true;
    bar.querySelectorAll("button").forEach(function (b) {
      if (/^story 1$/i.test(b.textContent.trim())) {
        b.addEventListener("click", function () { openStory("privateStory"); }, true);
      }
      if (/^other story$/i.test(b.textContent.trim())) {
        b.addEventListener("click", function () { openStory("privateLongStory"); }, true);
      }
    });
  }
  document.addEventListener("hardlock-unlocked", function () {
    ["privateStory", "privateLongStory"].forEach(function (id) {
      var s = document.getElementById(id);
      if (!s) return;
      var btn = s.querySelector("button");
      if (btn && /unlock to read/i.test(btn.textContent)) btn.click();
    });
    wireListen();
  });
  function init() {
    guardVoice();
    wireListen();
    /* The non-useful poppet dock is gone (Dec 22 2026): remove any
       leftover node, create none, remember nothing. Eve lives on the
       Bridge and in Talk to Eve — not in a floating popup. */
    document.querySelectorAll(".eve-dock").forEach(function (n) { n.remove(); });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else { init(); }
})();
