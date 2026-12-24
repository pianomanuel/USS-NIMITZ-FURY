// 50 dynamic calming soundscapes — WebAudio generated, no files, Eve voice ducks mixer
(function(){
const NAMES=["Deep Space Hum","Soft Star Wind","Calm Nebula","Bridge Air","Gentle Orbit","Piano Room Air","Rain on Hull","Distant Choir Pad","Warm Engine","Night Watch","Slow Tide","Forest Dawn","River Stones","Fireplace Low","Cathedral Air","Organ Breath","Strings Far","Soft Bells","Wind Chimes","Ocean Night","Mountain Air","Desert Night","Snow Quiet","Garden Morning","Library Quiet","Train Far","Harbor Bells","Cricket Field","Frog Pond","Owl Night","Thunder Far","Waterfall Soft","Stream","Leaves","Sand Shore","Ice Lake","Cave Drip","Clock Room","Heartbeat Calm","Breath Guide","Theta Drone","Alpha Drone","Delta Drone","Gold Tone","Steel Tone","Memory Tone","Home Tone","Eve Tone","Captain Tone","Surrender Tone"];
let ctx,master,nodes={};
function ensure(){if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.7;master.connect(ctx.destination);}if(ctx.state==="suspended")ctx.resume();}
function noiseBuffer(){const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;d[i]=l*3;}return b;}
function start(i,vol){ensure();stop(i);const g=ctx.createGain();g.gain.value=vol;g.connect(master);let src;
 if(i%3===0){src=ctx.createBufferSource();src.buffer=noiseBuffer();src.loop=true;const f=ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=300+i*18;src.connect(f);f.connect(g);}
 else{src=ctx.createOscillator();src.type=i%3===1?"sine":"triangle";src.frequency.value=55*Math.pow(2,(i%12)/6);const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=.05+(i%7)*.02;lg.gain.value=vol*.4;lfo.connect(lg);lg.connect(g.gain);src.connect(g);lfo.start();src._lfo=lfo;}
 src.start();nodes[i]={src,g};}
function stop(i){if(nodes[i]){try{nodes[i].src.stop();if(nodes[i].src._lfo)nodes[i].src._lfo.stop();}catch(e){}delete nodes[i];}}
window.ShipSoundscapes={names:NAMES,
 mount(el){el.innerHTML=NAMES.map((n,i)=>`<div class="sound"><label>${i+1}. ${n}</label><input type="range" min="0" max="100" value="0" data-i="${i}" aria-label="${n} volume"><button data-t="${i}">Add</button></div>`).join("");
  el.querySelectorAll("button").forEach(b=>b.onclick=()=>{const i=+b.dataset.t,r=el.querySelector(`input[data-i="${i}"]`);
   if(nodes[i]){stop(i);b.textContent="Add";b.classList.remove("on");r.value=0;}
   else{if(+r.value===0)r.value=35;start(i,r.value/250);b.textContent="Subtract";b.classList.add("on");}});
  el.querySelectorAll("input").forEach(r=>r.oninput=()=>{const i=+r.dataset.i;if(nodes[i])nodes[i].g.gain.value=r.value/250;else if(+r.value>0){start(i,r.value/250);const b=el.querySelector(`button[data-t="${i}"]`);b.textContent="Subtract";b.classList.add("on");}});},
 master(v){ensure();master.gain.value=v;},
 duck(on){if(master)master.gain.value=on?.15:.7;},
 stopAll(){Object.keys(nodes).forEach(stop);document.querySelectorAll("#sounds button.on").forEach(b=>{b.textContent="Add";b.classList.remove("on");});}
};
})();
