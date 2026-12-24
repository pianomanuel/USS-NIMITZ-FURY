/* Streamlined collapsible UI: remember open sections, expand/collapse all, filter.
   One section open at a time by default (accordion) so the page stays short on a phone.
   Gated/private links are never prefetched or auto-opened. */
(function(){
"use strict";
var KEY="uss.ui.open.v1";
function decks(){return Array.prototype.slice.call(document.querySelectorAll("details.deck"));}
function save(){try{localStorage.setItem(KEY,JSON.stringify(decks().filter(function(d){return d.open;}).map(function(d){return d.id;})));}catch(e){}}
function restore(){try{var open=JSON.parse(localStorage.getItem(KEY)||"[]");if(open.length){decks().forEach(function(d){d.open=open.indexOf(d.id)>=0;});}}catch(e){}}
document.addEventListener("DOMContentLoaded",function(){
  restore();
  decks().forEach(function(d){
    d.addEventListener("toggle",function(){
      if(d.open && document.body.dataset.accordion!=="off"){
        decks().forEach(function(o){if(o!==d)o.open=false;});
      }
      save();
    });
  });
  var ex=document.getElementById("expand-all"),co=document.getElementById("collapse-all"),q=document.getElementById("ui-filter");
  if(ex)ex.addEventListener("click",function(){document.body.dataset.accordion="off";decks().forEach(function(d){d.hidden=false;d.open=true;});save();});
  if(co)co.addEventListener("click",function(){decks().forEach(function(d){d.open=false;});save();});
  if(q)q.addEventListener("input",function(){
    var needle=q.value.trim().toLowerCase();
    decks().forEach(function(d){
      var hit=!needle||d.textContent.toLowerCase().indexOf(needle)>=0;
      d.hidden=!hit; if(hit&&needle)d.open=true;
    });
  });
});
window.ShipUI={expandAll:function(){decks().forEach(function(d){d.open=true;});},
               collapseAll:function(){decks().forEach(function(d){d.open=false;});}};
})();
