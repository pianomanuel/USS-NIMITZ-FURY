/* music-studio.js — Music Studio on the Library floor (public, E-rated).
   Robert, Dec 18 2026: add a Music Studio, Apple audio and video, and a
   way for the MacBook and iOS devices to connect to a main database.

   Apple audio and video here means the browser's own <audio> and <video>
   elements. Safari on Mac, iPhone, and iPad already plays MP3 and
   H.264/AAC MP4. Nothing autoplays: the visitor presses play. No paid
   media service, no Azure, no gated Listen tracks.

   Database connection: this page may read the public main catalog
   (metadata only) with a plain GET. That catalog is safe for every
   device. The private main database is not opened from this client.
   A live private connection still needs a server-side gate and
   credentials that must never ship in the repo or the browser. */
(function () {
  "use strict";

  /* Public catalog path, relative to this page at the site root. */
  var CATALOG_URL = "data/public-main-catalog.json";

  /* Read the visitor's device so the room can say whether this is a
     Mac, an iPhone, an iPad, or another browser. iPadOS often reports
     itself as Macintosh, so a touch-capable Mac UA counts as iPad. */
  function detectDevice(nav, win) {
    nav = nav || {};
    win = win || {};
    var ua = nav.userAgent || "";
    var touchPoints = nav.maxTouchPoints || 0;
    var iPhone = /iPhone|iPod/i.test(ua);
    var iPad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1);
    var mac = /Macintosh|Mac OS X/i.test(ua) && !iPad;
    var apple = iPhone || iPad || mac || /Safari/i.test(ua);
    return {
      iPhone: iPhone,
      iPad: iPad,
      mac: mac,
      apple: apple,
      label: iPhone ? "iPhone" : iPad ? "iPad" : mac ? "Mac" : "This browser"
    };
  }

  /* Safari on iPhone will not play video inline unless playsinline is
     set. Set the attributes again here in case a later edit drops them
     from the markup. Never call play() on load — autoplay is blocked
     and would surprise the visitor. */
  function prepareAppleMedia(audio, video) {
    if (audio) {
      audio.setAttribute("playsinline", "");
      audio.setAttribute("preload", "metadata");
      audio.controls = true;
    }
    if (video) {
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.setAttribute("preload", "metadata");
      video.controls = true;
    }
  }

  /* Show one line of status in the room. */
  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  /* Fill the public catalog list from the JSON the GET returned.
     Only titles and public hrefs are shown — no private rows. */
  function renderCatalog(data) {
    var list = document.getElementById("catalogList");
    if (!list) return;
    list.innerHTML = "";
    var studio = (data && data.studio) || {};
    var items = []
      .concat(studio.audio || [])
      .concat(studio.video || []);
    items.forEach(function (item) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = item.href;
      a.textContent = item.title + " — " + (item.note || item.type || "public media");
      li.appendChild(a);
      list.appendChild(li);
    });
    if (!items.length) {
      var empty = document.createElement("li");
      empty.textContent = "The public catalog loaded, and it has no studio media listed.";
      list.appendChild(empty);
    }
  }

  /* Each connect bumps this number. A slower older request must not
     overwrite a newer success or failure — the room connects on load,
     and the button can start a second fetch while the first is pending. */
  var catalogRequestId = 0;

  /* Connect this Mac or iOS device to the public main catalog.
     GET only. No password, no token, no private database. */
  function connectPublicCatalog(device) {
    catalogRequestId += 1;
    var requestId = catalogRequestId;
    setText("connectStatus", "Connecting " + device.label + " to the public main catalog…");
    return fetch(CATALOG_URL, { method: "GET", cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("catalog HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (requestId !== catalogRequestId) return data;
        if (!data || data.scope !== "public-metadata-only") {
          throw new Error("catalog scope is not public");
        }
        renderCatalog(data);
        setText(
          "connectStatus",
          device.label + " is connected to the public main catalog. Read-only, no credentials."
        );
        return data;
      })
      .catch(function (err) {
        if (requestId !== catalogRequestId) return;
        setText(
          "connectStatus",
          "Public catalog connection failed on " + device.label + ". " + (err && err.message ? err.message : "Try again.")
        );
      });
  }

  /* The private main database stays closed. This button never sends a
     credential and never asks the visitor to paste one. It only names
     what is still missing: a server-side gate. */
  function explainPrivateBlock() {
    setText(
      "privateStatus",
      "Private main database stays closed. A live connection needs a server-side gate and credentials that are not in this public site."
    );
  }


  /* 320 kbps MP3 + WAV master ship as .b64 (connector is text-only);
     decode to Blob URLs. MP3 is not lossless; WAV is the master. */
  function loadB64(url, type) {
    return fetch(url).then(function(r){ if(!r.ok) throw new Error(url+" "+r.status); return r.text(); })
      .then(function(t){ var bin=atob(t.trim()), buf=new Uint8Array(bin.length);
        for(var i=0;i<bin.length;i++) buf[i]=bin.charCodeAt(i);
        return URL.createObjectURL(new Blob([buf],{type:type})); });
  }
  function loadStudioAudio(audio) {
    loadB64("media/studio/studio-etude-320.mp3.b64","audio/mpeg").then(function(u){
      audio.src=u; setText("audioFormatStatus","MP3 320 kbps ready. WAV master below.");
    }).catch(function(e){ setText("audioFormatStatus","Audio load failed: "+e.message); });
    var wav=document.getElementById("downloadWav");
    if(wav) wav.addEventListener("click",function(){
      loadB64("media/studio/studio-etude.wav.b64","audio/wav").then(function(u){
        var a=document.createElement("a"); a.href=u; a.download="studio-etude.wav"; a.click();
      });
    });
  }
  function start() {
    var device = detectDevice(
      typeof navigator !== "undefined" ? navigator : {},
      typeof window !== "undefined" ? window : {}
    );
    var audio = document.getElementById("studioAudio");
    var video = document.getElementById("studioVideo");
    prepareAppleMedia(audio, video);
    if (audio) loadStudioAudio(audio);

    setText(
      "deviceStatus",
      "This visit looks like " + device.label + ". Apple audio and video use the standard players below."
    );

    var connectBtn = document.getElementById("connectPublic");
    if (connectBtn) {
      connectBtn.addEventListener("click", function () {
        connectPublicCatalog(device);
      });
    }

    var privateBtn = document.getElementById("connectPrivate");
    if (privateBtn) {
      privateBtn.addEventListener("click", explainPrivateBlock);
    }

    /* Mac and iOS can connect as soon as the room opens. Other browsers
       use the same public GET; the button still works for a retry. */
    connectPublicCatalog(device);
  }

  /* Exposed for a small local check, not for page visitors. */
  var api = {
    detectDevice: detectDevice,
    catalogUrl: CATALOG_URL
  };
  if (typeof window !== "undefined") window.MusicStudio = api;
  if (typeof document === "undefined") return;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
