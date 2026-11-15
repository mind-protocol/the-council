(() => {
  'use strict';
  const canvas = document.querySelector('#retable');
  const ctx = canvas.getContext('2d', { alpha: false });
  let w=0,h=0,dpr=1,t=0;
  const light={x:.5,y:.53,tx:.5,ty:.53,active:false};
  const stars=Array.from({length:120},(_,i)=>({x:hash(i*3.1),y:hash(i*7.7),r:.3+hash(i*11.2)*1.4,p:hash(i*13.9)*6.28}));
  function hash(n){return Math.abs(Math.sin(n*91.173)*43758.5453)%1}
  function resize(){dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
  function pathFigure(cx,cy,s,kind){
    ctx.beginPath(); ctx.arc(cx,cy-s*.24,s*.105,0,Math.PI*2);
    ctx.moveTo(cx,cy-s*.13); ctx.bezierCurveTo(cx-s*.21,cy, cx-s*.18,cy+s*.32,cx-s*.3,cy+s*.5);
    ctx.moveTo(cx,cy-s*.13); ctx.bezierCurveTo(cx+s*.21,cy, cx+s*.18,cy+s*.32,cx+s*.3,cy+s*.5);
    if(kind===1){ctx.moveTo(cx-s*.1,cy);ctx.quadraticCurveTo(cx-s*.38,cy+s*.08,cx-s*.43,cy-s*.08);ctx.moveTo(cx+s*.1,cy);ctx.quadraticCurveTo(cx+s*.38,cy+s*.08,cx+s*.43,cy-s*.08)}
    if(kind===2){for(let k=0;k<7;k++){const a=k/6*Math.PI+Math.PI;ctx.moveTo(cx,cy-s*.25);ctx.lineTo(cx+Math.cos(a)*s*.33,cy-s*.25+Math.sin(a)*s*.22)}}
  }
  function panelClip(i){const pw=w/3;ctx.beginPath();ctx.rect(i*pw+2,0,pw-4,h);ctx.clip()}
  function drawPanel(i){
    const pw=w/3,x=i*pw,cx=x+pw/2,cy=h*.54,s=Math.min(pw,h)*.55;
    ctx.save();panelClip(i);
    const bg=ctx.createLinearGradient(x,0,x+pw,h);
    if(i===0){bg.addColorStop(0,'#150706');bg.addColorStop(.55,'#3a0c05');bg.addColorStop(1,'#090405')}
    if(i===1){bg.addColorStop(0,'#03050a');bg.addColorStop(.5,'#0a101c');bg.addColorStop(1,'#020307')}
    if(i===2){bg.addColorStop(0,'#09141a');bg.addColorStop(.55,'#172b2d');bg.addColorStop(1,'#080b0b')}
    ctx.fillStyle=bg;ctx.fillRect(x,0,pw,h);
    stars.forEach((q,n)=>{if(n%3!==i)return;const glow=.18+.15*Math.sin(t*.001+q.p);ctx.fillStyle=`rgba(${i===0?'255,100,30':'238,209,140'},${glow})`;ctx.beginPath();ctx.arc(x+q.x*pw,q.y*h,q.r,0,6.3);ctx.fill()});
    const lx=light.x*w,ly=light.y*h,dist=Math.hypot(lx-cx,ly-cy);const reveal=Math.max(0,1-dist/(Math.max(pw,h)*.8));
    ctx.lineCap='round'; pathFigure(cx,cy,s,i);
    ctx.lineWidth=Math.max(1,s*.012);ctx.strokeStyle=`rgba(226,183,105,${.08+reveal*.8})`;ctx.shadowColor=i===0?'#ff5b18':'#ffe7a5';ctx.shadowBlur=12+reveal*35;ctx.stroke();ctx.shadowBlur=0;
    // Hidden geometry: each panel reveals a different interior truth.
    ctx.globalAlpha=.08+reveal*.82;ctx.strokeStyle=i===0?'#ff8a35':i===1?'#909fd1':'#ffe6a1';ctx.lineWidth=1;
    for(let k=0;k<11;k++){ctx.beginPath();const rr=s*(.1+k*.035);ctx.arc(cx,cy+s*.06,rr,-Math.PI*.9,Math.PI*.9);ctx.stroke()}
    ctx.globalAlpha=1;
    const halo=ctx.createRadialGradient(lx,ly,0,lx,ly,Math.min(w,h)*.28);halo.addColorStop(0,`rgba(255,231,162,${.16+reveal*.13})`);halo.addColorStop(.25,'rgba(238,173,79,.06)');halo.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=halo;ctx.fillRect(x,0,pw,h);
    ctx.restore();
  }
  function frame(ms){t=ms;light.x+=(light.tx-light.x)*.07;light.y+=(light.ty-light.y)*.07;ctx.fillStyle='#050609';ctx.fillRect(0,0,w,h);for(let i=0;i<3;i++)drawPanel(i);
    ctx.strokeStyle='rgba(230,184,91,.45)';ctx.lineWidth=1;ctx.strokeRect(.5,.5,w-1,h-1);for(let i=1;i<3;i++){ctx.beginPath();ctx.moveTo(i*w/3,0);ctx.lineTo(i*w/3,h);ctx.stroke()}
    const lx=light.x*w,ly=light.y*h;const orb=ctx.createRadialGradient(lx,ly,0,lx,ly,24);orb.addColorStop(0,'rgba(255,255,229,.95)');orb.addColorStop(.18,'rgba(255,210,112,.65)');orb.addColorStop(1,'rgba(255,150,40,0)');ctx.fillStyle=orb;ctx.fillRect(lx-25,ly-25,50,50);requestAnimationFrame(frame)}
  function point(x,y){light.tx=Math.max(0,Math.min(1,x/w));light.ty=Math.max(0,Math.min(1,y/h));light.active=true}
  addEventListener('resize',resize);canvas.addEventListener('pointermove',e=>point(e.clientX,e.clientY));canvas.addEventListener('pointerdown',e=>point(e.clientX,e.clientY));
  addEventListener('keydown',e=>{const d=.05;if(e.key==='ArrowLeft')light.tx-=d;if(e.key==='ArrowRight')light.tx+=d;if(e.key==='ArrowUp')light.ty-=d;if(e.key==='ArrowDown')light.ty+=d;light.tx=Math.max(0,Math.min(1,light.tx));light.ty=Math.max(0,Math.min(1,light.ty))});
  resize();requestAnimationFrame(frame);
})();
