/* V7 rendering extension; same application closure as v7.js. */
// All dust is one GPU draw call. Canvas remains a tested, bounded-cost fallback.
const dustVS=`precision highp float;attribute vec4 seed;uniform float tm,sz,scale,shape,lens,dpr,glow;uniform vec2 center,res,rot;uniform vec3 colorA,colorB;varying float alpha;varying vec3 color;
void main(){float a=seed.x+tm*(.035+.05/(seed.y+.3)),r=.22+pow(fract(seed.y-tm*.002+100.),.60)*1.8,z=seed.z;vec3 p;
if(shape==2.){float q=sqrt(max(0.,1.-z*z));p=vec3(cos(a)*q,sin(a)*q*.85,z*.72);p.x+=sign(p.x)*.04;}else if(shape==3.){float ring=floor(seed.w*4.);r=.70+ring*.18;p=vec3(cos(a)*r,sin(a)*r*cos(ring*.72),sin(a)*r*sin(ring*.72));}else{float q=sqrt(max(0.,1.-z*z));if(shape==1.)a+=r*3.4+floor(seed.w*5.)*1.2566;p=vec3(cos(a)*r*q,sin(a)*r*q,z*r);}
float x=p.x*cos(rot.x)-p.z*sin(rot.x),zz=p.x*sin(rot.x)+p.z*cos(rot.x),y=p.y*cos(rot.y)-zz*sin(rot.y);zz=p.y*sin(rot.y)+zz*cos(rot.y);float per=4.8/max(1.6,4.8-zz);vec2 off=vec2(x,y)*scale*per;
float dist=length(off),h=scale*.205; if(lens>.5 && dist>h*.7 && dist<h*3.4)off*=1.+.22*exp(-pow((dist-h*1.35)/h,2.));
vec2 pos=center+off;gl_Position=vec4(pos.x/res.x*2.-1.,1.-pos.y/res.y*2.,0.,1.);
alpha=(.48+.2*sin(tm*.7+seed.x*11.))*glow;if(lens>.5&&length(off)<h*1.04)alpha=0.;if(shape==4.)alpha*=.25;
color=mix(colorA,colorB,step(.78,seed.w));
gl_PointSize=clamp((seed.w>.975?17.:seed.w>.88?7.:2.+seed.w*2.)*per*dpr*sz,1.,32.);}`;
const dustFS=`precision mediump float;varying float alpha;varying vec3 color;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=exp(-r*r*5.)*.50+exp(-r*r*35.)*.70;gl_FragColor=vec4(color,a*alpha);}`;
Universe.prototype.initGPU=function(){
 this.gl=null;this.gpuDust=null;
 if(new URLSearchParams(location.search).has('canvas')){this.gpuError='Canvas demandé';return;}
 try{const gl=this.canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL indisponible');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,dustVS));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,dustFS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const data=new Float32Array(this.dust.length*4);this.dust.forEach((d,i)=>data.set([d.a,d.r,d.z*2,d.s],i*4));const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.useProgram(p);const attr=gl.getAttribLocation(p,'seed');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);
 const u={};for(const name of ['tm','sz','scale','shape','lens','dpr','glow','center','res','rot','colorA','colorB'])u[name]=gl.getUniformLocation(p,name);
 this.gpuDust={gl,p,u};gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);this.gpuError=null;
 if(!this.gpuEvents){this.gpuEvents=true;this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.gpuDust=null;this.gpuError='Contexte perdu : Canvas actif';this.lastSignature='';});this.canvas.addEventListener('webglcontextrestored',()=>{this.initGPU();this.resize();});}
 }catch(e){this.gpuError=String(e);this.gpuDust=null;}
};
Universe.prototype.drawDust=function(c,t,mobile,quality){
 const base=this.gpuDust?(quality==='cinema'?15000:quality==='balanced'?10000:7000):(quality==='cinema'?3200:quality==='balanced'?2300:1600);
 const count=Math.floor(base*settings.density*(mobile?.65:1)*(this.budgetFactor||1));this.particleCount=count;
 if(this.gpuDust){const {gl,p,u}=this.gpuDust;gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(p);const colors=PALETTES[settings.palette].map(x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)/255));gl.uniform3f(u.colorA,...colors[0]);gl.uniform3f(u.colorB,...colors[1]);gl.uniform1f(u.tm,t);gl.uniform1f(u.sz,1);gl.uniform1f(u.scale,this.scale);gl.uniform1f(u.shape,({blackhole:0,galaxy:1,brain:2,orbit:3,solar:4}[settings.shape]));gl.uniform1f(u.lens,settings.shape==='blackhole'?1:0);gl.uniform1f(u.dpr,this.dpr);gl.uniform1f(u.glow,settings.glow);gl.uniform2f(u.center,this.cx,this.cy);gl.uniform2f(u.res,this.w,this.h);gl.uniform2f(u.rot,this.drawYaw,this.drawPitch);gl.drawArrays(gl.POINTS,0,count);return;}
 c.save();c.globalCompositeOperation='lighter';const p={};
 for(let i=0;i<count;i++){const d=this.dust[i];let a=d.a+t*(.035+.05/(d.r+.3)),r=.22+Math.pow((d.r-t*.002+100)%1,.60)*1.8,x,y,z=d.z*2;
 if(settings.shape==='brain'){const q=Math.sqrt(1-z*z);x=Math.cos(a)*q;y=Math.sin(a)*q*.85;z*=.72;x+=Math.sign(x)*.04;}
 else if(settings.shape==='orbit'){const ring=i%4;r=.70+ring*.18;x=Math.cos(a)*r;y=Math.sin(a)*r*Math.cos(ring*.72);z=Math.sin(a)*r*Math.sin(ring*.72);}
 else{const q=Math.sqrt(1-z*z);if(settings.shape==='galaxy')a+=r*3.4+(i%5)*TAU/5;x=Math.cos(a)*r*q;y=Math.sin(a)*r*q;z*=r;}
 this.projectXYZ(x,y,z,p);if(p.x<0||p.y<0||p.x>this.w||p.y>this.h)continue;
 const dx=p.x-this.cx,dy=p.y-this.cy,rr=Math.hypot(dx,dy),h=this.horizonRadius;
 if(settings.shape==='blackhole'&&h){if(rr<h*1.04)continue;if(rr<h*3.4){const f=1+.22*Math.exp(-Math.pow((rr-h*1.35)/h,2));p.x=this.cx+dx*f;p.y=this.cy+dy*f;}}
 c.globalAlpha=(.46+.18*Math.sin(t*.7+d.phase))*settings.glow*(settings.shape==='solar'?.25:1);
 if(d.s>.9){const size=(d.s>.98?18:7)*p.p;c.drawImage(this.sprites[i%3],p.x-size/2,p.y-size/2,size,size);}else{c.fillStyle=PALETTES[settings.palette][i%4?0:1];const size=(.6+d.s*.65)*p.p;c.fillRect(p.x,p.y,size,size);}
 }c.restore();
};
// Nebula textures are generated once, then positioned at multiple actual depths.
Universe.prototype.makeNebula=function(){
 const random=seeded(88513);this.clouds=[];for(let i=0;i<3;i++){const can=document.createElement('canvas');can.width=can.height=384;const c=can.getContext('2d');
 for(let j=0;j<28;j++){const x=random()*384,y=random()*384,r=30+random()*85,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,settings.palette==='ocean'?'rgba(63,132,185,.07)':i===1?'rgba(75,115,157,.045)':'rgba(180,113,53,.06)');g.addColorStop(.5,'rgba(100,91,105,.018)');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}c.globalCompositeOperation='destination-in';const mask=c.createRadialGradient(192,192,10,192,192,190);mask.addColorStop(0,'#fff');mask.addColorStop(.55,'#ffffffdd');mask.addColorStop(1,'#ffffff00');c.fillStyle=mask;c.fillRect(0,0,384,384);this.clouds.push(can);}
 this.nebula=this.clouds[0];this.cloudPalette=settings.palette;
};
Universe.prototype.drawAtmosphere=function(c){
 if(!this.clouds||this.cloudPalette!==settings.palette)this.makeNebula();c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<5;i++){const a=i*2.4+this.time*(.004+i*.001),z=(i-2)*.65,p=this.project([Math.cos(a)*.95,Math.sin(a)*.8,z]);const size=this.scale*(1.9+i*.12)*p.p;c.globalAlpha=settings.glow*(.8+i*.1);c.drawImage(this.clouds[i%3],p.x-size/2,p.y-size/2,size,size);}c.restore();
};
function v7PlanetSprite(id,body){
 const key=id+':'+settings.palette;if(V7.sprites.has(key))return V7.sprites.get(key);
 let hash=0;for(const c of id)hash=Math.imul(hash,31)+c.charCodeAt(0)|0;const rand=seeded(hash);const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d');
 const hues=['#87b6bd','#d2a35d','#8c9fc8','#c07d5b','#9c91c5','#aebc8d','#cebba1'];const color=body.depth===0?'#ffd166':hues[body.index%hues.length];
 c.beginPath();c.arc(64,64,59,0,TAU);c.clip();c.fillStyle=color;c.fillRect(0,0,128,128);
 if(body.depth===0){const img=c.createImageData(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const rr=Math.hypot(x-64,y-64)/59;if(rr>1)continue;const n=.5+.2*Math.sin(x*.72+Math.sin(y*.16)*4)*Math.cos(y*.64+Math.sin(x*.12)*3)+.15*Math.sin(x*1.6+y*.9),i=(y*128+x)*4;img.data[i]=255;img.data[i+1]=Math.min(255,155+n*100);img.data[i+2]=35+n*105;img.data[i+3]=255;}c.putImageData(img,0,0);}else if(body.index%2===0){for(let j=0;j<45;j++){const y=rand()*128;c.fillStyle=j%3?'#3b34291a':'#ffe4b83a';c.fillRect(0,y,128,1+rand()*5);}}
 else{for(let j=0;j<60;j++){c.fillStyle=j%3?'#123e3c44':'#e2cb9844';c.beginPath();c.ellipse(rand()*128,rand()*128,rand()*18+2,rand()*10+1,rand()*TAU,0,TAU);c.fill();}}
 for(let j=0;j<450;j++){c.globalAlpha=.07;c.fillStyle=j%2?'#ffffff':'#130d07';c.fillRect(rand()*128,rand()*128,1+rand()*2,1);}c.globalAlpha=1;
 const light=c.createRadialGradient(36,29,5,72,65,84);light.addColorStop(0,'#fff8e46b');light.addColorStop(.4,'#ffffff00');light.addColorStop(.72,'#070a1430');light.addColorStop(1,body.depth===0?'#ab58094a':'#00030cef');c.fillStyle=light;c.fillRect(0,0,128,128);
 V7.sprites.set(key,canvas);return canvas;
}
Universe.prototype.drawSolar=function(c){
 c.save();c.lineWidth=.6;c.strokeStyle='#c9a975';
 for(const [id,b] of V7.solar){if(!b.depth||!V7.visible.has(id))continue;const parent=nodeMap.get(store.get(id).parent);if(!parent)continue;const origin=this.world(parent);c.globalAlpha=b.depth===1?.25:.12;c.beginPath();
 for(let j=0;j<=64;j++){const a=j/64*TAU,p=this.project([origin[0]+Math.cos(a)*b.radius,origin[1]+Math.sin(a)*b.radius*Math.cos(b.tilt),origin[2]+Math.sin(a)*b.radius*Math.sin(b.tilt)]);j?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);}c.stroke();}
 const ordered=nodeObjects.filter(n=>V7.visible.has(n.id)).map(n=>({n,p:this.project(this.world(n)),b:V7.solar.get(n.id)})).sort((a,b)=>a.p.z-b.p.z);
 for(const {n,p,b} of ordered){if(!b)continue;const r=(b.depth===0?31:b.depth===1?13+(b.index%3)*2:b.depth===2?6.5:4)*clamp(p.p,.7,1.8);c.globalAlpha=1;
 if(b.depth===0){c.globalCompositeOperation='lighter';const halo=r*(5+.15*Math.sin(this.time));c.drawImage(this.sprites[0],p.x-halo/2,p.y-halo/2,halo,halo);c.globalCompositeOperation='source-over';}
 const ring=b.depth===1&&b.index%3===2;c.save();c.translate(p.x,p.y);c.rotate(-.30+Math.sin(b.index)*.2);
 if(ring){c.strokeStyle='#d9bb8d';c.globalAlpha=.55;c.lineWidth=r*.32;c.beginPath();c.ellipse(0,0,r*1.95,r*.6,0,Math.PI,TAU);c.stroke();}c.globalAlpha=1;
 c.drawImage(v7PlanetSprite(n.id,b),-r,-r,r*2,r*2);
 if(b.depth===0){c.globalCompositeOperation='lighter';for(let j=0;j<16;j++){const a=j/16*TAU+this.time*.08,len=r*(1.08+.08*Math.sin(j+this.time));c.globalAlpha=.35;c.strokeStyle='#ffe9ad';c.lineWidth=1;c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a)*len,Math.sin(a)*len);c.stroke();}}
 if(ring){c.globalAlpha=.65;c.lineWidth=r*.25;c.beginPath();c.ellipse(0,0,r*1.95,r*.6,0,0,Math.PI);c.stroke();}c.restore();n.bodyRadius=r;n.el.style.width=n.el.style.height=Math.max(this.w<760?48:44,Math.ceil(r*2+8))+'px';
 }c.restore();
};
// Render only visible labels, no per-particle DOM or hierarchy traversal.
Universe.prototype.drawNodes=function(c,t){
 const active=state.hovered||(V7.keyboard?V7.cursor:null)||state.selected;
 if(active!==V7.hot){V7.hot=active;V7.hotAt=t;V7.hoveredSet=new Set(V7.descendants.get(active)||[]);if(active)V7.hoveredSet.add(store.get(active)?.parent);}
 const hotSet=V7.hoveredSet,fade=active?clamp((t-V7.hotAt)*3,0,1):0,boxes=[];
 for(const n of nodeObjects){if(!V7.visible.has(n.id))continue;const p=this.project(this.world(n));n.screen=p;const show=p.x>0&&p.x<this.w&&p.y>64&&p.y<this.h-76;n.el.style.visibility=show?'visible':'hidden';n.el.tabIndex=show?0:-1;
 n.el.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`;n.el.style.zIndex=String(20+Math.round(p.z*10)+(n.id===active?200:0));
 n.el.style.opacity=active&&!hotSet.has(n.id)?String(1-.72*fade):'1';n.el.classList.toggle('v7-bright',!!active&&hotSet.has(n.id));
 const label=n.el.firstElementChild;label.style.visibility='hidden';if(!show)continue;
 const wanted=n.depth<2||n.id===active||hotSet.has(n.id);if(!wanted)continue;
 const w=n.labelWidth??(n.labelWidth=Math.min(180,label.textContent.length*5.2+18)),h=26,maxX=state.selected&&!this.flight&&this.w>760?this.w-this.readerWidth-30:this.w-8;
 let x=p.x+22;if(x+w>maxX)x=p.x-w-22;label.style.left=x>p.x?'calc(50% + 21px)':'auto';label.style.right=x<p.x?'calc(50% + 21px)':'auto';
 for(const dy of [0,-30,30,-60,60]){const y=p.y-h/2+dy;if(x<8||x+w>maxX||y<75||y+h>this.h-95)continue;if(boxes.some(b=>x<b.x+b.w+4&&x+w>b.x-4&&y<b.y+b.h+3&&y+h>b.y-3))continue;boxes.push({x,y,w,h});label.style.visibility='visible';label.style.transform=`translateY(calc(-50% + ${dy}px))`;break;}
 }
 if(settings.links){c.save();for(let i=0;i<edges.length;i++){const e=edges[i];if(!V7.visible.has(e.a)||!V7.visible.has(e.b))continue;const a=nodeMap.get(e.a)?.screen,b=nodeMap.get(e.b)?.screen;if(!a||!b)continue;const hot=hotSet.has(e.a)&&hotSet.has(e.b),mx=(a.x+b.x)/2+(a.y-b.y)*.035,my=(a.y+b.y)/2+(b.x-a.x)*.035;
 c.strokeStyle=hot?'#ffdda0':'#a2b3c5';c.lineWidth=hot?1.15:.55;c.globalAlpha=hot?.25+.45*fade:active?.06:.17;c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(mx,my,b.x,b.y);c.stroke();
 if(hot&&!settings.reduced){const u=(t*.22+i*.17)%1,k=1-u,x=k*k*a.x+2*k*u*mx+u*u*b.x,y=k*k*a.y+2*k*u*my+u*u*b.y;c.globalAlpha=.8;c.drawImage(this.sprites[0],x-4,y-4,8,8);}
 }c.restore();}
};
Universe.prototype.drawWarp=function(c){
 if(!this.flight||settings.reduced||state.paused)return;const u=clamp(this.flight.elapsed/this.flight.duration,0,1),v=Math.sin(u*Math.PI);c.save();c.globalAlpha=v*.25;c.strokeStyle='#f9deaa';c.lineWidth=.8;c.beginPath();
 for(let i=0;i<55;i++){const a=i*2.399,r=(i*73%100)/100*Math.max(this.w,this.h),x=this.cx+Math.cos(a)*r,y=this.cy+Math.sin(a)*r;c.moveTo(x,y);c.lineTo(x+Math.cos(a)*v*35,y+Math.sin(a)*v*35);}c.stroke();c.restore();
};
Universe.prototype.draw=function(){
 v7RefreshGraph();V7.world.clear();const c=this.ctx,t=this.time;c.clearRect(0,0,this.w,this.h);
 if(!this.backCanvas){this.backCanvas=document.createElement('canvas');this.backCanvas.id='nebulaV7';$('#universe').prepend(this.backCanvas);this.back=this.backCanvas.getContext('2d');}
 if(this.backCanvas.width!==Math.round(this.w)||this.backCanvas.height!==Math.round(this.h)){this.backCanvas.width=Math.round(this.w);this.backCanvas.height=Math.round(this.h);}
 const bg=this.back;bg.clearRect(0,0,this.w,this.h);this.drawAtmosphere(bg);bg.fillStyle='#ded9cb';
 for(const s of this.stars){bg.globalAlpha=.15+s.z*.3;bg.fillRect((s.x*this.w+t*(.2+s.z))%this.w,(s.y*this.h+t*.08*s.z)%this.h,s.s,s.s);}bg.globalAlpha=1;
 this.horizonRadius=this.scale*.205;this.drawDust(c,t,this.w<760,settings.quality);
 if(settings.shape==='solar')this.drawSolar(c);else{this.drawBlackHole();this.drawGravity(c);}
 // Small static mesh is projected once, not rebuilt or searched each frame.
 const pts=this.mesh.slice(0,settings.quality==='fluid'?180:300).map(p=>this.project([p.x,p.y,p.z]));c.save();c.strokeStyle='#ddc49d';c.lineWidth=.5;c.globalAlpha=settings.shape==='solar'?.035:.09;c.beginPath();for(const [i,j] of this.meshEdges){if(!pts[i]||!pts[j])continue;c.moveTo(pts[i].x,pts[i].y);c.lineTo(pts[j].x,pts[j].y);}c.stroke();c.restore();
 this.drawNodes(c,t);this.drawComets(c,t);this.drawRoute(c);this.drawWarp(c);
};
// One animation loop. Per-frame transform cache, bounded canvas work, real frame-time adaptation.
Universe.prototype.frame=function(now){
 const elapsed=Math.max(0,now-this.last),dt=Math.min(.05,elapsed/1000);this.last=now;
 if(document.hidden)return;
 if(state.view!=='network'){this.raf=requestAnimationFrame(this.frame);return;}
 this.frameMs=(this.frameMs||16.7)*.95+Math.min(elapsed,80)*.05;
 const active=!state.paused&&!settings.reduced;if(active)this.time+=dt;V7.world.clear();this.stepFlight(dt);
 const ease=1-Math.exp(-dt*9);this.yaw=lerp(this.yaw,this.targetYaw,ease);this.pitch=lerp(this.pitch,this.targetPitch,ease);this.zoom=lerp(this.zoom,this.targetZoom,ease);
 for(const k of ['x','y'])this.smoothPointer[k]=lerp(this.smoothPointer[k],this.pointer[k],ease);
 if(active&&settings.autoRotate&&!this.drag.size&&!state.selected&&now-this.lastDrag>2500)this.targetYaw+=dt*.025;
 this.drawYaw=this.yaw+(settings.reduced?0:this.smoothPointer.x*.075);this.drawPitch=this.pitch+(settings.reduced?0:this.smoothPointer.y*.07);
 this.cosY=Math.cos(this.drawYaw);this.sinY=Math.sin(this.drawYaw);this.cosP=Math.cos(this.drawPitch);this.sinP=Math.sin(this.drawPitch);
 const open=state.selected&&!this.flight&&this.w>760,available=open?this.w-this.readerWidth-30:this.w;
 this.cx=lerp(this.baseCx||available*.53,available*(this.w<760?.5:.54),ease);this.baseCx=this.cx;this.cy=this.h*.53;
 const radiusMax=settings.shape==='solar'?Math.max(1.65,...[...V7.solar.values()].filter(b=>b.depth===1).map(b=>b.radius+.35)):Math.max(1.35,...nodeObjects.map(n=>n.radius));
 this.scale=Math.min(available*(this.w<760?.72:.78),this.h*(this.w<760?.72:.86))/radiusMax*Math.max(.94,this.zoom);this.offsetCamera(ease);
 this.bhMix=lerp(this.bhMix,settings.shape==='blackhole'?1:0,ease);this.activity=lerp(this.activity,0,dt*1.8);
 const sig=[this.time.toFixed(3),this.yaw.toFixed(4),this.pitch.toFixed(4),this.zoom.toFixed(4),this.cx.toFixed(1),this.cy.toFixed(1),this.bhMix.toFixed(3),this.smoothPointer.x.toFixed(3),this.smoothPointer.y.toFixed(3),state.selected,state.hovered,state.graphRevision,settings.shape,settings.glow,settings.density,settings.links,settings.palette,settings.quality,V7.cursor,V7.focus,this.w,this.h].join('|');
 if(sig!==this.lastSignature&&now-this.lastRenderedAt>=(settings.reduced?65:0)){this.lastSignature=sig;this.lastRenderedAt=now;const start=performance.now();this.draw();this.renderMs=this.renderMs*.9+(performance.now()-start)*.1;this.frames++;}
 if(active&&now-(this.lastAdapt||0)>1000){this.lastAdapt=now;const bad=this.frameMs>27||this.renderMs>16,good=this.frameMs<19&&this.renderMs<8;this.budgetFactor=clamp((this.budgetFactor||1)+(bad?-.12:good?.035:0),.35,1);}
 this.raf=requestAnimationFrame(this.frame);
};
