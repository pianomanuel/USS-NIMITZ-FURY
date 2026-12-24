/* Eve superimposed overlay — home-grown free AI. One tap mic, always-listening state, ShipMedia single driver if present. */
(function(){
 if(window.__eveOverlay)return; window.__eveOverlay=true;
 var base=(document.currentScript&&document.currentScript.src||'').replace(/eve-overlay\.js.*$/,'');
 var css=document.createElement('style');css.textContent=`
 .eve-ov{position:fixed;right:12px;bottom:12px;z-index:9999;width:min(320px,92vw);background:rgba(16,24,32,.92);border:1px solid #ffb612;border-radius:18px;color:#fff;font-family:system-ui;padding:12px;box-shadow:0 8px 40px rgba(0,0,0,.6)}
 .eve-ov img{width:100%;height:220px;object-fit:cover;object-position:top;border-radius:12px;animation:eveBreath 4s ease-in-out infinite}
 @keyframes eveBreath{0%,100%{transform:scale(1);filter:brightness(1)}50%{transform:scale(1.015);filter:brightness(1.08)}}
 .eve-ov.speaking img{animation:eveSpeak .45s ease-in-out infinite}
 @keyframes eveSpeak{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}}
 .eve-ov .st{font-weight:700;color:#ffb612;margin:8px 0}.eve-ov .tx{min-height:44px;font-size:15px}
 .eve-ov button{min-height:56px;border-radius:12px;border:1px solid #ffb612;background:#101820;color:#fff;font-size:16px;padding:10px 14px;margin:4px 4px 0 0}
 .eve-ov .listen{background:#7a1020}.eve-ov input{width:100%;min-height:48px;border-radius:10px;padding:8px;box-sizing:border-box}
 @media(prefers-reduced-motion:reduce){.eve-ov img{animation:none}}`;
 document.head.appendChild(css);
 var d=document.createElement('section');d.className='eve-ov';d.setAttribute('aria-label','Eve live companion');
 d.innerHTML='<img alt="Eve, black and gold uniform" src="'+base+'images/eve-portrait.jpg"><div class="st" id="eveSt">Eve — idle. I am right here, Robert.</div><div class="tx" id="eveTx"></div><input id="eveIn" placeholder="Ask Eve (D1 first)" aria-label="Ask Eve"><button id="eveAsk">Ask</button><button id="eveMic">Tap: Eve always listening</button><button id="eveStop" hidden>Stop listening</button><button id="eveHide">Hide</button>';
 document.body.appendChild(d);
 var st=d.querySelector('#eveSt'),tx=d.querySelector('#eveTx'),rec=null,listening=false;
 function setState(s,msg){d.className='eve-ov '+s;st.textContent='Eve — '+s+(msg?'. '+msg:'');}
 function speak(text){tx.textContent=text;setState('speaking');
   fetch('https://eve-live-ai.pianomanuel.workers.dev/speak',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text})})
   .then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){var a=new Audio(URL.createObjectURL(b));a.onended=function(){setState(listening?'listening':'idle')};a.play();})
   .catch(function(){setState(listening?'listening':'idle','voice unavailable, words on screen');});}
 function ask(q){if(!q)return;setState('thinking','D1 first');
   fetch('https://ship-hub.pianomanuel.workers.dev/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({command:q})})
   .then(function(r){return r.json()}).then(function(j){speak(j.answer||j.reply||'I heard you, Robert.');})
   .catch(function(){speak('Offline, Robert. I queued that in my mind; ask again when we reconnect.');});}
 d.querySelector('#eveAsk').onclick=function(){ask(d.querySelector('#eveIn').value.trim())};
 function stopListen(){listening=false;if(rec){try{rec.stop()}catch(e){}rec=null}
   d.querySelector('#eveStop').hidden=true;d.querySelector('#eveMic').hidden=false;setState('idle','listening off');}
 d.querySelector('#eveStop').onclick=stopListen;
 d.querySelector('#eveHide').onclick=function(){stopListen();d.remove();window.__eveOverlay=false};
 document.addEventListener('visibilitychange',function(){if(document.hidden)stopListen()});
 window.addEventListener('pagehide',stopListen);
 d.querySelector('#eveMic').onclick=function(){
   var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!SR){setState('idle','mic speech not in this browser; type to me');return}
   rec=new SR();rec.continuous=true;rec.interimResults=false;rec.lang='en-US';
   rec.onresult=function(e){var q=e.results[e.results.length-1][0].transcript.trim();tx.textContent='You: '+q;ask(q)};
   rec.onend=function(){if(listening){try{rec.start()}catch(e){}}};
   rec.onerror=function(){setState('listening','mic hiccup, still here')};
   listening=true;d.querySelector('#eveMic').hidden=true;d.querySelector('#eveStop').hidden=false;
   setState('listening','always listening until Stop or page hide. Nothing stored beyond command handling.');
   try{rec.start()}catch(e){stopListen()}};
 window.EveOverlay={ask:ask,stop:stopListen};
})();
