/* ship-button.js — Add Button standard. Dec 23 2026.
   Usage: <a data-ship-button href="bridge.html">Bridge</a>
          <button data-ship-button="holo">Talk</button>
   Upgrades to 56px labelled target; never removes href/action. */
(function(){"use strict";
var BASE=(function(){var s=document.currentScript&&document.currentScript.src||"";
  var i=s.indexOf("ship-button.js");return i>=0?s.slice(0,i):"";})();
if(!document.querySelector('link[data-ship-button-css]')){
  var l=document.createElement("link");l.rel="stylesheet";
  l.href=BASE+"ship-button.css";l.setAttribute("data-ship-button-css","1");
  document.head.appendChild(l);}
function upgrade(el){
  var kind=el.getAttribute("data-ship-button")||"";
  el.classList.add("ship-button");
  if(kind==="ghost"||kind==="holo")el.classList.add(kind);
  if(!el.getAttribute("aria-label")&&!el.textContent.trim())
    el.setAttribute("aria-label","Ship button");}
function scan(root){(root||document).querySelectorAll("[data-ship-button]")
  .forEach(upgrade);}
window.ShipButton={upgrade:upgrade,scan:scan,
  add:function(parent,label,href,kind){
    var a=document.createElement("a");a.href=href;a.textContent=label;
    a.setAttribute("data-ship-button",kind||"");upgrade(a);
    parent.appendChild(a);return a;}};
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",function(){scan();});
else scan();
})();
