/* ship-hub.js — hybrid registration + offline command queue. Dec 23 2026.
   Registers the service worker (public shell only) and queues commands
   offline in localStorage, syncing to the D1 hub when back online.
   No passcode, no private content, no system voice. */
(function(){
"use strict";
var API="https://ship-hub.pianomanuel.workers.dev";
var KEY="ship-hub-command-queue";
function base(){var s=document.currentScript&&document.currentScript.src||"";var i=s.indexOf("ship-hub.js");return i>=0?s.slice(0,i):"/";}
if("serviceWorker" in navigator){
  window.addEventListener("load",function(){
    navigator.serviceWorker.register(base()+"sw.js",{scope:base()}).catch(function(){});
  });
}
function queue(){try{return JSON.parse(localStorage.getItem(KEY)||"[]");}catch(e){return[];}}
function save(q){try{localStorage.setItem(KEY,JSON.stringify(q.slice(-50)));}catch(e){}}
function queueCommand(command){
  var q=queue(); q.push({command:String(command).slice(0,800),ts:new Date().toISOString()}); save(q);
  return q.length;
}
function sync(){
  var q=queue(); if(!q.length||!navigator.onLine) return;
  var item=q[0];
  fetch(API+"/command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:item.command})})
    .then(function(r){ if(!r.ok) throw new Error("hub"); q.shift(); save(q); sync(); })
    .catch(function(){});
}
window.addEventListener("online",sync);
document.addEventListener("DOMContentLoaded",sync);
window.ShipHub={queueCommand:queueCommand,sync:sync,queued:function(){return queue().length;},api:API};
})();
