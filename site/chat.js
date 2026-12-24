/* Eve chat online Dec 23 2026: D1 hub first, Workers AI online any input. Listen gated door only, no titles public. */
(function(){"use strict";var log=document.getElementById("chatLog"),form=document.getElementById("chatForm"),input=document.getElementById("chatInput");
if(!log||!form||!input)return;
function say(who,text,speak){var d=document.createElement("div");d.className="msg "+who;d.textContent=(who==="eve"?"Eve: ":"You: ")+text;log.appendChild(d);log.scrollTop=log.scrollHeight;
if(speak&&who==="eve"){var b=document.createElement("button");b.type="button";b.textContent="Hear Eve";b.style.cssText="min-height:56px;margin:.4rem 0;padding:.8rem 1.2rem;border-radius:12px;background:#ffb612;color:#101820;font-weight:700;border:0";
b.onclick=function(){if(window.EveVoice&&EveVoice.speak)EveVoice.speak(text);};log.appendChild(b);log.scrollTop=log.scrollHeight;}}
say("eve","Welcome aboard, Robert. I'm Eve, online and right here with you. Ask me anything.",false);
form.addEventListener("submit",function(e){e.preventDefault();var q=input.value.trim();if(!q)return;input.value="";say("you",q,false);
var ask=window.EveOnline?EveOnline.ask:function(q){return fetch("https://ship-hub.pianomanuel.workers.dev/command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:q})}).then(function(r){return r.json();}).then(function(d){return d.text;});};
ask(q).then(function(t){say("eve",t,true);}).catch(function(){say("eve","I'm here, Robert. The online link hiccuped — ask me again in a moment.",false);});});
})();
