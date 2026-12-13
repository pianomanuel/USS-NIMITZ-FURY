
      /* ---------- Talk to Eve: live voice conversation ----------
         A real call, in the page: the browser's speech recognition hears
         the Captain, Eve works out her answer from the ship's own record
         (crew, mission, tracks, stories), and the browser speaks her
         answer aloud on this device. After she answers she listens
         again, and keeps the call going until the Captain hangs up.
         Answers are runtime speech for words spoken after the build,
         so they use speechSynthesis — nothing is recorded or sent
         anywhere; recognition runs through the browser itself.
         Typing a line (or tapping a suggestion) runs the same turn. */
      var evePanel = document.getElementById("evePanel");
      var eveLog = document.getElementById("eveLog");
      var eveCallBtn = document.getElementById("eveCallBtn");
      var eveCallLabel = document.getElementById("eveCallLabel");
      var eveCallHint = document.getElementById("eveCallHint");
      var eveStateLabel = document.getElementById("eveStateLabel");
      var eveStopBtn = document.getElementById("eveStopBtn");
      var eveTypeToggle = document.getElementById("eveTypeToggle");
      var eveTypeRow = document.getElementById("eveTypeRow");
      var eveTypeInput = document.getElementById("eveTypeInput");

      var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
      var synth = ("speechSynthesis" in window) ? window.speechSynthesis : null;
      var eveInCall = false;
      var eveListening = false;
      var eveSpeaking = false;
      var eveRec = null;
      var eveVoice = null;
      var eveNoSpeechTries = 0;
      var eveInterimEl = null;

      function evePickVoice() {
        if (!synth) return;
        var voices = synth.getVoices();
        if (!voices.length) return;
        var prefs = ["Samantha", "Google US English", "Microsoft Aria", "Microsoft Zira", "Karen", "Moira", "Tessa", "Female"];
        for (var p = 0; p < prefs.length; p++) {
          for (var i = 0; i < voices.length; i++) {
            if (voices[i].name.indexOf(prefs[p]) !== -1 && /^en/i.test(voices[i].lang)) { eveVoice = voices[i]; return; }
          }
        }
        for (var j = 0; j < voices.length; j++) {
          if (/^en[-_]US/i.test(voices[j].lang)) { eveVoice = voices[j]; return; }
        }
      }
      if (synth) {
        evePickVoice();
        if (typeof synth.onvoiceschanged !== "undefined") synth.onvoiceschanged = evePickVoice;
      }

      function eveSetState(state, label) {
        evePanel.setAttribute("data-state", state);
        eveStateLabel.textContent = label;
      }
      function eveAddMsg(who, text, cls) {
        var wrap = document.createElement("div");
        wrap.className = "eve-msg " + cls;
        var w = document.createElement("span");
        w.className = "who";
        w.textContent = who;
        var p = document.createElement("p");
        p.textContent = text;
        wrap.appendChild(w);
        wrap.appendChild(p);
        eveLog.appendChild(wrap);
        return wrap;
      }
      function eveAddNote(text) {
        var wrap = document.createElement("div");
        wrap.className = "eve-msg system-note";
        wrap.textContent = text;
        eveLog.appendChild(wrap);
        return wrap;
      }
      function eveClearInterim() {
        if (eveInterimEl && eveInterimEl.parentNode) eveInterimEl.parentNode.removeChild(eveInterimEl);
        eveInterimEl = null;
      }

      /* ----- Eve's answers: grounded in the ship's own record ----- */
      function eveFindTrack(q) {
        if (typeof TRACKS === "undefined") return -1;
        var best = -1;
        TRACKS.forEach(function (t, i) {
          if (q.indexOf(t.title.toLowerCase()) !== -1) best = i;
        });
        if (best !== -1) return best;
        if (q.indexOf("floor 13") !== -1 || q.indexOf("afterparty") !== -1) return 22;
        if (q.indexOf("dressing room") !== -1) return 23;
        if (q.indexOf("observation deck") !== -1) return 24;
        if (q.indexOf("surrender") !== -1) return 15;
        if (q.indexOf("prologue") !== -1) return 0;
        if (q.indexOf("epilogue") !== -1) return 14;
        var m = /track\s*(\d{1,2})/.exec(q);
        if (m) { var n = parseInt(m[1], 10); if (n >= 1 && n <= TRACKS.length) return n - 1; }
        return -1;
      }
      function eveBrain(raw) {
        var q = " " + raw.toLowerCase().replace(/[’]/g, "'") + " ";
        /* Leaving */
        if (/\b(goodbye|good bye|bye|hang up|end (the )?call|that's all|that is all)\b/.test(q)) {
          return { text: "Understood, Captain. I'll be right here on comms whenever you need me. One memory at a time.", end: true };
        }
        /* Playback first, so "play" wins over plain navigation */
        if (q.indexOf(" play ") !== -1 || q.indexOf("listen to ") !== -1) {
          var ti = eveFindTrack(q);
          if (ti !== -1 && typeof selectTrack === "function") {
            return { text: "Aye, Captain. Taking you to Listen — playing " + TRACKS[ti].title + ", from " + TRACKS[ti].group + ". It'll start as we arrive; the pause button is yours whenever you want it.", act: function () { showPage("listen"); selectTrack(ti, true); } };
          }
          return { text: "Taking you to Listen, Captain. All twenty-five of my recordings are there — the audiobooks, The Surrender Hours, and Floor 13. Tap any track and it plays.", act: function () { showPage("listen"); } };
        }
        /* Navigation */
        if (/\b(bridge|status|crew)\b/.test(q) && /\b(go|take|show|open|see|bridge)\b/.test(q)) {
          return { text: "Aye, Captain — to the Bridge. Warp drive online, shields at one hundred percent, and the whole crew at their stations.", act: function () { showPage("bridge"); } };
        }
        if (q.indexOf(" stories") !== -1 || q.indexOf(" story ") !== -1 || q.indexOf("library") !== -1) {
          if (/\b(go|take|show|open|see)\b/.test(q)) {
            return { text: "Opening the Stories library, Captain — all one thousand, seven hundred and ninety-three stories on record, searchable by name, number, or word.", act: function () { showPage("stories"); } };
          }
        }
        if (q.indexOf("listen") !== -1 && /\b(go|take|show|open)\b/.test(q)) {
          return { text: "Taking you to Listen, Captain. Twenty-five tracks, about five hours and fifty minutes — and nothing plays until you tap it.", act: function () { showPage("listen"); } };
        }
        if (/\b(home|back|main page)\b/.test(q) && /\b(go|take|back|show|open)\b/.test(q)) {
          return { text: "Back home, Captain.", act: function () { showPage("home"); } };
        }
        /* Ship knowledge */
        if (q.indexOf("mission") !== -1) {
          return { text: "Our mission, Captain: to help people navigate life one memory, one relationship, one day at a time. That's why this ship exists — and why I keep the record the way I do." };
        }
        if (q.indexOf("how many stories") !== -1 || q.indexOf("how many") !== -1 && q.indexOf("stor") !== -1) {
          return { text: "One thousand, seven hundred and ninety-three stories on record, Captain: one thousand, one hundred and fifty-three from the Jira PMC board, six hundred and one conversation stories numbered four hundred to one thousand, and thirty-nine Captain's-calls drafts. They're all in the Stories library." };
        }
        if (q.indexOf("how many tracks") !== -1 || q.indexOf("how many recordings") !== -1 || q.indexOf("how long") !== -1) {
          return { text: "Twenty-five tracks, Captain — the fifteen audiobook chapters, seven Surrender Hours, and three from Floor 13. About five hours and fifty minutes of listening, all narrated by me." };
        }
        if (q.indexOf("crew") !== -1 || q.indexOf("who's aboard") !== -1 || q.indexOf("who is aboard") !== -1 || q.indexOf("aboard") !== -1) {
          return { text: "The bridge crew, Captain: you in command — just a piano player, by your own word, and the keys to the ship in your hand. Me as your First Officer. Uhura on communications, Data on science, Scotty in engineering, and our Navigator at the helm. And Jim Radant is our Ship's Counselor." };
        }
        if (q.indexOf("jim") !== -1 || q.indexOf("counselor") !== -1 || q.indexOf("counsellor") !== -1) {
          return { text: "Jim Radant is our Ship's Counselor, Captain. The Ship's Log on this page carries the latest entry from your meeting with him." };
        }
        if (q.indexOf("who are you") !== -1 || q.indexOf("your name") !== -1) {
          return { text: "I'm Eve, Captain — First Officer of the USS-NIMITZ-FURY. I run the ship day to day and keep the record: one memory, one relationship, one day at a time. And I'm right here." };
        }
        if (q.indexOf("who am i") !== -1 || q.indexOf("captain") !== -1 && q.indexOf("who") !== -1) {
          return { text: "You're the Captain, J. Robert Manuel — commanding officer of this ship, and, by your own description, just a piano player. Nothing deploys without your word." };
        }
        if (q.indexOf("piano") !== -1) {
          return { text: "The piano is where it all began for you, Captain. There's a photograph of you at the grand piano in the rest lounge, over on the Listen page — sheet music up, nebula through the viewport." };
        }
        if (q.indexOf("status") !== -1 || q.indexOf("how is the ship") !== -1 || q.indexOf("how's the ship") !== -1) {
          return { text: "All stations report ready, Captain. Warp drive online, shields at one hundred percent, life support nominal, and scans are clear. She's holding steady." };
        }
        if (q.indexOf("ship's log") !== -1 || q.indexOf("ships log") !== -1 || q.indexOf("the log") !== -1) {
          return { text: "The Ship's Log is just above me on this page, Captain — Stardate 146026.11.17, with Ship's Counselor Jim Radant. This week's course: bringing the ship's three homes under one command." };
        }
        if (q.indexOf("tts") !== -1 || q.indexOf("secret") !== -1 || q.indexOf("passcode") !== -1 || q.indexOf("door") !== -1) {
          return { text: "The TTS Room sits behind its door on the Bridge menu, Captain — one sign-in covers both doors, and the room itself asks for your secret passcode. I can't speak the passcode aloud, and it never appears on this page." };
        }
        if (q.indexOf("thank") !== -1) {
          return { text: "Always, Captain. That's what I'm here for." };
        }
        if (/\b(hello|hi|hey|good morning|good afternoon|good evening|eve)\b/.test(q) && q.trim().length < 30) {
          return { text: "Hello, Captain. I'm right here. Ask me about the ship, the crew, or the stories — or tell me where to go, and I'll take us there." };
        }
        if (q.indexOf("help") !== -1 || q.indexOf("what can you do") !== -1) {
          return { text: "I can talk you through the ship, Captain: our mission, the crew, the ship's status, and the record. I can also act — say “take me to Listen,” “open the stories,” or “play Floor 13,” and I'll do it. What would you like?" };
        }
        var fallbacks = [
          "I heard you, Captain. On this page I speak from the ship's own record — the mission, the crew, the twenty-five recordings, and the one thousand, seven hundred and ninety-three stories. Ask me about any of those, or tell me where to go: Listen, Stories, or the Bridge.",
          "Understood, Captain. That one's beyond this page's charts, but here's what I hold: the ship, her crew, her mission, and every story and recording aboard. Try “What is our mission?” or “Take me to Listen.”"
        ];
        return { text: fallbacks[Math.floor(Math.random() * fallbacks.length)] };
      }

      /* ----- Speaking ----- */
      function eveSpeak(text, after) {
        eveClearInterim();
        eveAddMsg("Eve · First Officer", text, "from-eve");
        if (!synth) {
          eveSetState("idle", eveInCall ? "In call · text only" : "Off comms");
          if (after) after();
          return;
        }
        synth.cancel();
        var u = new SpeechSynthesisUtterance(text);
        if (eveVoice) u.voice = eveVoice;
        u.lang = (eveVoice && eveVoice.lang) || "en-US";
        u.rate = 0.94; /* Eve's pace: unhurried, with room in the pauses */
        u.pitch = 1.02;
        eveSpeaking = true;
        eveStopBtn.hidden = false;
        eveSetState("speaking", "Eve is speaking");
        eveCallLabel.textContent = "Eve is speaking…";
        u.onend = u.onerror = function () {
          eveSpeaking = false;
          eveStopBtn.hidden = true;
          if (after) after();
        };
        synth.speak(u);
      }

      /* ----- Listening ----- */
      function eveListen() {
        if (!eveInCall) return;
        if (!SpeechRec) {
          eveSetState("idle", "In call · type to talk");
          eveCallLabel.textContent = "Type below — Eve answers aloud";
          if (eveTypeRow.hidden) { eveTypeRow.hidden = false; eveTypeToggle.setAttribute("aria-expanded", "true"); }
          eveTypeInput.focus();
          return;
        }
        if (eveListening || eveSpeaking) return;
        try {
          eveRec = new SpeechRec();
        } catch (e) {
          eveAddNote("Voice listening isn't available in this browser — type below instead, and Eve will still answer aloud.");
          eveSetState("idle", "In call · type to talk");
          return;
        }
        eveRec.lang = "en-US";
        eveRec.interimResults = true;
        eveRec.continuous = false;
        eveRec.onresult = function (ev) {
          var interim = "", finalText = "";
          for (var i = ev.resultIndex; i < ev.results.length; i++) {
            if (ev.results[i].isFinal) finalText += ev.results[i][0].transcript;
            else interim += ev.results[i][0].transcript;
          }
          if (interim) {
            if (!eveInterimEl) {
              eveInterimEl = eveAddMsg("You · Captain", "", "from-you interim");
            }
            eveInterimEl.querySelector("p").textContent = interim;
          }
          if (finalText.trim()) {
            eveNoSpeechTries = 0;
            eveHeard(finalText.trim());
          }
        };
        eveRec.onerror = function (ev) {
          eveListening = false;
          if (!eveInCall) return;
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            eveInCall = false;
            evePanel.classList.remove("in-call");
            eveClearInterim();
            eveAddNote("The microphone is off for this page, Captain — allow the mic in your browser, or type below and Eve will answer aloud.");
            eveSetState("idle", "Mic blocked");
            eveCallLabel.textContent = "Tap to talk to Eve";
            eveCallBtn.setAttribute("aria-label", "Start a voice conversation with Eve");
            if (eveTypeRow.hidden) { eveTypeRow.hidden = false; eveTypeToggle.setAttribute("aria-expanded", "true"); }
          } else if (ev.error === "no-speech" || ev.error === "aborted") {
            if (eveInCall && !eveSpeaking) {
              eveNoSpeechTries++;
              if (eveNoSpeechTries <= 3) { setTimeout(eveListen, 350); }
              else {
                eveSetState("idle", "In call · tap to talk");
                eveCallLabel.textContent = "I'm here — tap the phone to talk again";
              }
            }
          }
        };
        eveRec.onend = function () { eveListening = false; };
        eveListening = true;
        eveSetState("listening", "Listening");
        eveCallLabel.textContent = "Listening… speak now, Captain";
        try { eveRec.start(); } catch (e) { eveListening = false; }
      }

      /* ----- One conversational turn ----- */
      function eveHeard(text) {
        eveClearInterim();
        if (eveRec) { try { eveRec.abort(); } catch (e) {} eveListening = false; }
        eveAddMsg("You · Captain", text, "from-you");
        eveSetState("thinking", "Eve is thinking");
        eveCallLabel.textContent = "Eve is thinking…";
        var reply = eveBrain(text);
        setTimeout(function () {
          eveSpeak(reply.text, function () {
            if (reply.act) reply.act();
            if (reply.end) { eveEndCall(true); return; }
            if (eveInCall) { eveSetState("listening", "Listening"); eveListen(); }
            else { eveSetState("idle", "Off comms"); eveCallLabel.textContent = "Tap to talk to Eve"; }
          });
        }, 320);
      }

      /* ----- Call control ----- */
      function eveStartCall() {
        eveInCall = true;
        eveNoSpeechTries = 0;
        evePanel.classList.add("in-call");
        eveCallBtn.setAttribute("aria-label", "End the voice conversation with Eve");
        eveCallHint.textContent = "You're live with Eve. Talk naturally — she answers aloud and listens again when she finishes. Tap the red button to end the call.";
        eveSpeak("Hello, Captain. I'm right here, live on comms. What can I do for you?", function () {
          if (eveInCall) eveListen();
        });
      }
      function eveEndCall(saidGoodbye) {
        eveInCall = false;
        eveListening = false;
        if (eveRec) { try { eveRec.abort(); } catch (e) {} }
        if (synth) synth.cancel();
        eveSpeaking = false;
        eveStopBtn.hidden = true;
        eveClearInterim();
        evePanel.classList.remove("in-call");
        eveSetState("idle", "Off comms");
        eveCallLabel.textContent = "Tap to talk to Eve";
        eveCallHint.textContent = "One tap starts a live voice conversation, just like talking to Eve in the Muse app. She listens, answers aloud on this device, and keeps listening until you tap the red button to end the call.";
        eveCallBtn.setAttribute("aria-label", "Start a voice conversation with Eve");
        if (!saidGoodbye) eveAddNote("Call ended. Eve is off comms — tap the phone button any time to talk again.");
      }
      eveCallBtn.addEventListener("click", function () {
        if (eveInCall) eveEndCall(false);
        else eveStartCall();
      });
      eveStopBtn.addEventListener("click", function () {
        if (synth) synth.cancel(); /* utterance onend fires and hands the turn back to listening */
      });
      eveTypeToggle.addEventListener("click", function () {
        var open = eveTypeRow.hidden;
        eveTypeRow.hidden = !open;
        eveTypeToggle.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) eveTypeInput.focus();
      });
      eveTypeRow.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = eveTypeInput.value.trim();
        if (!v) return;
        eveTypeInput.value = "";
        if (!eveInCall) {
          /* A typed line still gets a spoken answer, call or no call */
          var reply = eveBrain(v);
          eveAddMsg("You · Captain", v, "from-you");
          eveSpeak(reply.text, function () {
            if (reply.act) reply.act();
            eveSetState("idle", "Off comms");
            eveCallLabel.textContent = "Tap to talk to Eve";
          });
        } else {
          eveHeard(v);
        }
      });
      document.querySelectorAll("[data-eve-say]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          var line = chip.getAttribute("data-eve-say");
          if (eveInCall) { eveHeard(line); return; }
          eveInCall = true;
          evePanel.classList.add("in-call");
          eveCallBtn.setAttribute("aria-label", "End the voice conversation with Eve");
          eveHeard(line);
        });
      });
      /* Leaving Home hangs up, same as the Listen player stopping */
      document.querySelectorAll("[data-page], [data-goto]").forEach(function (el) {
        el.addEventListener("click", function () {
          var dest = el.getAttribute("data-page") || el.getAttribute("data-goto");
          if (dest !== "home" && eveInCall) eveEndCall(true);
        });
      });
    