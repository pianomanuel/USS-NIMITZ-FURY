// Slim submenu accordion + button ripple. No private data, no gate change.
(function(){
  document.addEventListener('click',function(e){
    var el=e.target.closest('a.btn,button,.topmenu a,.grid a'); if(!el) return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var r=el.getBoundingClientRect(),s=document.createElement('span');s.className='ripple';
    var d=Math.max(r.width,r.height);s.style.width=s.style.height=d+'px';
    s.style.left=(e.clientX-r.left-d/2)+'px';s.style.top=(e.clientY-r.top-d/2)+'px';
    el.appendChild(s);setTimeout(function(){s.remove()},500);
  });
  document.querySelectorAll('details.submenu').forEach(function(d){
    d.addEventListener('toggle',function(){
      if(!d.open) return;
      document.querySelectorAll('details.submenu[open]').forEach(function(o){if(o!==d)o.open=false});
    });
  });
  function openHash(){
    if(!location.hash) return;
    var t=document.querySelector(location.hash); if(!t) return;
    var d=t.closest('details.submenu'); if(d){d.open=true;t.scrollIntoView({block:'start'})}
  }
  addEventListener('hashchange',openHash); openHash();
})();
