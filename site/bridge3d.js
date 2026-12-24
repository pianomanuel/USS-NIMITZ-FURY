// Full 3D Bridge canvas — drag rotate, stars, carrier deck, consoles, Eve seat
(function(){const c=document.getElementById("bridge3d");if(!c)return;const x=c.getContext("2d");
let W,H,rot=.6,tilt=.45,drag=null;const stars=Array.from({length:260},()=>({a:Math.random()*6.28,r:120+Math.random()*420,z:Math.random()}));
function size(){W=c.width=c.clientWidth*devicePixelRatio;H=c.height=360*devicePixelRatio;}size();addEventListener("resize",size);
c.addEventListener("pointerdown",e=>drag=[e.clientX,e.clientY]);addEventListener("pointerup",()=>drag=null);
c.addEventListener("pointermove",e=>{if(!drag)return;rot+=(e.clientX-drag[0])*.008;tilt=Math.max(.1,Math.min(1.1,tilt+(e.clientY-drag[1])*.005));drag=[e.clientX,e.clientY];});
function P(px,py,pz){const ca=Math.cos(rot),sa=Math.sin(rot);let X=px*ca-pz*sa,Z=px*sa+pz*ca,Y=py*Math.cos(tilt)-Z*Math.sin(tilt);const s=520/(520+Z+220);return[W/2+X*s*devicePixelRatio,H*.62+Y*s*devicePixelRatio,s];}
function poly(pts,fill,stroke){x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();if(fill){x.fillStyle=fill;x.fill();}if(stroke){x.strokeStyle=stroke;x.stroke();}}
function box(cx,cy,cz,w,h,d,fill){const v=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(a=>P(cx+a[0]*w/2,cy+a[1]*h/2,cz+a[2]*d/2));
 [[0,1,2,3],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[0,3,7,4]].forEach(f=>poly(f.map(i=>v[i]),fill,"#ffb612"));}
function draw(t){x.fillStyle="#05070a";x.fillRect(0,0,W,H);
 stars.forEach(s=>{const px=W/2+Math.cos(s.a+rot*.2)*s.r*devicePixelRatio,py=H/2+Math.sin(s.a)*s.r*.45*devicePixelRatio;x.fillStyle=`rgba(255,214,110,${.3+s.z*.7})`;x.fillRect(px,py,2,2);});
 // viewscreen + deck + consoles + chair
 poly([P(-260,-190,-160),P(260,-190,-160),P(300,40,-160),P(-300,40,-160)],"rgba(0,48,135,.35)","#ffb612");
 poly([P(-320,120,-180),P(320,120,-180),P(420,190,260),P(-420,190,260)],"#141a21","#ffb612");
 for(let i=-2;i<=2;i++)box(i*130,55,-40+Math.abs(i)*35,105,70,55,i===0?"#3a2c05":"#1c242e");
 box(0,95,150,90,95,70,"#ffb612"); // Captain chair gold
 box(-210,80,120,70,60,50,"#232d38");box(210,80,120,70,60,50,"#232d38");
 x.fillStyle="#ffb612";x.font=`700 ${15*devicePixelRatio}px system-ui`;x.textAlign="center";x.fillText("USS-NIMITZ-FURY  •  MEMORYBOX BRIDGE  •  drag to look",W/2,28*devicePixelRatio);
 if(!drag)rot+=.0015;requestAnimationFrame(draw);}requestAnimationFrame(draw);
})();
