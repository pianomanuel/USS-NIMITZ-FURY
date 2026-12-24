/* ==========================================================================
   journey.js — The Journey Deck (public, rated E)
   No model, no key, no network call. The recall prompts are facts
   already printed on the public Mission and Life Resume pages.
   Private stories, family details, and gated Listen stay off this file.
   ========================================================================== */
(function () {
  "use strict";

  /* Public recall only. Each pair is already on mission.html or
     resume.html. Nothing here is invented, and nothing private is
     listed. One memory at a time: ask, then show. */
  var MEMORIES = [
    ["Where were you born?", "Baltimore, October 6, 1966."],
    ["What are the two columns of a life?", "Music on one side, engineering on the other."],
    ["What is the ship's mission?", "Help people navigate life one memory, one relationship, and one day at a time."],
    ["What were the first signal systems?", "Morse code, teletype, and CB radio — Hilton Head, Sea Scout Ship 84."],
    ["Who stood up for you like a son?", "Lee Kjelson, University of Miami Singers."],
    ["What is the root of it all?", "The piano. Just a piano player."]
  ];

  var index = -1;
  var questionEl = document.getElementById("recallQ");
  var answerEl = document.getElementById("recallA");
  var saidEl = document.getElementById("journeySaid");
  var whoLine = document.getElementById("whoLine");

  /* Who-chooser: Me / Eve / the ship. Gold when ON. The line under
     the chips tells the visitor whose journey this step is. */
  var WHO = {
    me: "This step is yours. Walk it at your own pace.",
    eve: "Eve walks with you. She reminds; she does not rush.",
    ship: "The ship holds the record. One memory, one relationship, one day."
  };

  function setWho(id) {
    var chips = document.querySelectorAll("[data-who]");
    for (var i = 0; i < chips.length; i++) {
      var on = chips[i].getAttribute("data-who") === id;
      chips[i].classList.toggle("ship-who-chip--on", on);
      chips[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    if (whoLine) whoLine.textContent = WHO[id] || WHO.ship;
  }

  document.querySelectorAll("[data-who]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      setWho(chip.getAttribute("data-who"));
    });
  });

  function askMemory() {
    index = (index + 1) % MEMORIES.length;
    if (questionEl) questionEl.textContent = MEMORIES[index][0];
    if (answerEl) answerEl.textContent = "";
    if (saidEl) saidEl.textContent = "One memory. Take your time.";
  }

  function showAnswer() {
    /* Same order as the Mission page: Ask first, then Show.
       If nothing has been asked yet, do not skip ahead to the answer. */
    if (index < 0) {
      if (saidEl) saidEl.textContent = "Ask for one memory first.";
      return;
    }
    if (answerEl) answerEl.textContent = MEMORIES[index][1];
    if (saidEl) saidEl.textContent = "There it is. One memory at a time.";
  }

  /* Hear the mission. Uses EveVoice when that public helper is on the
     page; otherwise the browser's own speech. Tap only — no autoplay. */
  function speakMission() {
    var line = "The idea is that the mind is a starship. Its mission is to help people navigate life one memory, one relationship and one day at a time.";
    try {
      if (window.EveVoice && window.EveVoice.speak) window.EveVoice.speak(line, { rate: 0.85 });
      else { var u = new SpeechSynthesisUtterance(line); u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); }
      if (saidEl) saidEl.textContent = "The mission, spoken.";
    } catch (err) {
      if (saidEl) saidEl.textContent = "Speech is not available in this browser. The mission is written above.";
    }
  }

  var askBtn = document.getElementById("recallAsk");
  var showBtn = document.getElementById("recallShow");
  var speakBtn = document.getElementById("speakMission");
  if (askBtn) askBtn.addEventListener("click", askMemory);
  if (showBtn) showBtn.addEventListener("click", showAnswer);
  if (speakBtn) speakBtn.addEventListener("click", speakMission);

  /* Starfield: a quiet field of gold and ivory points, same idea as
     the Bridge canvas. Drawn once; no animation loop, so reduced
     motion needs no extra branch. */
  var canvas = document.getElementById("starfield");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    function paint() {
      var w = canvas.width = window.innerWidth;
      var h = canvas.height = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      for (var s = 0; s < 140; s++) {
        var x = (s * 173) % w;
        var y = (s * 271) % h;
        ctx.fillStyle = s % 3 === 0 ? "rgba(242,214,126,.7)" : "rgba(255,255,255,.45)";
        ctx.beginPath();
        ctx.arc(x, y, 1 + (s % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    paint();
    window.addEventListener("resize", paint);
  }

  setWho("ship");
})();
