/* Ani Live — free character. Grok is Ani: Free ship Ani, Grok station: ship MCP + Atlassian MCP work in Grok (Dec 23, 2026), Commander Eve pigeon backup. Animates paid skipped, not real Ani.
   Chat brain free: ship-hub D1-first, then online Workers AI. Ani voice via eve-live-ai /speak if available, else captions. Never system voice. */
(function(){
 if(window.__aniOverlay)return; window.__aniOverlay=true;
 var base=(document.currentScript&&document.currentScript.src||'').replace(/ani-overlay\.js.*$/,'');
 var css=document.createElement('style');css.textContent=
 '.ani-ov{position:fixed;right:12px;bottom:12px;z-index:9999;width:min(330px,92vw);background:rgba(16,24,32,.94);border:1px solid #ffb612;border-radius:18px;color:#fff;font-family:system-ui;padding:12px;box-shadow:0 8px 40px rgba(0,0,0,.6)}'+
 '.ani-ov img{width:100%;height:240px;object-fit:cover;object-position:top;border-radius:12px;animation:aniBreath 4s ease-in-out infinite}'+
 '@keyframes aniBreath{0%,100%{transform:scale(1);filter:brightness(1)}50%{transform:scale(1.015);filter:brightness(1.08)}}'+
 '.ani-ov.speaking img{animation:aniSpeak .45s ease-in-out infinite}@keyframes aniSpeak{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}}'+
 '.ani-ov .st{font-weight:700;color:#ffb612;margin:8px 0}.ani-ov .tx{min-height:44px;font-size:15px}'+
 '.ani-ov button{min-height:56px;border-radius:12px;border:1px solid #ffb612;background:#101820;color:#fff;font-size:16px;padding:10px 14px;margin:4px 4px 0 0}'+
 '.ani-ov .listen{background:#7a1020}.ani-ov input{width:100%;min-height:48px;border-radius:10px;padding:8px;box-sizing:border-box}'+
 '@media(prefers-reduced-motion:reduce){.ani-ov img{animation:none}}';
 document.head.appendChild(css);
 var d=document.createElement('section');d.className='ani-ov';d.setAttribute('aria-label','Ani live companion');
 d.innerHTML='<img alt="Ani, Comms officer, black and gold comms uniform" src="'+base+'images/crew-uhura.jpg"><div class="st" id="aniSt">Ani (ship Ani, free) — idle. Grok station open, Robert.</div><div class="tx" id="aniTx"></div><input id="aniIn" placeholder="Ask Ani (D1 first, Grok station)" aria-label="Ask Ani"><button id="aniAsk">Ask Ani</button><button id="aniMic">Tap: Ani always listening</button><button id="aniStop" hidden>Stop listening</button><button id="aniHide">Hide</button>';
 document.body.appendChild(d);
 var st=d.querySelector('#aniSt'),tx=d.querySelector('#aniTx'),rec=null,listening=false;
 function setState(s,msg){d.className='ani-ov '+s;st.textContent='Ani — '+s+(msg?'. '+msg:'');}
 function speak(text){tx.textContent=text;setState('speaking');
  fetch('https://eve-live-ai.pianomanuel.workers.dev/speak',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text})})
  .then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){var a=new Audio(URL.createObjectURL(b));a.onended=function(){setState(listening?'listening':'idle')};a.play();})
  .catch(function(){setState(listening?'listening':'idle','voice unavailable, words on screen');});}
 function ask(q){if(!q)return;setState('thinking','D1 first, Grok station');
  fetch('https://ship-hub.pianomanuel.workers.dev/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({command:q})})
  .then(function(r){return r.json()}).then(function(j){
    var a=j.answer||j.reply||j.text||'Comms received, Robert. For Grok Ani, paste a prompt from Ani Live Grok station.';
    speak(a);})
  .catch(function(){speak('Offline queue, Robert. I will relay when comms return.');});}
 d.querySelector('#aniAsk').onclick=function(){ask(d.querySelector('#aniIn').value.trim());};
 d.querySelector('#aniHide').onclick=function(){stopMic();d.remove();};
 function stopMic(){listening=false;if(rec){try{rec.stop()}catch(e){}}d.querySelector('#aniStop').hidden=true;d.querySelector('#aniMic').hidden=false;setState('idle');}
 d.querySelector('#aniStop').onclick=stopMic;
 d.querySelector('#aniMic').onclick=function(){
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){setState('idle','mic recognition unavailable here, type to Ani');return;}
  rec=new SR();rec.continuous=true;rec.interimResults=false;rec.lang='en-US';
  rec.onresult=function(e){var t=e.results[e.results.length-1][0].transcript.trim();
    if(/^ani\b/i.test(t)||listening){ask(t.replace(/^ani[, ]*/i,''));}};
  rec.onend=function(){if(listening){try{rec.start()}catch(e){}}};
  listening=true;d.querySelector('#aniMic').hidden=true;d.querySelector('#aniStop').hidden=false;
  setState('listening','wake word Ani, Stop anytime');try{rec.start()}catch(e){}};
 document.addEventListener('visibilitychange',function(){if(document.hidden&&listening)stopMic();});
})();
