/* ship-template.js — master template footer + offline registration.
   Public-clean social links verified Dec 23 2026. No private content. */
(function(){"use strict";
var s=document.currentScript&&document.currentScript.src||"";var i=s.indexOf("ship-template.js");var BASE=i>=0?s.slice(0,i):"";
function footer(){
 if(document.querySelector(".ship-footer"))return;
 var f=document.createElement("footer");f.className="ship-footer";f.setAttribute("aria-label","Robert Manuel on social media");
 f.innerHTML="<p>Robert Manuel — Piano Manuel · USS-NIMITZ-FURY · Eve, lead AI person</p><p>"+
 '<a href="https://www.instagram.com/pianomanuel/" rel="me noopener">Instagram @pianomanuel</a> · '+
 '<a href="https://www.threads.net/@pianomanuel" rel="me noopener">Threads @pianomanuel</a> · '+
 '<a href="https://www.facebook.com/pianomanuel" rel="me noopener">Facebook pianomanuel</a> · '+
 '<a href="https://www.tiktok.com/@pianomanuel88" rel="me noopener">TikTok @pianomanuel88</a> · '+
 '<a href="https://soundcloud.com/pianomanuel" rel="me noopener">SoundCloud pianomanuel</a> · '+
 '<a href="https://www.linkedin.com/in/pianomanuel" rel="me noopener">LinkedIn pianomanuel</a></p>'+
 '<p><a href="'+BASE+'sites/agents/">500 Agents</a> · <a href="'+BASE+'sites/mind-map/">Mind Map</a> · <a href="'+BASE+'sites/commands-wiki/">Commands Wiki</a> · <a href="'+BASE+'sites/template/">Master Template</a> · <a href="'+BASE+'listen-room.html">Listen — gated door</a></p>'+
 "<p>© 2026 Joseph Robert Manuel IV</p>";
 (document.querySelector("main")||document.body).appendChild(f);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",footer);else footer();
if("serviceWorker" in navigator&&!/listen-room|room13/i.test(location.pathname)){
 window.addEventListener("load",function(){navigator.serviceWorker.register(BASE+"sw.js",{scope:BASE||"/"}).catch(function(){});});
}
window.ShipTemplate={base:BASE,rule:"Eve lead · D1 first · hybrid offline · Listen gated door only"};
})();
