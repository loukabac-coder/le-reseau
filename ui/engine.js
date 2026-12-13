/* Immersion 4.0: procedural accretion, moving dust and a radial Notion hierarchy.
   Visual interpretation, not a physical general-relativity simulation. No external assets. */
function seeded(seed=8675309){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};}
const TAU=Math.PI*2;
const PALETTES={aurora:['#ffe5b5','#b4caff','#b5e3dd'],ocean:['#a8e7ff','#b5caff','#e9f8ff'],ember:['#ffbd74','#f9d99d','#ffc8ae']};
let nodeObjects=[],nodeMap=new Map();
function rebuildNodes(){
 state.graphRevision++;
 const children=new Map();for(const p of store.pages){const k=p.parent||'';if(!children.has(k))children.set(k,[]);children.get(k).push(p);}
 const weight=new Map();function weigh(p){const v=Math.max(1,(children.get(p.id)||[]).reduce((a,c)=>a+weigh(c),0));weight.set(p.id,v);return v;}
 const roots=children.get('')||[];roots.forEach(weigh);const positions=new Map();
 function visit(p,a,b,depth,rootAngle){
  const angle=depth===0?rootAngle:(a+b)/2;
  // Radial distance strictly increases with hierarchy depth. No semantic guesses.
  const radius=depth===0?.37: .45+depth*.235;
  positions.set(p.id,{angle,radius,depth});
  const cs=children.get(p.id)||[],total=cs.reduce((s,c)=>s+weight.get(c.id),0);let cursor=a;
  for(const c of cs){const span=(b-a)*weight.get(c.id)/total;visit(c,cursor,cursor+span,depth+1,rootAngle);cursor+=span;}
 }
 let start=-1.42;const total=roots.reduce((s,p)=>s+Math.sqrt(weight.get(p.id)),0);
 for(let i=0;i<roots.length;i++){const p=roots[i],span=TAU*Math.sqrt(weight.get(p.id))/Math.max(total,1);visit(p,start+.07,start+span-.07,0,(start+start+span)/2);start+=span;}
 $('#nodes').replaceChildren();nodeObjects=[];nodeMap=new Map();
 for(const [index,p] of store.pages.entries()){
  const pos=positions.get(p.id)||{radius:1.4,angle:index*2.4,depth:5};
  const el=document.createElement('button');el.className='node'+(pos.depth===0?' hub root-node':pos.depth===1?' branch-node':'');
  el.style.setProperty('--c',pos.depth===0?'#eadcc4':G[p.group].color);el.setAttribute('aria-label','Ouvrir '+p.title);el.dataset.nodeId=p.id;el.dataset.depth=pos.depth;
  const label=document.createElement('span');label.className='node-label';
  label.textContent=p.title.startsWith('Macro Desk —')?'Macro Desk':p.title;el.append(label);
  el.onclick=e=>{e.stopPropagation();openPage(p.id,true);};
  el.onpointerenter=el.onfocus=()=>{state.hovered=p.id;updateNodeClasses();};
  el.onpointerleave=el.onblur=()=>{state.hovered=null;updateNodeClasses();};
  $('#nodes').append(el);
  const n={id:p.id,el,index,...pos,screen:{x:0,y:0,z:0,p:1}};nodeObjects.push(n);nodeMap.set(p.id,n);
 }
 edges=allEdges();updateNodeClasses();
}
function updateNodeClasses(){
 const active=state.selected||state.hovered;
 const near=new Set(active?[active]:[]);for(const e of edges){if(e.a===active)near.add(e.b);if(e.b===active)near.add(e.a);}
 for(const n of nodeObjects){n.el.classList.toggle('selected',n.id===state.selected);n.el.classList.toggle('detail',!!active&&near.has(n.id));n.el.classList.toggle('dimmed',!!state.selected&&!near.has(n.id));n.el.setAttribute('aria-pressed',String(n.id===state.selected));}
}
const BH_VERTEX=`attribute vec2 a; varying vec2 uv; void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const BH_FRAGMENT=`
precision highp float;
varying vec2 uv;
uniform vec2 res; uniform vec2 center; uniform float radius; uniform float t; uniform float tilt; uniform float incline; uniform float glow; uniform float activity; uniform vec3 tint;
float g(float x,float k){return exp(-x*x*k);}
void main(){
 vec2 p=(vec2(uv.x*res.x,(1.-uv.y)*res.y)-center)/radius;
 float ca=cos(tilt),sa=sin(tilt);p=mat2(ca,-sa,sa,ca)*p;
 float r=length(p); if(r>5.6){gl_FragColor=vec4(0.);return;}
 float a=atan(p.y,p.x);float as=clamp(incline,.15,.44);
 float er=length(vec2(p.x,p.y/as));float ea=atan(p.y/as,p.x);
 // Kepler-like angular shear and moving filaments inside a thin elliptical disk.
 float shear=t*(.48+1.6/pow(max(er,1.),1.5));
 float filament=.66+.18*sin(er*64.+sin(ea*4.-shear)*2.8)+.09*sin(er*119.-ea*7.+shear*2.);
 float swirl=.78+.22*sin(ea*3.-shear*2.1+er*7.);
 float doppler=.47+.73*pow(max(0.,cos(ea+tilt*.8+2.7)),2.);
 float band=smoothstep(1.09,1.34,er)*(1.-smoothstep(2.1,4.7,er));
 float disk=band*filament*swirl*doppler/pow(max(er,1.),.7);
 float halo=exp(-abs(r-1.10)*4.)*.19;
 float photon=g(r-1.025,2300.)*(.75+.25*sin(a*5.-t*.6));
 float lens=g(r-1.16,610.)*(.7+.3*sin(a*9.+t*.4));
 float higher=g(r-1.33,650.)*(.55+.45*cos(a*3.-t*.45));
 float back=g(length(vec2(p.x,p.y*1.04))-1.48,290.)*smoothstep(.0,.35,-p.y);
 float wisps=g(r-1.59,850.)*smoothstep(.1,.45,-p.y)*(.7+.3*cos(a*15.-t));
 vec3 gold=tint;vec3 white=vec3(1.,.98,.91);
 vec3 col=gold*(disk*1.4+halo+back*.30+wisps*.09)+mix(gold,white,.7)*(photon*1.8+lens*.60+higher*.17);
 // Asymmetric beaming: light changes with the camera, not a flat static bar.
 vec2 glint=p-vec2(-1.11,.02);float spark=g(glint.x,85.)*g(glint.y,140.);
 col+=white*spark*1.05;
 col+=gold*g(p.y,.1/(as*as))*exp(-abs(p.x)*1.5)*.045;
 float shadow=1.-smoothstep(.965,1.015,r);col*=1.-shadow;
 col*=glow*(1.+activity*.16);
 col=1.-exp(-col*1.55);
 float alpha=clamp(max(max(col.r,col.g),col.b)*1.7+shadow,0.,1.);
 gl_FragColor=vec4(col,alpha);
}`;
class Universe{
 constructor(){
  this.canvas=$('#space');this.ctx=$('#connections').getContext('2d',{alpha:true});this.gl=null;
  this.w=1;this.h=1;this.yaw=this.targetYaw=0;this.pitch=this.targetPitch=.16;this.zoom=this.targetZoom=1;
  this.pointer={x:0,y:0};this.smoothPointer={x:0,y:0};this.focusPoint=[0,0,0];this.targetFocus=[0,0,0];this.drag=new Map();this.pulses=[];
  this.time=0;this.frames=0;this.renderMs=0;this.last=performance.now();this.lastRenderedAt=0;this.lastDrag=0;this.activity=0;this.bhMix=settings.shape==='blackhole'?1:0;this.running=true;
  this.rand=seeded(61331);const rand=this.rand;
  this.stars=Array.from({length:230},()=>({x:rand(),y:rand(),s:.2+rand(),z:rand(),phase:rand()*TAU}));
  this.dust=Array.from({length:3000},()=>({a:rand()*TAU,r:rand(),z:(rand()-.5),s:rand(),v:.5+rand(),phase:rand()*TAU}));
  this.mesh=Array.from({length:250},()=>{const a=rand()*TAU,r=.48+Math.pow(rand(),.6)*1.05;return {x:Math.cos(a)*r,y:Math.sin(a)*r,z:(rand()-.5)*.42,a,r};});
  this.meshEdges=[];for(let i=0;i<this.mesh.length;i++){const p=this.mesh[i];let count=0;for(let j=i+1;j<this.mesh.length&&count<3;j++){const q=this.mesh[j],d=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);if(d<.19){this.meshEdges.push([i,j]);count++;}}}
  this.makeSprites();this.initGPU();this.resize();new ResizeObserver(()=>this.resize()).observe($('#main'));this.listen();
  this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(this.raf);this.last=performance.now();if(!document.hidden)this.raf=requestAnimationFrame(this.frame);});
 }
 makeSprites(){
  this.sprites=['#fff2dc','#d7e5ff','#b1d6de'].map(c=>{const can=document.createElement('canvas');can.width=can.height=48;const x=can.getContext('2d'),g=x.createRadialGradient(24,24,0,24,24,24);g.addColorStop(0,'#ffffff');g.addColorStop(.08,c);g.addColorStop(.2,c+'90');g.addColorStop(.48,c+'18');g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,48,48);return can;});
  this.halo=document.createElement('canvas');this.halo.width=this.halo.height=256;const c=this.halo.getContext('2d'),g=c.createRadialGradient(128,128,20,128,128,128);g.addColorStop(0,'#f8cb7c00');g.addColorStop(.2,'#f8cb7c12');g.addColorStop(.43,'#9b795310');g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,256,256);
 }
 initGPU(){
  try{
   if(settings.quality!=='cinema'||new URLSearchParams(location.search).has('canvas'))throw Error('Rendu fluide Canvas');
   const gl=this.canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,powerPreference:'low-power'});if(!gl)throw Error('WebGL indisponible');
   const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
   const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,BH_VERTEX));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,BH_FRAGMENT));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   this.gl=gl;this.program=p;gl.useProgram(p);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);this.U={};for(const n of ['res','center','radius','t','tilt','incline','glow','activity','tint'])this.U[n]=gl.getUniformLocation(p,n);
   this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.gl=null;this.rendererError='Contexte GPU perdu : Canvas actif';$('#rendererWarning').hidden=false;});
   this.canvas.addEventListener('webglcontextrestored',()=>{this.initGPU();this.resize();});
  }catch(e){this.gl=null;this.rendererError=String(e);$('#rendererWarning').hidden=false;$('#rendererWarning').textContent='';$('#rendererWarning').hidden=true;}
 }
 resize(){const r=$('#main').getBoundingClientRect();this.w=r.width;this.h=r.height;this.dpr=Math.min(devicePixelRatio||1,settings.quality==='cinema'?1.75:settings.quality==='balanced'?1.5:1.15);for(const c of [this.canvas,this.ctx.canvas]){c.width=Math.round(this.w*this.dpr);c.height=Math.round(this.h*this.dpr);}this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);if(this.gl)this.gl.viewport(0,0,this.canvas.width,this.canvas.height);this.readerWidth=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--reader'))||390;this.lastSignature='';}
 listen(){
  const el=$('#universe');
  el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();this.pointer.x=(e.clientX-r.left)/this.w*2-1;this.pointer.y=(e.clientY-r.top)/this.h*2-1;const old=this.drag.get(e.pointerId);if(!old)return;const dx=e.clientX-old.x,dy=e.clientY-old.y;old.travel+=Math.hypot(dx,dy);if(this.drag.size===1){this.targetYaw+=dx*.0045;this.targetPitch=clamp(this.targetPitch+dy*.003,-.6,.8);}else{const other=[...this.drag.values()].find(x=>x!==old);const was=Math.hypot(old.x-other.x,old.y-other.y),now=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(was>5)this.targetZoom=clamp(this.targetZoom*now/was,.55,2.4);}old.x=e.clientX;old.y=e.clientY;this.lastDrag=performance.now();});
  el.addEventListener('pointerdown',e=>{if(e.target.closest('button,a,input,select,dialog')||e.button>0)return;this.drag.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0});el.setPointerCapture(e.pointerId);this.lastDrag=performance.now();});
  const end=e=>{const d=this.drag.get(e.pointerId);if(d&&d.travel<6&&!settings.reduced){const r=el.getBoundingClientRect();this.pulses.push({x:e.clientX-r.left,y:e.clientY-r.top,born:this.time});this.activity=1;}this.drag.delete(e.pointerId);this.lastDrag=performance.now();if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',e=>this.drag.delete(e.pointerId));
  el.addEventListener('wheel',e=>{if(e.target.closest('.reader,dialog'))return;e.preventDefault();this.targetZoom=clamp(this.targetZoom*Math.exp(-e.deltaY*.001),.55,2.4);},{passive:false});
  el.addEventListener('dblclick',e=>{if(!e.target.closest('button'))this.reset();});
 }
 reset(animate=true){this.targetFocus=[0,0,0];this.targetZoom=1;if(animate){this.targetYaw=0;this.targetPitch=.16;}this.lastSignature='';}
 focus(id){const n=nodeMap.get(id);if(n){this.activity=1;this.pulses.push({id,born:this.time});}this.targetZoom=1;this.targetFocus=[0,0,0];}
 changeShape(shape){if(!['blackhole','galaxy','brain','orbit'].includes(shape))return;settings.shape=shape;state.shape=shape;this.reset();saveSettings();syncSettingsUI();this.activity=.8;}
 palette(){this.lastSignature='';}
 world(n){const a=n.angle+this.time*.009;return [Math.cos(a)*n.radius,Math.sin(a)*n.radius,(Math.sin(n.angle*3)*.10)*(n.depth?1:.4)];}
 project(v){return this.projectXYZ(v[0],v[1],v[2],{});}
 projectXYZ(x,y,z,out){const yaw=this.drawYaw,pitch=this.drawPitch,c=Math.cos(yaw),s=Math.sin(yaw);let xx=x*c-z*s,zz=x*s+z*c;const cp=Math.cos(pitch),sp=Math.sin(pitch),yy=y*cp-zz*sp;zz=y*sp+zz*cp;const per=4.8/(4.8-zz);out.x=this.cx+xx*this.scale*per;out.y=this.cy+yy*this.scale*per;out.z=zz;out.p=per;return out;}
 frame(now){
  const dt=Math.min(.05,Math.max(0,(now-this.last)/1000));this.last=now;
  const active=!state.paused&&!settings.reduced;
  if(active&&state.view==='network')this.time+=dt;
  const ease=1-Math.exp(-dt*9);this.yaw=lerp(this.yaw,this.targetYaw,ease);this.pitch=lerp(this.pitch,this.targetPitch,ease);this.zoom=lerp(this.zoom,this.targetZoom,ease);
  for(const k of ['x','y'])this.smoothPointer[k]=lerp(this.smoothPointer[k],this.pointer[k],ease);
  if(active&&settings.autoRotate&&!this.drag.size&&!state.selected&&now-this.lastDrag>2500)this.targetYaw+=dt*.012;
  this.drawYaw=Math.sin(this.yaw)*.50+(settings.reduced?0:this.smoothPointer.x*.075);this.drawPitch=this.pitch+(settings.reduced?0:this.smoothPointer.y*.07);
  const open=state.selected&&this.w>760,available=open?this.w-this.readerWidth-30:this.w;
  this.cx=lerp(this.cx||available*.53,available*(this.w<760?.5:.56),ease);this.cy=this.h*(this.w<760?.52:.53);
  const radiusMax=Math.max(1.35,...nodeObjects.map(n=>n.radius));this.scale=Math.min(available*(this.w<760?.46:.39),this.h*.42)/radiusMax*this.zoom;
  this.bhMix=lerp(this.bhMix,settings.shape==='blackhole'?1:0,ease);this.activity=lerp(this.activity,0,dt*1.8);
  const sig=[this.time.toFixed(3),this.yaw.toFixed(4),this.pitch.toFixed(4),this.zoom.toFixed(4),this.cx.toFixed(2),this.bhMix.toFixed(3),this.smoothPointer.x.toFixed(3),this.smoothPointer.y.toFixed(3),state.selected,state.hovered,state.graphRevision,settings.shape,settings.glow,settings.density,settings.links,settings.palette,settings.quality,this.w,this.h].join('|');
  if(state.view==='network'&&sig!==this.lastSignature&&now-this.lastRenderedAt>=(settings.reduced?70:15)){
   this.lastSignature=sig;this.lastRenderedAt=now;const start=performance.now();this.draw();this.renderMs=this.renderMs*.9+(performance.now()-start)*.1;this.frames++;
  }
  this.raf=requestAnimationFrame(this.frame);
 }
 drawBlackHole(){
  const r=this.scale*.145,tilt=-.12+this.drawYaw*.30+this.smoothPointer.x*.025,aspect=.23+this.drawPitch*.12;
  if(this.gl){const gl=this.gl,U=this.U;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(this.bhMix<.01)return;gl.useProgram(this.program);gl.uniform2f(U.res,this.w*this.dpr,this.h*this.dpr);gl.uniform2f(U.center,this.cx*this.dpr,this.cy*this.dpr);gl.uniform1f(U.radius,r*this.dpr);gl.uniform1f(U.t,this.time);gl.uniform1f(U.tilt,tilt);gl.uniform1f(U.incline,aspect);gl.uniform1f(U.glow,settings.glow*this.bhMix);gl.uniform1f(U.activity,this.activity);gl.uniform3f(U.tint,...(settings.palette==='ocean'?[.59,.84,1]:[1,.74,.39]));
   // Only shade the small central region: avoid a costly full-screen effect.
   const b=Math.ceil(r*5.7*this.dpr);gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.max(0,Math.floor(this.cx*this.dpr-b)),Math.max(0,Math.floor((this.h-this.cy)*this.dpr-b)),b*2,b*2);gl.drawArrays(gl.TRIANGLES,0,6);gl.disable(gl.SCISSOR_TEST);
  }else if(this.bhMix>.01){
   const c=this.ctx,t=this.time;c.save();c.translate(this.cx,this.cy);c.rotate(tilt);c.globalAlpha=this.bhMix;c.drawImage(this.halo,-r*6,-r*6,r*12,r*12);
   c.save();c.scale(1,aspect);c.globalCompositeOperation='lighter';
   for(let i=0;i<50;i++){const rr=r*(1.34+i*.046);c.strokeStyle=`rgba(255,${190+i},${100+i},${.22*(1-i/60)*settings.glow})`;c.lineWidth=.6+i*.007;c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke();}
   for(let i=0;i<12;i++){const rr=r*(1.4+i*.16),a=t*(.4+1/Math.pow(rr/r,1.5))+i*2.4;c.strokeStyle=`rgba(255,226,171,${.35*settings.glow})`;c.lineWidth=1.1;c.beginPath();c.arc(0,0,rr,a,a+.26);c.stroke();}c.restore();
   c.fillStyle='#000103';c.beginPath();c.arc(0,0,r*.98,0,TAU);c.fill();
   c.save();c.globalCompositeOperation='lighter';
   // Bright photon paths are sampled in segments: directional light and moving knots.
   for(let layer=0;layer<5;layer++){
    const rr=r*(1.025+layer*.048);const width=layer===0?2.0:layer===1?1.15:.6;
    for(let j=0;j<90;j++){const a=j/90*TAU;
     const light=.42+.58*(.5+.5*Math.cos(a+2.55+this.drawYaw));
     const shimmer=.86+.14*Math.sin(a*7-t*.82+layer*2);
     c.strokeStyle=layer<2?'#fff3d3':'#d7b17d';c.globalAlpha=this.bhMix*light*shimmer*(layer===0?1:layer===1?.7:.45)*settings.glow;
     c.lineWidth=width;c.beginPath();c.arc(0,0,rr,a,a+TAU/90+.003);c.stroke();
    }
   }
   // A narrow blurred halo is built from concentric strokes, no per-frame filters.
   for(let k=1;k<14;k++){c.strokeStyle='#f6d29a';c.globalAlpha=this.bhMix*.040*(1-k/14)*settings.glow;c.lineWidth=1+k*1.6;c.beginPath();c.arc(0,0,r*1.035,0,TAU);c.stroke();}
   for(let k=0;k<4;k++){c.strokeStyle=k?'#c5a475':'#f6dfb4';c.globalAlpha=this.bhMix*(k?.22:.45)*settings.glow;c.lineWidth=k?.65:1.2;c.beginPath();c.ellipse(0,0,r*(1.43+k*.06),r*(1.36+k*.06),0,Math.PI,TAU);c.stroke();}
   // Foreground accretion crosses the shadow as a thin ellipse, not a flat light bar.
   c.save();c.scale(1,aspect);
   for(let k=0;k<9;k++){c.strokeStyle=k<2?'#fff3d8':'#d6af7c';c.globalAlpha=this.bhMix*(k<2?.50:.15)*settings.glow;c.lineWidth=k<2?1.4:.75;c.beginPath();c.arc(0,0,r*(1.43+k*.17),0,Math.PI);c.stroke();}c.restore();
   // Hundreds of short orbital paths orbit faster close to the event horizon.
   for(let i=0;i<320;i++){
    const d=this.dust[i],rr=r*(1.36+d.r*2.9),a=d.a+t*(.52+1.9/Math.pow(rr/r,1.5)),x=Math.cos(a)*rr,y=Math.sin(a)*rr*aspect;
    if(y<0&&Math.hypot(x,y)<r*1.02)continue;
    c.globalAlpha=this.bhMix*(.22+.48*(1-d.r))*settings.glow;c.fillStyle=i%4?'#d7b487':'#fff3d2';c.fillRect(x,y,.6+d.s*.7,.6+d.s*.4);
    if(i%8===0){c.strokeStyle='#e8ca96';c.lineWidth=.6;c.beginPath();c.moveTo(x,y);const a2=a-.018;c.lineTo(Math.cos(a2)*rr,Math.sin(a2)*rr*aspect);c.stroke();}
   }
   c.globalAlpha=this.bhMix;const glow=60+this.activity*15;c.drawImage(this.sprites[0],-r*1.03-glow/2,-glow/2,glow,glow);
   c.globalAlpha=.5*this.bhMix;c.drawImage(this.sprites[0],r-20,-20,40,40);c.restore();c.restore();
  }
  this.horizonRadius=r;this.diskTilt=tilt;
 }
 draw(){
  const c=this.ctx,t=this.time;c.clearRect(0,0,this.w,this.h);const quality=settings.quality,mobile=this.w<760;
  for(const s of this.stars){const x=(s.x*this.w+t*(.15+s.z*.3))%this.w+this.smoothPointer.x*s.z*8,y=(s.y*this.h+t*.08*s.z)%this.h+this.smoothPointer.y*s.z*5;c.globalAlpha=(.15+s.z*.27)*(.8+.2*Math.sin(t*.5+s.phase));c.fillStyle='#ced3e1';c.fillRect(x,y,s.s,s.s);}c.globalAlpha=1;
  this.drawBlackHole();
  // Precomputed constellation mesh, projected once per frame.
  const points=this.mesh.map(p=>this.project([p.x,p.y,p.z]));
  c.strokeStyle='#bbc6df';c.lineWidth=.5;c.globalAlpha=.105;c.beginPath();for(const [i,j] of this.meshEdges){c.moveTo(points[i].x,points[i].y);c.lineTo(points[j].x,points[j].y);}c.stroke();
  for(let i=0;i<points.length;i++){const p=points[i];c.globalAlpha=.18+.17*(1+Math.sin(t*.4+i))*.5;c.fillStyle='#d9e3f2';c.fillRect(p.x,p.y,1,1);}c.globalAlpha=1;
  // Quiet orbit guides connect the depth levels, without fixed CSS circles.
  c.strokeStyle='#b9bacb';c.lineWidth=.6;
  for(const r of [.37,.685,.92,1.155,1.39]){c.globalAlpha=r===.37?.09:.035;c.beginPath();for(let j=0;j<=110;j++){const a=j/110*TAU,p=this.project([Math.cos(a)*r,Math.sin(a)*r,0]);if(j)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);}c.stroke();}
  c.globalAlpha=1;
  this.drawDust(c,t,mobile,quality);
  this.drawNodes(c,t);
  this.drawComets(c,t);
  this.pulses=this.pulses.filter(p=>t-p.born<1.6);if(!settings.reduced)for(const pulse of this.pulses){const age=t-pulse.born,p=pulse.id?nodeMap.get(pulse.id)?.screen:pulse;if(!p)continue;c.globalAlpha=(1-age/1.6)*.3;c.strokeStyle='#e7d6b3';c.lineWidth=.65;c.beginPath();c.arc(p.x,p.y,12+age*90,0,TAU);c.stroke();}c.globalAlpha=1;
 }
 drawDust(c,t,mobile,quality){
  const count=Math.floor((quality==='cinema'?3000:quality==='balanced'?2600:2300)*(mobile?.65:1)*settings.density);this.particleCount=count;
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<count;i++){
   const d=this.dust[i];let r,a,x,y,z;
   if(settings.shape==='brain'){
    const v=d.r*2-1,theta=Math.acos(v);r=.94+.025*Math.sin(d.a*17+theta*13);x=Math.sin(theta)*Math.cos(d.a)*r; y=Math.cos(theta)*r*.86;z=Math.sin(theta)*Math.sin(d.a)*r*.62;
    x+=Math.sign(x)*.04;y+=Math.sin(t*.4+d.phase)*.008;
   }else if(settings.shape==='orbit'){
    r=.7+(i%4)*.16;a=d.a+t*(.055+(i%4)*.014);x=Math.cos(a)*r;y=Math.sin(a)*r*Math.cos((i%4)*.72);z=Math.sin(a)*r*Math.sin((i%4)*.72);
   }else{
    // Smooth inward flow with stable per-particle phases. Inner dust accelerates.
    const progress=(d.r-t*.005*d.v+1000)%1;r=.17+Math.pow(progress,.67)*1.37;
    a=d.a+t*(.045+.085/Math.pow(r+.12,1.5))+(1-progress)*5.5;
    if(settings.shape==='galaxy')a+=r*3.4+(i%5)*TAU/5;
    x=Math.cos(a)*r;y=Math.sin(a)*r;z=d.z*(.06+r*.22);
   }
   const p=this.project([x,y,z]);if(p.x<0||p.y<65||p.x>this.w||p.y>this.h-65)continue;
   if(this.bhMix>.5&&Math.hypot(p.x-this.cx,p.y-this.cy)<this.horizonRadius*1.10)continue;
   const bright=.68+.24*Math.sin(t*(.4+d.s)+d.phase);const sz=(d.s>.985?15:d.s>.92?6:1.7+d.s*1.8)*p.p;
   c.globalAlpha=bright*settings.glow;
   if(d.s>.92)c.drawImage(this.sprites[d.s>.98?0:1],p.x-sz/2,p.y-sz/2,sz,sz);
   else{c.fillStyle=i%6===0?'#c2af8f':i%4===0?'#9aabc6':'#dde0e4';c.fillRect(p.x,p.y,sz*.50,sz*.50);}
   if(i%11===0&&settings.shape==='blackhole'){
    const q=this.project([x-Math.sin(a)*r*.012,y+Math.cos(a)*r*.012,z]);c.strokeStyle='#ddd0b3';c.lineWidth=.6;c.globalAlpha=.18;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();
   }
  }c.restore();
 }
 drawComets(c,t){
  if(settings.reduced)return;c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<5;i++){const r=1.50+i*.11,a=t*(.09+i*.006)+i*1.54;
   for(let j=0;j<20;j++){const theta=a-j*.016,p=this.project([Math.cos(theta)*r,Math.sin(theta)*r,Math.sin(i)*.12]);c.fillStyle='#dce7f1';c.globalAlpha=.65*(1-j/20)**2;c.beginPath();c.arc(p.x,p.y,j===0?1.6:.65,0,TAU);c.fill();}
  }c.restore();
 }
 drawNodes(c,t){
  const active=state.hovered||state.selected;
  for(const n of nodeObjects){const p=this.project(this.world(n));n.screen=p;const visible=p.x>8&&p.x<this.w-8&&p.y>68&&p.y<this.h-87;n.el.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%) scale(${clamp(p.p,.8,1.12).toFixed(3)})`;n.el.style.visibility=visible?'visible':'hidden';n.el.style.zIndex=String(20+Math.round(p.z*10)+(n.id===active?200:0));n.el.tabIndex=visible?0:-1;n.el.firstElementChild.style.visibility='hidden';}
  if(settings.links){c.save();for(let i=0;i<edges.length;i++){const e=edges[i],A=nodeMap.get(e.a),B=nodeMap.get(e.b);if(!A||!B)continue;const a=A.screen,b=B.screen,hot=e.a===active||e.b===active;
   c.strokeStyle=hot?'#ece0c8':'#8c9aaa';c.lineWidth=hot?.85:.6;c.globalAlpha=hot?.67:state.selected?.055:.18;
   const mx=(a.x+b.x)/2+(a.y-b.y)*.035,my=(a.y+b.y)/2+(b.x-a.x)*.035;
   c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(mx,my,b.x,b.y);c.stroke();
   if(!settings.reduced&&(hot||i%4===0)){const u=(t*.15+i*.179)%1,k=1-u,x=k*k*a.x+2*k*u*mx+u*u*b.x,y=k*k*a.y+2*k*u*my+u*u*b.y;c.globalAlpha=hot?.8:.45;c.fillStyle='#f2e7cc';c.beginPath();c.arc(x,y,hot?1.5:.9,0,TAU);c.fill();}
  }c.restore();}
  const boxes=[],chosen=nodeObjects.filter(n=>n.depth<2||n.id===active||n.el.classList.contains('detail'));
  chosen.sort((a,b)=>(a.id===active?-10:a.depth)-(b.id===active?-10:b.depth));
  const maxX=state.selected&&this.w>760?this.w-this.readerWidth-24:this.w-12;
  for(const n of chosen){if(n.el.style.visibility==='hidden'||n.el.classList.contains('dimmed'))continue;
   const p=n.screen,l=n.el.firstElementChild,w=n.labelWidth??(n.labelWidth=Math.min(180,store.get(n.id).title.length*5.3+18));const h=28;
   let x=p.x+16;if(x+w>maxX||(n.depth===0&&p.x<this.cx))x=p.x-w-16;l.style.left=x>p.x?'calc(50% + 15px)':'auto';l.style.right=x<p.x?'calc(50% + 15px)':'auto';
   for(const dy of [0,-30,30,-58,58]){const y=p.y-h/2+dy;if(x<8||x+w>maxX||y<78||y+h>this.h-95)continue;if(boxes.some(b=>x<b.x+b.w+5&&x+w>b.x-5&&y<b.y+b.h+3&&y+h>b.y-3))continue;
    boxes.push({x,y,w,h});l.style.visibility='visible';l.style.transform=`translateY(calc(-50% + ${dy}px))`;break;
   }
  }
 }
}
function initOpeningSequence(){
 const heading=$('#introHeading'),body=$('#introBody'),copy=$('#sceneCopy');if(!heading||!body)return;
 const full='Bonjour Louka.';const subtitle='Tes idées reprennent vie.\nExplore ce qui les relie.';
 let timer=null,started=false;
 const start=()=>{if(started)return;started=true;copy.classList.remove('intro-settled');
  if(settings.reduced){heading.textContent=full;body.textContent=subtitle;copy.classList.add('intro-settled');return;}
  heading.textContent='';body.textContent='';let i=0,j=0;
  const tick=()=>{if(i<full.length){heading.textContent=full.slice(0,++i);timer=setTimeout(tick,67);}else if(j<subtitle.length){body.textContent=subtitle.slice(0,++j);timer=setTimeout(tick,24);}else timer=setTimeout(()=>copy.classList.add('intro-settled'),4200);};timer=setTimeout(tick,200);
 };
 // A live page waits for a successful unlock, not an arbitrary loading timer.
 window.addEventListener('reseau:unlocked',start,{once:true});if(!window.RESEAU_LIVE)start();
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer){clearTimeout(timer);if(started){heading.textContent=full;body.textContent=subtitle;copy.classList.add('intro-settled');}}});
}
