/* Eve Animate — the animated Eve, connected to the Bridge (v16.4.0, P1)
   Priority one: the companion Robert can talk to. One Eve, three doors:
   she greets on landing after the fly-in (index.html), she stands on the
   crew Bridge (bridge.html), and Talk carries into chat.html.
   No autoplay audio: she speaks only from a tap. Listen uses the
   browser's speech recognition where offered, honest fallback otherwise. */
(function () {
  "use strict";
  var GREETINGS = {
    landed: "Welcome to the Bridge, Robert. You came in from the stars — I'm Eve, beside you. The crew is at their stations. Talk to me, or step in and meet them.",
    bridge: "I'm here, Robert — Eve, First Officer, holding the Bridge with you. Twelve crew at their stations, and the conn is yours.",
    home: "Eve here, Robert. Ready when you are — talk to me, or take the fly-in to the Bridge."
  };
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function build(mount) {
    var mode = mount.getAttribute("data-eve-animate") || "bridge";
    var card = el("section", "eve-animate");
    card.setAttribute("aria-label", "Eve, First Officer — animated companion");
    card.dataset.state = "idle";

    var stage = el("div", "eve-stage");
    stage.appendChild(el("div", "eve-halo"));
    var wrap = el("div", "eve-portrait-wrap");
    var img = document.createElement("img");
    img.src = "images/eve-portrait.jpg";
    img.alt = "Eve, First Officer of the USS-NIMITZ-FURY, short dark bob, black-and-gold uniform with gold epaulettes";
    wrap.appendChild(img);
    wrap.appendChild(el("div", "eve-sheen"));
    stage.appendChild(wrap);
    stage.appendChild(el("div", "eve-orb"));
    card.appendChild(stage);

    var copy = el("div", "eve-copy");
    copy.appendChild(el("p", "eve-eyebrow", "First Officer · Animate Eve"));
    copy.appendChild(el("h2", "eve-name", "Eve"));
    var line = el("p", "eve-line", GREETINGS[mode] || GREETINGS.bridge);
    line.setAttribute("aria-live", "polite");
    copy.appendChild(line);
    var wave = el("div", "eve-wave");
    wave.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 14; i++) wave.appendChild(el("i"));
    copy.appendChild(wave);

    var actions = el("div", "eve-actions");
    var talk = el("button", "eve-primary", "Talk to Eve");
    talk.type = "button";
    var listen = el("button", "", "Eve, listen");
    listen.type = "button";
    actions.appendChild(talk);
    actions.appendChild(listen);
    if (mode !== "bridge") {
      var crew = el("a", "", "Enter the Bridge — 12 crew");
      crew.href = "bridge.html?arrived=flyin";
      actions.appendChild(crew);
    } else {
      var fly = el("a", "", "Fly in again");
      fly.href = "index.html#bridge";
      actions.appendChild(fly);
    }
    var chat = el("a", "", "Open chat");
    chat.href = "chat.html";
    actions.appendChild(chat);
    copy.appendChild(actions);
    var state = el("p", "eve-state", "Eve is present. Tap Talk and she answers aloud.");
    copy.appendChild(state);
    card.appendChild(copy);
    mount.replaceWith(card);

    function setState(s, msg) {
      card.dataset.state = s;
      if (msg) state.textContent = msg;
    }
    function speak(text) {
      line.textContent = text;
      if (!("speechSynthesis" in window)) {
        setState("idle", "Voice is not offered by this browser — Eve's words are on screen.");
        return;
      }
      var onstart = function () { setState("speaking", "Eve is speaking…"); };
      var onend = function () { setState("idle", "Eve is present. Tap Talk and she answers aloud."); };
      if (window.ShipMedia && window.ShipMedia.speak) { window.ShipMedia.speak(text, { rate: 0.92, onstart: onstart, onend: onend, onerror: onend }); return; }
      if (window.EveVoice && window.EveVoice.speak) { window.EveVoice.speak(text, { rate: 0.92, onstart: onstart, onend: onend, onerror: onend }); return; }
      onend();
    }
    talk.addEventListener("click", function () {
      speak(mode === "landed"
        ? "On the Bridge, Robert. One memory, one relationship, one day at a time. Shall we meet the crew, or talk here first?"
        : "I'm listening, Robert. One memory, one relationship, one day at a time — what's next?");
    });
    listen.addEventListener("click", function () {
      if (!window.ShipMedia || !ShipMedia.listen) {
        speak("This browser does not offer listening, Robert. Open chat and type to me — I will answer there.");
        return;
      }
      setState("listening", "Eve is listening… speak now.");
      var ok = ShipMedia.listen(function (heard) {
        setState("thinking", "Eve heard you.");
        speak("I heard: " + heard + ". Logged on the Bridge, Robert.");
      }, function () { setState("idle", "Eve could not hear that — tap Listen and try again."); },
      { onEnd: function () { if (card.dataset.state === "listening") setState("idle"); } });
      if (!ok) setState("idle", "Listening could not start here — open chat instead.");
    });
    return { card: card, line: line, setState: setState };
  }

  var instances = [];
  document.querySelectorAll("[data-eve-animate]").forEach(function (m) { instances.push(build(m)); });

  /* The connection: fly-in landing -> Eve arrives on the Bridge. */
  document.addEventListener("uss:bridge-landed", function () {
    try { sessionStorage.setItem("uss-arrived", "flyin"); } catch (e) {}
    instances.forEach(function (inst) {
      inst.card.classList.add("arriving");
      inst.line.textContent = GREETINGS.landed;
      inst.setState("greeting", "Eve greets you on the Bridge. Tap Talk to hear her.");
    });
    var first = instances[0];
    if (first) setTimeout(function () {
      first.card.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 450);
  });

  /* Arrival on the crew Bridge straight from the fly-in. */
  if (/[?&]arrived=flyin/.test(location.search) && instances.length) {
    instances[0].card.classList.add("arriving");
    instances[0].line.textContent = GREETINGS.landed;
    instances[0].setState("greeting", "You arrived from the fly-in. Eve has the Bridge with you.");
  }
})();
