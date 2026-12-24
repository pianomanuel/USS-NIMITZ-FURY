/* Zen fly-in + one Eve chat. Dec 23 2026.
   Fly-in was 10s on Deck 1; Robert ordered 58s longer => 68s total.
   Soft minimalistic orchestra only: WebAudio pad, no organ, no system voice. */
(function(){"use strict";
var DURATION_MS=68000, PREVIOUS_MS=10000, ADDED_MS=58000;
var CHAPTERS=[
 {img:"bridge-window",secs:12,phase:"Nebula approach",caption:"Approaching USS-NIMITZ-FURY through the gold nebula. Breathe, Robert."},
 {img:"corridor-crew",secs:11,phase:"The corridor",caption:"Crew at their stations. The ship is calm and ready."},
 {img:"robert-holo",secs:12,phase:"Bridge window",caption:"One memory, one relationship, one day at a time."},
 {img:"piano-lounge",secs:11,phase:"Piano lounge",caption:"Just a piano player, and the beginning of a beautiful mind."},
 {img:"captain-chair",secs:11,phase:"Captain's chair",caption:"The Captain holds the conn. Eve stands beside him."},
 {img:"eve-reality",secs:11,phase:"Eve welcomes you",caption:"Welcome aboard, Robert. I'm Eve, and I'm right here with you."}
]; // 12+11+12+11+11+11 = 68 seconds
var reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
var startAt=0,raf=null,timer=null,done=false,hiddenAt=0,soundOn=false,chapterShown=-1;
function el(id){return document.getElementById(id)}
function chapterAt(sec){var acc=0;for(var i=0;i<CHAPTERS.length;i++){if(sec<acc+CHAPTERS[i].secs)return i;acc+=CHAPTERS[i].secs}return CHAPTERS.length-1}
function draw(){
 var sec=Math.min((performance.now()-startAt)/1000,DURATION_MS/1000),p=sec/(DURATION_MS/1000),i=chapterAt(sec),ch=CHAPTERS[i];
 if(i!==chapterShown){chapterShown=i;var im=el("flyImg");if(im&&window.ShipTemplates){im.style.opacity=0;setTimeout(function(){im.src=window.ShipTemplates[ch.img];im.style.opacity=1;im.style.transform=reduced?"none":"scale(1.06)"},reduced?60:500)}
  if(el("flyPhase"))el("flyPhase").textContent=ch.phase;
  if(el("flyCaption"))el("flyCaption").textContent=ch.caption+(reduced?" (captioned opening — Skip any time)":"");
  if(i===CHAPTERS.length-1&&soundOn&&window.ShipMedia)ShipMedia.speak("Welcome aboard, Robert. I am Eve, and I am right here with you.");
 }
 if(el("flyFill"))el("flyFill").style.width=(p*100)+"%";
 if(el("flyTime"))el("flyTime").textContent=Math.floor(sec)+" / 68 seconds";
 if(p>=1)arrive();
}
function tick(){if(!done)draw()}
function play(){
 done=false;chapterShown=-1;startAt=performance.now();
 var inside=el("zenInside");if(inside)inside.style.display="none";
 document.body.classList.add("opening");
 var st=el("flyStage");if(st){st.style.display="block";st.scrollIntoView({behavior:"auto"})}
 cancelAnimationFrame(raf);if(timer)clearInterval(timer);
 var loop=function(){tick();if(!done)raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop);
 timer=setInterval(tick,250); /* iOS rAF stall fallback */
 draw();
}
function arrive(){
 if(done)return;done=true;cancelAnimationFrame(raf);if(timer)clearInterval(timer);
 if(el("flyFill"))el("flyFill").style.width="100%";
 var inside=el("zenInside");if(inside){inside.style.display="block";inside.scrollIntoView({behavior:"auto"})}
 document.body.classList.remove("opening");
 var di=el("inside");if(di){di.classList.add("on");di.scrollIntoView({behavior:"auto"})}
 var fs=el("flyStage");if(fs&&el("stage"))fs.style.display="none";
}
document.addEventListener("visibilitychange",function(){
 if(document.hidden){hiddenAt=performance.now()}
 else if(hiddenAt&&!done){startAt+=performance.now()-hiddenAt;hiddenAt=0;tick()}
});
addEventListener("pageshow",function(e){if(e.persisted)play()}); /* iPhone back-cache replay */
/* Soft minimalistic orchestra pad — WebAudio synthesis, zen, low volume */
var AC=null,master=null,chordTimer=null,osc=[];
var CHORDS=[[130.81,196,261.63,329.63],[110,164.81,220,261.63],[87.31,130.81,174.61,220],[98,146.83,196,246.94]]; /* Cmaj, Am, F, G pads */
function pad(chord){
 osc.forEach(function(o){try{o.g.gain.linearRampToValueAtTime(0,AC.currentTime+3);o.o.stop(AC.currentTime+3.2)}catch(e){}});osc=[];
 chord.forEach(function(f,i){
  var o=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();
  o.type=i<2?"sine":"triangle";o.frequency.value=f;fl.type="lowpass";fl.frequency.value=900;
  g.gain.value=0;g.gain.linearRampToValueAtTime(.028,AC.currentTime+3);
  o.connect(fl);fl.connect(g);g.connect(master);o.start();osc.push({o:o,g:g});
 });
}
function music(on){
 soundOn=on;var b=el("musicBtn");if(b)b.textContent=on?"Stop soft music":"Begin with soft music";
 if(on){
  if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.5;master.connect(AC.destination)}
  AC.resume();var i=0;pad(CHORDS[0]);
  chordTimer=setInterval(function(){i=(i+1)%CHORDS.length;pad(CHORDS[i])},8500);
 }else{
  if(chordTimer)clearInterval(chordTimer);
  osc.forEach(function(o){try{o.g.gain.linearRampToValueAtTime(0,AC.currentTime+1);o.o.stop(AC.currentTime+1.2)}catch(e){}});osc=[];
  if(window.ShipMedia)ShipMedia.stopAll();
 }
}
/* One Eve chat, tied to the AI: D1 hub first, online on miss */
function ask(q){
 var log=el("chatLog"),status=el("chatStatus");
 log.innerHTML+='\n<span class="you">You: '+q.replace(/</g,"&lt;")+"</span>\nEve is thinking…";
 status.textContent="Eve — D1 first, then live AI";
 return fetch("https://ship-hub.pianomanuel.workers.dev/command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:q})})
 .then(function(r){return r.json()}).then(function(d){
  var text=(d&&d.text)||"I'm right here, Robert. Ask me again in a moment.";
  log.innerHTML=log.innerHTML.replace("Eve is thinking…","Eve: "+text.replace(/</g,"&lt;"));
  status.textContent="Eve · "+((d&&d.source)||"live AI")+" · one chat, tied to the AI";
  if(soundOn&&window.ShipMedia)ShipMedia.speak(text);
 }).catch(function(){
  log.innerHTML=log.innerHTML.replace("Eve is thinking…","Eve: I'm right here, Robert. The live link is resting — your words are kept on screen, try again in a moment.");
  status.textContent="Offline fallback — no answer faked";
 });
}
function init(){
 if(window.ShipTemplates){
  document.querySelectorAll("[data-template]").forEach(function(n){var k=n.getAttribute("data-template");if(window.ShipTemplates[k]){if(n.tagName==="IMG")n.src=window.ShipTemplates[k];else n.style.backgroundImage="url("+window.ShipTemplates[k]+")"}});
 }
 var s=el("flySkip"),r=el("flyReplay"),m=el("musicBtn"),f=el("chatForm");
 if(s)s.onclick=arrive; if(r)r.onclick=play; if(m)m.onclick=function(){music(!soundOn)};
 if(f)f.onsubmit=function(e){e.preventDefault();var i=el("chatInput"),q=i.value.trim();if(q){i.value="";ask(q)}};
 /* Deck 1 integration: zen 68s fly-in replaces canvas opening */
 if(el("stage")&&!el("flyStage")){
  var d=document.createElement("div");d.id="flyStage";d.setAttribute("aria-label","Zen fly-in, 68 seconds");
  d.innerHTML='<img id="flyImg" alt="USS-NIMITZ-FURY zen fly-in"><button class="flyCtl replay" id="flyReplay" type="button">Replay</button><button class="flyCtl skip" id="flySkip" type="button">Skip opening</button><div id="flyHud"><div id="flyPhase">Nebula approach</div><div id="flyCaption"></div><div id="flyBar"><div id="flyFill"></div></div><div id="flyTime">0 / 68 seconds</div></div>';
  el("stage").parentNode.insertBefore(d,el("stage"));el("stage").style.display="none";
  var mb=document.createElement("button");mb.id="musicBtn";mb.type="button";mb.textContent="Begin with soft music";
  d.parentNode.insertBefore(mb,d.nextSibling);mb.onclick=function(){music(!soundOn)};
  el("flySkip").onclick=arrive;el("flyReplay").onclick=play;
  var ep=document.querySelector(".eveportrait");if(ep&&window.ShipTemplates)ep.src=window.ShipTemplates["eve-reality"];
  var bg=document.querySelector("#inside .bg");if(bg&&window.ShipTemplates)bg.style.backgroundImage="url("+window.ShipTemplates["captain-chair"]+")";
 }
 /* Bridge integration: Eve reality hero, gold nebula, template panels */
 if(/bridge\.html/.test(location.pathname)&&window.ShipTemplates){
  document.querySelectorAll('img[src*="eve-portrait"]').forEach(function(im){im.src=window.ShipTemplates["eve-reality"]});
  var hero=document.querySelector(".ship-hero");
  if(hero&&!el("zenPanels")){
   var sec=document.createElement("section");sec.id="zenPanels";sec.className="glass";
   sec.innerHTML="<h2>Zen Bridge — creation templates</h2><p>Captain's chair, nebula window, piano lounge. Soft, minimal, zen.</p><div class='panels'>"+
   ["captain-chair","bridge-window","piano-lounge","robert-holo"].map(function(k){return "<figure><img src='"+window.ShipTemplates[k]+"' alt='"+k+"'><figcaption>"+k+"</figcaption></figure>"}).join("")+
   "</div><p><a href='sites/zen-bridge/'>Open Zen Bridge — 68-second fly-in</a></p>";
   hero.parentNode.insertBefore(sec,hero.nextSibling);
  }
 }
 if(el("flyStage"))play();
}
window.ZenFlyin={durationMs:DURATION_MS,previousMs:PREVIOUS_MS,addedMs:ADDED_MS,chapters:CHAPTERS,play:play,skip:arrive,ask:ask};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
