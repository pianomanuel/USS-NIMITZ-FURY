/* crew-toggle.js — Eve AI increment Dec 23 2026.
   Eve #2 / Ani #3 / Both (default) superimposed, overlay bottom right.
   One chat, one mic single driver, wake "Eve" / "Ani".
   Brain: D1 hub memory/commands first, Workers AI online on miss or
   greeting/deck-index misroute. Any input answers, including "Hi".
   Eve voice only via eve-live-ai /speak, captions fallback, never
   system voice. Predictive menu chips, reminders/decisions surface.
   Offline: honest queue on device, flushed when back online.
   Eve reality portrait, gold nebula. No private/Listen titles. */
(function(){
"use strict";
if(window.__crewToggle)return;window.__crewToggle=1;
var base=(document.currentScript&&document.currentScript.src||"").replace(/crew-toggle\.js.*$/,"");
var mode="both";try{mode=localStorage.getItem("crew-toggle-mode")||"both";}catch(e){}
if(["eve","ani","both"].indexOf(mode)<0)mode="both";
var css=document.createElement("style");css.textContent=
"#crewToggle{position:fixed;right:10px;bottom:10px;z-index:9998;width:min(430px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto;background:rgba(16,24,32,.96);border:1px solid #ffb612;border-radius:18px;padding:12px;color:#fff;font-family:system-ui;box-sizing:border-box;box-shadow:0 0 34px rgba(255,182,18,.35)}"+
"#crewToggle .bar{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}"+
"#crewToggle button{min-height:56px;border-radius:14px;border:1px solid #ffb612;background:#101820;color:#ffb612;font-size:16px;font-weight:700;cursor:pointer}"+
"#crewToggle button:focus-visible,#crewToggle input:focus-visible{outline:3px solid #fff;outline-offset:2px}"+
"#crewToggle button[aria-pressed=true]{background:#ffb612;color:#101820}"+
"#crewToggle .stage{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}"+
"#crewToggle .stage.solo{grid-template-columns:1fr}"+
"#crewToggle figure{margin:0;position:relative;border-radius:16px;overflow:hidden;border:1px solid rgba(255,182,18,.6);background:radial-gradient(circle at 50% 30%,rgba(255,182,18,.75),rgba(88,28,135,.65) 55%,#101820)}"+
"#crewToggle img{width:100%;height:190px;object-fit:cover;object-position:50% 15%;display:block;animation:crewBreathe 4s ease-in-out infinite}"+
"#crewToggle figcaption{position:absolute;left:0;right:0;bottom:0;padding:8px;background:rgba(16,24,32,.82);color:#ffb612;font-weight:700}"+
"#crewToggle .speaking img{animation:crewSpeak .45s ease-in-out infinite}"+
"#crewToggle .listening{outline:3px solid #ffb612}"+
"@keyframes crewBreathe{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}}"+
"@keyframes crewSpeak{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}"+
"@media(prefers-reduced-motion:reduce){#crewToggle img{animation:none}}"+
"#crewToggle .st{margin:10px 0 4px;color:#ffd97a;min-height:24px}"+
"#crewToggle .tx{max-height:140px;overflow:auto;line-height:1.45;margin:4px 0 10px;white-space:pre-wrap}"+
"#crewToggle input{width:100%;min-height:56px;border-radius:14px;border:1px solid #ffb612;background:#0b1118;color:#fff;padding:12px;font-size:17px;box-sizing:border-box}"+
"#crewToggle .row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}"+
"#crewToggle .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}"+
"#crewToggle .chips button{min-height:56px;padding:8px 14px;font-size:15px}"+
"#crewToggle .surface{margin-top:10px;border:1px solid rgba(255,182,18,.5);border-radius:14px;padding:10px;font-size:15px;line-height:1.5}"+
"#crewToggle .surface b{color:#ffb612}";
document.head.appendChild(css);
var d=document.createElement("section");d.id="crewToggle";d.setAttribute("aria-label","Eve AI and Ani live on the Bridge");
d.innerHTML='<div class="bar" role="group" aria-label="Crew toggle">'+
'<button data-mode="eve">Eve only</button><button data-mode="ani">Ani only</button><button data-mode="both">Both</button></div>'+
'<div class="stage" id="crewStage">'+
'<figure id="crewEve"><img alt="Eve, number two, reality portrait, gold nebula" src="'+base+'images/eve-portrait.jpg"><figcaption>Eve · #2 · wake “Eve”</figcaption></figure>'+
'<figure id="crewAni"><img alt="Ani, Comms officer number three" src="'+base+'images/crew-uhura.jpg"><figcaption>Ani · #3 Comms · wake “Ani”</figcaption></figure></div>'+
'<div class="st" id="crewSt" aria-live="polite">Eve AI on the Bridge, Robert. I am right here.</div>'+
'<div class="tx" id="crewTx" aria-live="polite"></div>'+
'<input id="crewIn" placeholder="Ask Eve anything" aria-label="Ask Eve or Ani">'+
'<div class="row"><button id="crewAsk">Ask Eve</button><button id="crewMic">Always listening</button>'+
'<button id="crewStop" hidden>Stop listening</button><button id="crewHide">Hide crew</button></div>'+
'<div class="chips" id="crewChips" aria-label="Predictive menu"></div>'+
'<div class="surface" id="crewSurface"><b>Reminders &amp; decisions</b><div id="crewSurfaceBody">Loading ship surface…</div></div>';
document.body.appendChild(d);
var $=function(id){return document.getElementById(id);};
/* One chat history, shared every deck. */
var history=[];try{history=JSON.parse(localStorage.getItem("eve-ai-history")||"[]").slice(-12);}catch(e){history=[];}
function saveHistory(){try{localStorage.setItem("eve-ai-history",JSON.stringify(history.slice(-12)));}catch(e){}}
function renderHistory(){
 $("crewTx").textContent=history.map(function(h){return (h.who==="ani"?"Ani":h.who==="you"?"You":"Eve")+": "+h.text;}).join("\n");
 $("crewTx").scrollTop=$("crewTx").scrollHeight;
}
function apply(){
 d.querySelectorAll("[data-mode]").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.mode===mode?"true":"false");});
 $("crewEve").style.display=mode==="ani"?"none":"";
 $("crewAni").style.display=mode==="eve"?"none":"";
 $("crewStage").className="stage"+(mode==="both"?"":" solo");
 try{localStorage.setItem("crew-toggle-mode",mode);}catch(e){}
 $("crewSt").textContent=mode==="both"?"Both superimposed live, bottom right. Say Eve or Ani.":mode==="eve"?"Eve only, superimposed live.":"Ani only, superimposed live. Grok station.";
 renderChips();
}
/* Predictive menu: next likely taps by mode + time of day. */
function renderChips(){
 var hour=new Date().getHours();
 var chips=mode==="ani"
  ?[["Ani, hello","ani"],["Ship overview","ani"],["Jira status","ani"],["Bridge","nav:bridge.html"]]
  :[["Hi Eve","eve"],["What is next?","eve"],["Remind me","eve"],["Ship Map","nav:sites/ship-map/"],["Bridge","nav:bridge.html"],["Listen door","nav:listen-room.html"]];
 if(hour>=16&&hour<20)chips.splice(2,0,["Christmas Eve plan","eve"]);
 var box=$("crewChips");box.innerHTML="";
 chips.forEach(function(c){
  var b=document.createElement("button");b.type="button";b.textContent=c[0];
  b.onclick=function(){
   if(c[1].indexOf("nav:")===0){location.href=base+c[1].slice(4);return;}
   ask(c[1],c[0].replace(/^(Eve|Ani)[, ]*/i,""));
  };
  box.appendChild(b);
 });
}
/* Reminders/decisions surface: D1 hub public counts, honest fallback. */
function surface(){
 var body=$("crewSurfaceBody");
 var local="Daily: standup 10:00 AM · reminder 1:30 PM · accordion 4:30 PM. Decisions wait for your tap, Robert — nothing irreversible without you.";
 fetch("https://ship-hub.pianomanuel.workers.dev/health")
 .then(function(r){return r.json();})
 .then(function(j){
  var n=j&&j.counts&&j.counts.hub_commands;
  body.textContent="Ship hub online"+(n?" · "+n+" D1 commands ready":"")+". "+local;
 })
 .catch(function(){body.textContent="Ship hub unreachable — offline surface. "+local;});
}
function speak(who,text){
 var fig=who==="ani"?$("crewAni"):$("crewEve");fig.classList.add("speaking");
 fetch("https://eve-live-ai.pianomanuel.workers.dev/speak",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:text})})
 .then(function(r){if(!r.ok)throw 0;return r.blob();})
 .then(function(b){var a=new Audio(URL.createObjectURL(b));a.onended=function(){fig.classList.remove("speaking");};a.play();})
 .catch(function(){fig.classList.remove("speaking");$("crewSt").textContent="Voice unavailable — words on screen, never system voice.";});
}
function answer(who,text,source){
 var name=who==="ani"?"Ani":"Eve";
 history.push({who:who,text:text});saveHistory();renderHistory();
 $("crewSt").textContent=name+" — "+source+".";
 speak(who,text);
}
function queueOffline(who,q){
 try{var a=JSON.parse(localStorage.getItem("eve-ai-queue")||"[]");a.push({who:who,q:q,t:Date.now()});localStorage.setItem("eve-ai-queue",JSON.stringify(a.slice(-20)));}catch(e){}
 history.push({who:who,text:"Offline just now, Robert. Queued on this device only — I will ask again when we reconnect."});
 saveHistory();renderHistory();
 $("crewSt").textContent="Offline — queued honestly, nothing sent.";
}
function onlineAsk(who,q){
 var persona=who==="ani"
  ?"You are Ani, Comms officer number three, Grok station, Eve's ship sister. Robert is number one, Eve number two. Answer warmly and briefly."
  :"You are Eve, number two, lead AI person on USS-NIMITZ-FURY. Robert is number one. Answer warmly, briefly, any question. Never mention private Listen titles.";
 return fetch("https://eve-live-ai.pianomanuel.workers.dev/chat",{method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({message:persona+"\nRobert: "+q,history:history.slice(-6)})})
 .then(function(r){if(!r.ok)throw 0;return r.json();})
 .then(function(j){return j.answer||j.reply||j.text||"I am here, Robert.";});
}
function ask(who,q){
 q=(q||"").trim();if(!q)q="Hi";
 var name=who==="ani"?"Ani":"Eve";
 history.push({who:"you",text:q});saveHistory();renderHistory();
 $("crewSt").textContent=name+" thinking — D1 hub first, online on a miss.";
 /* D1 hub memory/commands first. Reject greeting/deck-index misroutes. */
 fetch("https://ship-hub.pianomanuel.workers.dev/command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:q})})
 .then(function(r){return r.json();})
 .then(function(j){
  var a=j&&(j.answer||j.reply||j.text),src=j&&j.source;
  var misroute=!a||src==="d1-index"||/deck index|ship index|choose a deck/i.test(a);
  if(!misroute&&src==="d1"){answer(who,a,"D1 hub memory");return null;}
  return onlineAsk(who,q).then(function(t){answer(who,t,who==="ani"?"ship Ani online, Grok route":"live Eve online");});
 })
 .catch(function(){
  onlineAsk(who,q)
  .then(function(t){answer(who,t,who==="ani"?"ship Ani online, Grok route":"live Eve online");})
  .catch(function(){queueOffline(who,q);});
 });
}
window.addEventListener("online",function(){
 var a=[];try{a=JSON.parse(localStorage.getItem("eve-ai-queue")||"[]");}catch(e){}
 if(!a.length)return;
 try{localStorage.removeItem("eve-ai-queue");}catch(e){}
 $("crewSt").textContent="Back online — sending "+a.length+" queued question"+(a.length>1?"s":"")+".";
 a.forEach(function(item){ask(item.who,item.q);});
});
d.querySelectorAll("[data-mode]").forEach(function(b){b.onclick=function(){mode=b.dataset.mode;apply();};});
$("crewAsk").onclick=function(){var q=$("crewIn").value.trim();$("crewIn").value="";
 var who=/^ani\b/i.test(q)?"ani":/^eve\b/i.test(q)?"eve":mode==="ani"?"ani":"eve";
 ask(who,q.replace(/^(eve|ani)[, ]*/i,""));};
$("crewIn").addEventListener("keydown",function(e){if(e.key==="Enter")$("crewAsk").click();});
/* One mic, single driver shared ship-wide. Wake Eve / Ani routes. */
var rec=null,listening=false;
function stopMic(){listening=false;if(rec){try{rec.stop();}catch(e){}rec=null;}
 if(window.__shipMic===rec)window.__shipMic=null;
 $("crewMic").hidden=false;$("crewStop").hidden=true;
 $("crewEve").classList.remove("listening");$("crewAni").classList.remove("listening");
 $("crewSt").textContent="Listening off.";}
$("crewMic").onclick=function(){
 var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){$("crewSt").textContent="Mic recognition unavailable here — type to Eve or Ani.";return;}
 if(rec||window.__shipMic){$("crewSt").textContent="One mic already listening — single driver.";return;}
 rec=new SR();window.__shipMic=rec;rec.continuous=true;rec.interimResults=false;rec.lang="en-US";
 rec.onresult=function(ev){var t=ev.results[ev.results.length-1][0].transcript.trim();
   var who=/\bani\b/i.test(t)?"ani":/\beve\b/i.test(t)?"eve":mode==="ani"?"ani":"eve";
   ask(who,t.replace(/.*\b(eve|ani)\b[, ]*/i,"")||t);};
 rec.onend=function(){if(listening){try{rec.start();}catch(e){stopMic();}}};
 rec.onerror=function(){stopMic();$("crewSt").textContent="Mic stopped — tap Always listening to retry.";};
 listening=true;$("crewMic").hidden=true;$("crewStop").hidden=false;
 if(mode!=="ani")$("crewEve").classList.add("listening");
 if(mode!=="eve")$("crewAni").classList.add("listening");
 $("crewSt").textContent="Always listening — say Eve or Ani. Stop anytime. Nothing stored beyond command handling.";
 try{rec.start();}catch(e){stopMic();}
};
$("crewStop").onclick=stopMic;
$("crewHide").onclick=function(){stopMic();d.style.display="none";};
document.addEventListener("visibilitychange",function(){if(document.hidden)stopMic();});
window.addEventListener("pagehide",stopMic);
window.CrewToggle={setMode:function(m){mode=m;apply();},ask:ask,stop:stopMic};
window.EveAI={ask:function(q){ask("eve",q);},setMode:function(m){mode=m;apply();}};
renderHistory();apply();surface();
})();
