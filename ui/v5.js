/* V5: cinematic navigation and procedural depth. No additional Notion requests. */
function routeBetween(fromId,toId){
 const to=ancestors(toId).map(p=>p.id),from=ancestors(fromId).map(p=>p.id);
 if(!to.length)return [];
 let common=0;while(common<to.length&&common<from.length&&to[common]===from[common])common++;
 // Different trees have no fabricated Notion link: start at the destination root.
 if(!common)return to;
 return [...from.slice(common-1).reverse(),...to.slice(common)];
}
const easeFlight=t=>t*t*(3-2*t);
const baseFocus=Universe.prototype.focus,baseReset=Universe.prototype.reset,baseDraw=Universe.prototype.draw;
Universe.prototype.cancelFlight=function(){
 this.flight=null;this.route=null;document.body.classList.remove('in-transit');
 const hud=$('#travelHud');if(hud)hud.hidden=true;
 for(const n of nodeObjects)n.el.classList.remove('on-path','flight-target');
};
Universe.prototype.reset=function(animate=true){this.cancelFlight();this.lastTarget=null;baseReset.call(this,animate);};
Universe.prototype.focus=function(id){
 if(!nodeMap.has(id))return;
 const route=routeBetween(this.lastTarget,id);this.cancelFlight();this.lastTarget=id;
 baseFocus.call(this,id);this.route={ids:route,target:id,arrivedAt:null};
 for(const n of nodeObjects){n.el.classList.toggle('on-path',route.includes(n.id));n.el.classList.toggle('flight-target',n.id===id);}
 let hud=$('#travelHud');
 if(!hud){hud=document.createElement('div');hud.id='travelHud';hud.setAttribute('role','status');hud.setAttribute('aria-live','polite');hud.innerHTML='<span class="travel-kicker">TRAVERSÉE DU RÉSEAU</span><div class="travel-path"></div><div class="travel-track"><i></i></div>';$('#universe').append(hud);}
 hud.querySelector('.travel-path').replaceChildren();
 route.forEach((key,i)=>{if(i){const sep=document.createElement('span');sep.textContent='›';sep.className='travel-separator';hud.querySelector('.travel-path').append(sep);}const s=document.createElement('span');s.textContent=store.get(key)?.title||'';s.dataset.hop=i;hud.querySelector('.travel-path').append(s);});
 const target=this.world(nodeMap.get(id));
 if(settings.reduced||state.paused||state.view!=='network'){
  this.targetFocus=target.map(x=>x*.72);this.targetZoom=this.w<760?1.05:1.28;
  this.route.arrivedAt=this.time;hud.hidden=true;return;
 }
 this.flight={ids:route,target:id,elapsed:0,duration:Math.min(3.2,1.35+Math.max(1,route.length-1)*.43),fromFocus:this.focusPoint.slice(),fromZoom:this.zoom,lastHop:-1};
 hud.hidden=false;document.body.classList.add('in-transit');this.activity=1;
};
Universe.prototype.stepFlight=function(dt){
 const f=this.flight;if(!f)return;
 if(settings.reduced){f.elapsed=f.duration;}
 else if(!state.paused&&state.view==='network')f.elapsed+=dt;
 if(state.view!=='network'||!nodeMap.has(f.target)){this.cancelFlight();return;}
 const u=clamp(f.elapsed/f.duration,0,1),v=easeFlight(u),target=this.world(nodeMap.get(f.target));
 this.targetZoom=lerp(f.fromZoom,this.w<760?1.07:1.28,v)+Math.sin(Math.PI*u)*.13;
 this.targetFocus=target.map((x,i)=>lerp(f.fromFocus[i],x*.72,v));
 this.activity=Math.max(this.activity,Math.sin(Math.PI*u)*.8);
 const hop=Math.min(f.ids.length-1,Math.floor(u*Math.max(1,f.ids.length-1)));
 const hud=$('#travelHud');if(hud){hud.style.setProperty('--progress',String(u));if(hop!==f.lastHop){f.lastHop=hop;for(const el of hud.querySelectorAll('[data-hop]'))el.classList.toggle('reached',+el.dataset.hop<=hop);}}
 if(u>=1){this.route.arrivedAt=this.time;this.flight=null;document.body.classList.remove('in-transit');this.pulses.push({id:f.target,born:this.time});this.activity=.8;}
};
Universe.prototype.offsetCamera=function(ease){
 for(let i=0;i<3;i++)this.focusPoint[i]=lerp(this.focusPoint[i],this.targetFocus[i],ease);
 const originX=this.cx,originY=this.cy,p=this.project(this.focusPoint);
 this.cx=originX-(p.x-originX);this.cy=originY-(p.y-originY);
};
Universe.prototype.makeNebula=function(){
 const can=document.createElement('canvas');can.width=can.height=900;const c=can.getContext('2d'),rnd=seeded(88513);
 // Texture generated once. Per frame only two inexpensive compositing passes.
 c.globalCompositeOperation='lighter';
 for(let arm=0;arm<4;arm++)for(let j=0;j<20;j++){
  const t=j/20,a=arm*TAU/4+t*2.7,r=80+t*315,x=450+Math.cos(a)*r,y=450+Math.sin(a)*r;
  const size=20+rnd()*65,g=c.createRadialGradient(x,y,0,x,y,size);
  g.addColorStop(0,arm%2?'rgba(75,109,158,.07)':'rgba(150,106,65,.06)');g.addColorStop(.4,'rgba(96,90,120,.028)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2);
 }
 for(let i=0;i<4500;i++){
  const r=50+Math.pow(rnd(),.7)*355,a=rnd()*TAU+Math.log(r+1)*1.6,x=450+Math.cos(a)*r,y=450+Math.sin(a)*r;
  c.globalAlpha=.04+rnd()*.12;c.fillStyle=i%3?'#7d92ac':'#dfbb7e';c.fillRect(x,y,.5+rnd()*.6,.5+rnd()*.6);
 }
 this.nebula=can;
};
Universe.prototype.drawAtmosphere=function(c){
 if(!this.nebula)this.makeNebula();
 c.save();c.translate(this.cx,this.cy);c.rotate(this.time*.008+this.drawYaw*.05);c.globalCompositeOperation='screen';
 const size=this.scale*4.05;c.globalAlpha=settings.glow*.83;c.drawImage(this.nebula,-size/2,-size/2,size,size);
 c.rotate(-this.time*.015-.8);c.globalAlpha=.35*settings.glow;c.drawImage(this.nebula,-size*.59,-size*.43,size*1.1,size*.94);c.restore();
};
Universe.prototype.drawGravity=function(c){
 const t=this.time;if(settings.shape!=='blackhole')return;
 c.save();c.globalCompositeOperation='lighter';
 for(let band=0;band<9;band++){
  const r=.30+band*.112,a=t*(.035+1/(band+2)*.10)+band*1.7;
  c.strokeStyle=band<3?'#e7c98e':'#8eafc5';c.lineWidth=band<2?.8:.45;c.globalAlpha=(band<3?.14:.06)*settings.glow;
  c.beginPath();for(let j=0;j<=32;j++){const v=a+j*.022,rr=r+j*.0007,p=this.project([Math.cos(v)*rr,Math.sin(v)*rr,Math.sin(v*2+band)*.04]);j?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);}c.stroke();
 }
 // Curved grazing particles, accelerating towards the horizon.
 const streams=settings.quality==='fluid'?16:26;
 for(let i=0;i<streams;i++){
  const cycle=(t*(.035+(i%3)*.008)+i*.618)%1,r=.24+(1-cycle)*1.55,a=i*2.399+cycle*3.1;
  const p=this.project([Math.cos(a)*r,Math.sin(a)*r,.04*Math.sin(i)]);
  if(Math.hypot(p.x-this.cx,p.y-this.cy)<this.horizonRadius*1.14)continue;
  c.globalAlpha=Math.sin(cycle*Math.PI)*.65*settings.glow;c.strokeStyle='#c9dbe6';c.lineWidth=.65;c.beginPath();c.moveTo(p.x,p.y);
  for(let j=1;j<=6;j++){const rr=r+j*.005,aa=a-j*.007,q=this.project([Math.cos(aa)*rr,Math.sin(aa)*rr,.04*Math.sin(i)]);c.lineTo(q.x,q.y);}c.stroke();
  c.drawImage(this.sprites[i%3],p.x-3,p.y-3,6,6);
 }
 c.restore();
};
Universe.prototype.drawRoute=function(c){
 const route=this.route;if(!route||!route.ids.length)return;
 const f=this.flight,age=route.arrivedAt===null?0:this.time-route.arrivedAt;
 const p=f?clamp(f.elapsed/f.duration,0,1):1,fade=f?1:Math.max(.24,1-age*.24);
 if(!f&&age>3){const hud=$('#travelHud');if(hud)hud.hidden=true;}
 const nodes=route.ids.map(id=>nodeMap.get(id)).filter(Boolean);if(!nodes.length)return;
 const total=Math.max(1,nodes.length-1),segment=Math.min(total-1,Math.floor(p*total));
 const point=(a,b,u)=>{const k=1-u,mx=(a.x+b.x)/2+(a.y-b.y)*.035,my=(a.y+b.y)/2+(b.x-a.x)*.035;return {x:k*k*a.x+2*k*u*mx+u*u*b.x,y:k*k*a.y+2*k*u*my+u*u*b.y};};
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<nodes.length-1;i++){
  const a=nodes[i].screen,b=nodes[i+1].screen,portion=clamp(p*total-i,0,1);
  c.lineWidth=.8;c.strokeStyle='#b8d2dc';c.globalAlpha=.18*fade;c.beginPath();c.moveTo(a.x,a.y);const mid=point(a,b,.5);c.quadraticCurveTo(2*mid.x-(a.x+b.x)/2,2*mid.y-(a.y+b.y)/2,b.x,b.y);c.stroke();
  if(portion<=0)continue;
  for(const [width,alpha] of [[10,.045],[5,.09],[1.5,.87]]){
   c.lineWidth=width;c.globalAlpha=alpha*fade;c.strokeStyle=i===segment?'#d9f3ff':'#e9d8b8';c.beginPath();
   for(let j=0;j<=30;j++){const q=point(a,b,portion*j/30);j?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y);}c.stroke();
  }
 }
 if(f&&nodes.length>1){
  const a=nodes[segment].screen,b=nodes[Math.min(segment+1,nodes.length-1)].screen,u=p*total-segment;
  for(let j=10;j>=0;j--){const q=point(a,b,clamp(u-j*.016,0,1)),sz=j?7:44;c.globalAlpha=j?.3*(1-j/12):.92;c.drawImage(this.sprites[j?1:0],q.x-sz/2,q.y-sz/2,sz,sz);}
 }
 const destination=nodes[nodes.length-1].screen;
 if(!f){const burst=Math.max(0,1-age/1.5),sz=36+burst*45;c.globalAlpha=.40+burst*.55;c.drawImage(this.sprites[0],destination.x-sz/2,destination.y-sz/2,sz,sz);if(burst){c.globalAlpha=burst*.8;c.lineWidth=1;c.strokeStyle='#f9e4b7';c.beginPath();c.arc(destination.x,destination.y,10+(1-burst)*46,0,TAU);c.stroke();}}
 c.restore();
};
Universe.prototype.draw=function(){
 baseDraw.call(this);this.drawGravity(this.ctx);this.drawRoute(this.ctx);
 // Adapt only decorative particles, never remove a page or a relationship.
 if(this.frames%60===0&&this.frames>60){const target=this.renderMs>16?.62:this.renderMs>11?.82:1;this.budgetFactor=lerp(this.budgetFactor||1,target,.25);}
};
// Navigation out of the scene cannot leave a hidden reader or a stale flight behind.
const showViewV4=showView;
showView=function(view){universe.cancelFlight();return showViewV4(view);};
