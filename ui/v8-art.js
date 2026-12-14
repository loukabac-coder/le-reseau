/* V8 art direction: spatial islands, luminous stars and physically shaded procedural bodies.
   Operates on the existing graph and renderer. No additional data source. */
const V8={revision:-1,points:new Map(),clouds:new Map(),stars:new Map(),textures:new Map(),discs:new Map(),metrics:{},geometry:null,anchors:new Map()};
const V8COL=['#ffc47b','#a695ff','#65e8c1','#6ad9ff','#ff779c','#ffdc99'];
const V8POS={
 galaxy:[[-.98,-.31,.20],[.64,-.61,-.31],[1.02,.30,.22],[-.72,.52,-.32],[.30,.65,.30],[.04,-.04,.12]],
 blackhole:[[-1.02,-.36,.18],[.65,-.64,-.32],[1.05,.26,.22],[-.62,.49,-.32],[.30,.68,.30],[.12,-.35,.22]],
 brain:[[-.72,-.38,.24],[.63,-.52,-.30],[.68,.37,.31],[-.68,.40,-.33],[-.10,.62,.18],[.13,-.08,.38]]
};
GROUPS.forEach((g,i)=>{g.color=V8COL[i];});
const v8rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function v8hash(value){let h=2166136261;for(const c of String(value)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
function v8Refresh(){
 if(V8.revision===state.graphRevision)return;
 v7RefreshGraph();V8.revision=state.graphRevision;V8.points.clear();V8.anchors.clear();V8.discs.clear();V8.textures.clear();
 const groups=GROUPS.map(g=>nodeObjects.filter(n=>store.get(n.id)?.group===g.id));
 groups.forEach((list,k)=>{
  list.sort((a,b)=>(a.id===GROUPS[k].id?-1:b.id===GROUPS[k].id?1:a.depth-b.depth)||a.id.localeCompare(b.id));
  if(list.length)V8.anchors.set(k,list[0].id);
  list.forEach((n,i)=>{
   const rnd=seeded(v8hash(n.id));const az=i*2.399963+rnd()*.15,z=(i===0?0:Math.sin(i*2.147)*.78),r=n.id===V8.anchors.get(k)?0:.105+.245*Math.sqrt((i+.6)/Math.max(1,list.length));
   const q=Math.sqrt(1-z*z);
   V8.points.set(n.id,{k,local:[Math.cos(az)*r*q,Math.sin(az)*r*q*.85,z*r],phase:rnd()*TAU});
   n.el.style.setProperty('--c',V8COL[k]);n.el.classList.toggle('v8-hub',n.id===V8.anchors.get(k));
  });
 });
 // Stable, spaced planetary rings. Lunes of the same parent share no identical orbit.
 for(const b of V7.solar.values())if(b.depth>1){b.radius=Math.max(.055,.185/Math.pow(1.65,b.depth-2))*(1+Math.floor(b.index/5)*.24+(b.index%2)*.10);b.tilt=.28+(b.index%5)*.21;}
}
function v8Hubs(t,shape){
 const positions=V8POS[shape]||V8POS.galaxy;
 return positions.map((p,i)=>{const a=t*.013+i*1.7;return [p[0]+.025*Math.sin(a),p[1]+.025*Math.cos(a*1.3),p[2]+.025*Math.sin(a*.8)];});
}
const v8OldShape=Universe.prototype.changeShape;
Universe.prototype.changeShape=function(shape){this.v8Hubs=null;return v8OldShape.call(this,shape);};
const v8OldWorld=Universe.prototype.world;
Universe.prototype.world=function(n){
 if(!n||!V8POS[settings.shape])return v8OldWorld.call(this,n);
 v8Refresh();if(V7.world.has(n.id))return V7.world.get(n.id);
 const p=V8.points.get(n.id);if(!p)return v8OldWorld.call(this,n);
 const hub=(this.v8Hubs||v8Hubs(this.time,settings.shape))[p.k],a=this.time*.026+p.k*.15;
 const cs=Math.cos(a),sn=Math.sin(a),v=p.local;
 const xyz=[hub[0]+v[0]*cs-v[2]*sn,hub[1]+v[1]+Math.sin(this.time*.23+p.phase)*.008,hub[2]+v[0]*sn+v[2]*cs];
 V7.world.set(n.id,xyz);return xyz;
};
function v8Sprite(color){
 if(V8.stars.has(color))return V8.stars.get(color);
 const can=document.createElement('canvas');can.width=can.height=96;const c=can.getContext('2d'),[r,g,b]=v8rgb(color);
 const grd=c.createRadialGradient(48,48,0,48,48,48);
 grd.addColorStop(0,'rgba(255,255,255,1)');grd.addColorStop(.055,'rgba(255,255,255,.98)');grd.addColorStop(.14,'rgba('+[r,g,b,.86]+')');grd.addColorStop(.35,'rgba('+[r,g,b,.19]+')');grd.addColorStop(.65,'rgba('+[r,g,b,.038]+')');grd.addColorStop(1,'transparent');
 c.fillStyle=grd;c.fillRect(0,0,96,96);V8.stars.set(color,can);return can;
}
function v8Noise(seed){
 const rand=seeded(seed),levels=[5,11,23,47,83].map(n=>({n,a:Float32Array.from({length:n*n},rand)}));
 return (u,v)=>{let out=0,w=0,amp=.56;for(const {n,a} of levels){
  let x=((u%1+1)%1)*n,y=((v%1+1)%1)*n,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  const x1=(ix+1)%n,y1=(iy+1)%n;
  out+=lerp(lerp(a[iy*n+ix],a[iy*n+x1],fx),lerp(a[y1*n+ix],a[y1*n+x1],fx),fy)*amp;w+=amp;amp*=.53;
 }return out/w;};
}
function v8Cloud(k){
 if(V8.clouds.has(k))return V8.clouds.get(k);
 const can=document.createElement('canvas');can.width=can.height=240;const c=can.getContext('2d'),img=c.createImageData(240,240),rgb=v8rgb(V8COL[k]),noise=v8Noise(88219+k*374);
 for(let y=0;y<240;y++)for(let x=0;x<240;x++){
  const u=(x-119.5)/120,v=(y-119.5)/120,r=Math.hypot(u,v);if(r>1)continue;
  const a=Math.atan2(v,u),n=noise(x/240,y/240),n2=noise(x/240+.37,y/240+.23);
  const arm=.38+.62*Math.pow(.5+.5*Math.cos(a*3-r*8+n*4),2);
  const core=Math.exp(-r*r*19),cloud=Math.pow(Math.max(0,1-r),1.2)*Math.pow(clamp((n-.24)*1.8,0,1),2.3)*(.5+.5*arm);
  const wisps=Math.pow(Math.max(0,1-r),2)*Math.pow(n2,4);
  const i=(y*240+x)*4;for(let j=0;j<3;j++)img.data[i+j]=lerp(rgb[j],245,core*.60);
  img.data[i+3]=255*clamp(cloud*.78+core*.34+wisps*.25,0,.70);
 }c.putImageData(img,0,0);
 // Dense sub-pixel stellar dust baked once into a slowly rotating texture.
 const random=seeded(91201+k*739);c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<380;i++){const a=random()*TAU,r=Math.pow(random(),1.7)*106,x=120+Math.cos(a+r*.021)*r,y=120+Math.sin(a+r*.021)*r*.80;
  const bright=random(),size=bright>.97?3:bright>.85?1.5:.65; c.globalAlpha=(.15+.60*bright)*(1-.70*r/106);
  if(bright>.97)c.drawImage(v8Sprite(V8COL[k]),x-4,y-4,8,8);else{c.fillStyle=bright>.85?'#fffae8':V8COL[k];c.fillRect(x,y,size,size);}
 }c.restore();V8.clouds.set(k,can);return can;
}
function v8Weights(){
 const out=new Float32Array(6);for(const n of nodeObjects){if(!V7.visible.has(n.id))continue;const p=V8.points.get(n.id);if(p)out[p.k]=1;}
 const hot=state.hovered||state.selected||(V7.keyboard?V7.cursor:null),p=V8.points.get(hot);if(p&&!V7.focus){for(let i=0;i<6;i++)if(i!==p.k)out[i]*=.38;}
 return out;
}
const v8OldAtmos=Universe.prototype.drawAtmosphere;
Universe.prototype.drawAtmosphere=function(c){
 if(!V8POS[settings.shape]){v8OldAtmos.call(this,c);return;}
 v8Refresh();const hubs=this.v8Hubs=v8Hubs(this.time,settings.shape),weights=v8Weights(),t=this.time;
 const pp=hubs.map((p,k)=>({k,p:this.project(p)})).sort((a,b)=>a.p.z-b.p.z);
 // Avoid blocking the opening frame while all six nebula textures are generated.
 const missing=pp.find(({k})=>weights[k]&&!V8.clouds.has(k));if(missing)v8Cloud(missing.k);
 if(pp.some(({k})=>weights[k]&&!V8.clouds.has(k)))this.lastSignature='';
 c.save();c.globalCompositeOperation='screen';
 for(const {k,p} of pp){if(!weights[k])continue;const size=this.scale*(.92+.045*Math.sin(t*.16+k))*p.p;
  c.save();c.translate(p.x,p.y);c.rotate(k*.8+t*.012+this.drawYaw*.22);
  const cloud=V8.clouds.get(k)||v8Sprite(V8COL[k]);
  c.globalAlpha=clamp(settings.glow*.94*weights[k],0,1);c.drawImage(cloud,-size/2,-size/2,size,size);
  if(settings.quality!=='fluid'){c.rotate(-.8-t*.018);c.globalAlpha=.32*weights[k]*settings.glow;c.drawImage(cloud,-size*.53,-size*.38,size*1.06,size*.76);}
  c.restore();
 }
 c.restore();
};
const v8OldDust=Universe.prototype.drawDust;
Universe.prototype.drawDust=function(c,t,mobile,quality){
 v8Refresh();const hubs=this.v8Hubs=v8Hubs(t,settings.shape),weights=v8Weights();
 if(this.gpuDust){
  const {gl,p,u}=this.gpuDust;gl.useProgram(p);
  gl.uniform3fv(u['hubs[0]'],new Float32Array(hubs.flat()));
  gl.uniform3fv(u['clusterColors[0]'],new Float32Array(V8COL.flatMap(h=>v8rgb(h).map(x=>x/255))));
  gl.uniform1fv(u['clusterWeights[0]'],weights);v8OldDust.call(this,c,t,mobile,quality);return;
 }
 if(!V8POS[settings.shape]){v8OldDust.call(this,c,t,mobile,quality);return;}
 const count=Math.floor((quality==='cinema'?3200:quality==='balanced'?2400:1700)*settings.density*(mobile?.68:1)*(this.budgetFactor||1));this.particleCount=count;
 const p={};c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<count;i++){
  const d=this.dust[i],k=Math.min(5,Math.floor(d.s*6)),f=d.s*6-k,bright=(d.s*19.173)%1,z=d.z*2,q=Math.sqrt(Math.max(0,1-z*z));
  let a=d.a+t*(.022+.048/(d.r+.3)),r=.035+Math.pow(d.r,1.52)*.49,hub=hubs[k],w=weights[k],color=V8COL[k];
  if(f<.16){hub=[0,0,0];r=.65+d.r*2.7;w=.26;color='#dcc5a1';}else a+=r*7+Math.floor(f*3)*TAU/3;
  if(!w)continue;
  this.projectXYZ(hub[0]+Math.cos(a)*r*q,hub[1]+Math.sin(a)*r*q*(f<.16?1:.73),hub[2]+z*r*.96,p);
  if(p.x<0||p.y<0||p.x>this.w||p.y>this.h)continue;
  if(settings.shape==='blackhole'){const dx=p.x-this.cx,dy=p.y-this.cy,rr=Math.hypot(dx,dy),h=this.horizonRadius;if(rr<h*1.03)continue;if(rr<h*3.4){const f=1+.22*Math.exp(-Math.pow((rr-h*1.35)/h,2));p.x=this.cx+dx*f;p.y=this.cy+dy*f;}}
  c.globalAlpha=clamp((.28+.58*bright)*w*settings.glow*(.8+.2*Math.sin(t*.6+d.phase)),0,1);
  if(bright>.89){const size=(bright>.98?20:8)*p.p;c.drawImage(v8Sprite(color),p.x-size/2,p.y-size/2,size,size);}
  else{c.fillStyle=color;const size=(.7+bright*.75)*p.p;c.fillRect(p.x,p.y,size,size);}
 }c.restore();
};
// Planet texture maps are generated once. Lighting is recomputed from actual projected
// direction to the Sun, at bounded refresh rate, rather than a fixed gradient sticker.
const V8PLANETS=[[.15,.42,.55],[.62,.36,.19],[.32,.48,.66],[.63,.24,.14],[.40,.28,.59],[.48,.57,.40],[.63,.56,.45]];
function v8Texture(id,b){
 if(V8.textures.has(id))return V8.textures.get(id);
 const W=192,H=96,arr=new Uint8ClampedArray(W*H*3),noise=v8Noise(v8hash(id)),base=V8PLANETS[b.index%V8PLANETS.length],gas=b.depth===1&&b.index%3===2,earth=b.depth===1&&b.index%3===0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=x/W,v=y/H,n=noise(u,v),n2=noise(u+.27,v+.37),i=(y*W+x)*3;
  let rgb;
  if(b.depth===0){const hot=clamp((n-.26)*2.1,0,1),cell=Math.pow(clamp((n2-.36)*2.3,0,1),2);rgb=[1,.27+.58*hot+.13*cell,.035+.40*hot+.24*cell];}
  else if(gas){const band=.50+.5*Math.sin(v*TAU*7+n*.9+Math.sin(u*TAU*3)*.17),detail=.68+.45*n;rgb=base.map((q,j)=>clamp((q*(.65+.55*band)+[.30,.21,.10][j]*band)*detail,0,1));}
  else if(earth){const land=n>.52,cloud=clamp((n2-.61)*4,0,.65);rgb=(land?[.22+.22*n,.33+.15*n,.20+.11*n]:[.035,.13+.14*n,.24+.26*n]).map(q=>lerp(q,.94,cloud));}
  else{const shade=.48+.95*n,crater=1-.23*Math.pow(Math.max(0,1-Math.abs(n2-.48)*17),5);rgb=base.map(q=>q*shade*crater);}
  for(let j=0;j<3;j++)arr[i+j]=255*clamp(rgb[j],0,1);
 }const tex={arr,W,H,earth,gas};V8.textures.set(id,tex);return tex;
}
function v8Sphere(){
 if(V8.geometry)return V8.geometry;
 const S=112,coords=[];for(let y=0;y<S;y++)for(let x=0;x<S;x++){const nx=(x+.5-S/2)/(S*.475),ny=(y+.5-S/2)/(S*.475),rr=nx*nx+ny*ny;if(rr>=1)continue;const nz=Math.sqrt(1-rr);
 coords.push({i:(y*S+x)*4,nx,ny,nz,u:.5+Math.atan2(nx,nz)/TAU,v:.5+Math.asin(ny)/Math.PI,edge:clamp((1-rr)*80,0,1)});}
 return V8.geometry={S,coords};
}
function v8Disc(id,b,lx,ly,t){
 const {S,coords}=v8Sphere(),sun=b.depth===0,angle=Math.atan2(ly,lx);
 let cached=V8.discs.get(id);const phase=Math.floor(t*(sun?6:2)),angleKey=Math.floor((angle+Math.PI)*10);
 if(cached&&((cached.phase===phase&&cached.angle===angleKey)||t-cached.t<(b.depth>1?3:.32)))return cached.canvas;
 const tex=v8Texture(id,b);let can=cached?.canvas;if(!can){can=document.createElement('canvas');can.width=can.height=S;}
 const c=can.getContext('2d'),img=c.createImageData(S,S),spin=t*(sun?.018:.009),len=Math.hypot(lx,ly)||1;
 const sx=lx/len*.92,sy=ly/len*.92,sz=.39;
 for(const {i,nx,ny,nz,u,v,edge} of coords){
  const X=Math.floor(((u+spin)%1+1)%1*tex.W),Y=Math.min(tex.H-1,Math.floor(v*tex.H)),j=(Y*tex.W+X)*3;
  const dot=Math.max(0,nx*sx+ny*sy+nz*sz),illum=sun?.86+.14*nz:.085+.91*Math.pow(dot,.90),rim=sun?.13*Math.pow(1-nz,2):Math.pow(1-nz,3)*Math.max(0,dot)*.38;
  img.data[i]=clamp(tex.arr[j]*illum+rim*(sun?255:116),0,255);img.data[i+1]=clamp(tex.arr[j+1]*illum+rim*(sun?182:170),0,255);img.data[i+2]=clamp(tex.arr[j+2]*illum+rim*(sun?70:220),0,255);img.data[i+3]=255*edge;
 }c.putImageData(img,0,0);V8.discs.set(id,{canvas:can,t,phase,angle:angleKey});return can;
}
function v8FallbackDisc(b){
 const key='fallback:'+b.depth+':'+b.index%7;
 if(V8.stars.has(key))return V8.stars.get(key);
 const can=document.createElement('canvas');can.width=can.height=96;const c=can.getContext('2d'),rgb=b.depth===0?[255,185,69]:V8PLANETS[b.index%7].map(x=>Math.round(x*255));
 const g=c.createRadialGradient(31,27,0,48,48,47);g.addColorStop(0,'#fff5d8');g.addColorStop(.24,'rgb('+rgb.join(',')+')');g.addColorStop(.72,'rgb('+rgb.map(x=>Math.round(x*.48)).join(',')+')');g.addColorStop(1,'#080c14');
 c.fillStyle=g;c.beginPath();c.arc(48,48,46,0,TAU);c.fill();V8.stars.set(key,can);return can;
}
function v8Rings(c,r,front){
 for(let k=0;k<8;k++){const a=front?0:Math.PI,b=front?Math.PI:TAU;c.strokeStyle=k===3?'#3b342e':k%2?'#ddc9aa':'#a98c65';c.lineWidth=r*(k===3?.07:.05);c.globalAlpha=k===3?.42:.42+.04*k;c.beginPath();c.ellipse(0,0,r*(1.37+k*.10),r*(.43+k*.033),0,a,b);c.stroke();}
}
Universe.prototype.drawSolar=function(c){
 v8Refresh();const t=this.time,sun=this.project([0,0,0]),ordered=[];
 c.save();
 // Each orbit is tied to its actual Notion parent.
 for(const [id,b] of V7.solar){if(!b.depth||!V7.visible.has(id))continue;const parent=nodeMap.get(store.get(id)?.parent);if(!parent)continue;const o=this.world(parent);c.strokeStyle=b.depth===1?'#e4be7e':'#aab8c5';c.lineWidth=b.depth===1?.7:.45;c.globalAlpha=b.depth===1?.32:.19;c.beginPath();
  const segments=b.depth===1?52:24;for(let j=0;j<=segments;j++){const a=j/segments*TAU,p=this.project([o[0]+Math.cos(a)*b.radius,o[1]+Math.sin(a)*b.radius*Math.cos(b.tilt),o[2]+Math.sin(a)*b.radius*Math.sin(b.tilt)]);j?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);}c.stroke();
 }
 for(const n of nodeObjects){if(!V7.visible.has(n.id))continue;const b=V7.solar.get(n.id);if(!b)continue;ordered.push({n,b,p:this.project(this.world(n))});}
 ordered.sort((a,b)=>a.p.z-b.p.z);
 // Generate at most one expensive sphere raster per frame. Prioritize visible planets
 // over moons. Keep the existing raster until its next update is due.
 const candidates=ordered.filter(({p})=>p.x>-80&&p.x<this.w+80&&p.y>-80&&p.y<this.h+80).sort((a,b)=>a.b.depth-b.b.depth);
 let pending=candidates.find(({n})=>!V8.discs.has(n.id));
 if(!pending&&candidates.length){this.v8PlanetCursor=((this.v8PlanetCursor||0)+1)%candidates.length;pending=candidates[this.v8PlanetCursor];}
 if(pending){const {n,b,p}=pending;v8Disc(n.id,b,sun.x-p.x,sun.y-p.y,t);}
 if(candidates.some(({n})=>!V8.discs.has(n.id)))this.lastSignature='';
 for(const {n,b,p} of ordered){
  const isSun=b.depth===0,base=isSun?49:b.depth===1?16+(b.index%4)*2.5:b.depth===2?6.6:4.3;
  const r=base*(this.w<760?.64:1)*clamp(p.p,.66,1.75)*clamp(Math.sqrt(this.zoom),.9,1.45);
  n.bodyRadius=r;n.el.style.width=n.el.style.height=Math.max(this.w<760?48:44,Math.ceil(r*2+10))+'px';
  if(p.x<-r*4||p.x>this.w+r*4||p.y<-r*4||p.y>this.h+r*4)continue;
  c.save();c.translate(p.x,p.y);c.globalAlpha=1;
  if(isSun){c.globalCompositeOperation='lighter';const size=r*(5.6+.15*Math.sin(t*.8));c.globalAlpha=.90;c.drawImage(v8Sprite('#ffb54f'),-size/2,-size/2,size,size);c.globalAlpha=.52;c.drawImage(v8Sprite('#ffe39a'),-r*1.6,-r*1.6,r*3.2,r*3.2);c.globalCompositeOperation='source-over';}
  const ring=b.depth===1&&b.index%3===2;if(ring){c.save();c.rotate(-.36+b.index*.12+Math.sin(this.drawYaw)*.22);v8Rings(c,r,false);c.restore();}
  c.globalAlpha=1;c.drawImage(V8.discs.get(n.id)?.canvas||v8FallbackDisc(b),-r*1.053,-r*1.053,r*2.106,r*2.106);
  if(isSun){c.globalCompositeOperation='lighter';for(let j=0;j<17;j++){const a=j*TAU/17+t*.09,len=r*(1.05+.19*(.5+.5*Math.sin(t*.66+j*2.7)));c.globalAlpha=.15+.16*(.5+.5*Math.sin(j+t));c.strokeStyle=j%3?'#ffbf6a':'#fff0c4';c.lineWidth=.85;c.beginPath();c.moveTo(Math.cos(a)*r*.95,Math.sin(a)*r*.95);c.quadraticCurveTo(Math.cos(a+.15)*len,Math.sin(a+.15)*len,Math.cos(a+.27)*r,Math.sin(a+.27)*r);c.stroke();}}
  if(isSun&&!settings.reduced){
  c.globalCompositeOperation='lighter';for(let j=0;j<20;j++){const cycle=(t*(.09+j%3*.025)+j*.618033)%1,a=j*2.399963+cycle*.5,rad=r*(1.02+cycle*.83),x=Math.cos(a)*rad,y=Math.sin(a)*rad;const size=3+(1-cycle)*5;c.globalAlpha=(1-cycle)*.46;c.drawImage(v8Sprite('#ffd88b'),x-size/2,y-size/2,size,size);}
 }
 else if(b.depth===1){const a=Math.atan2(sun.y-p.y,sun.x-p.x);c.globalCompositeOperation='lighter';c.strokeStyle=b.index%3===0?'#99dafa':'#e9b982';c.globalAlpha=.32;c.lineWidth=1.3;c.beginPath();c.arc(0,0,r*1.014,a-1.15,a+1.15);c.stroke();}
  if(ring){c.globalCompositeOperation='source-over';c.save();c.rotate(-.36+b.index*.12+Math.sin(this.drawYaw)*.22);v8Rings(c,r,true);c.restore();}
  c.restore();
 }
 c.restore();
};
// Draw luminous true page nodes, keeping the hit targets and all existing labels.
const v8OldNodes=Universe.prototype.drawNodes;
Universe.prototype.drawNodes=function(c,t){
 v8OldNodes.call(this,c,t);if(settings.shape==='solar')return;
 c.save();c.globalCompositeOperation='lighter';
 for(const n of nodeObjects){
  if(!V7.visible.has(n.id)||n.el.style.visibility==='hidden')continue;
  const k=V8.points.get(n.id)?.k??0,p=n.screen,active=n.id===state.selected||n.id===state.hovered||n.id===V7.cursor&&V7.keyboard,hub=n.id===V8.anchors.get(k);
  const size=(hub?82:active?52:32)*clamp(p.p,.65,1.55)*(1+.045*Math.sin(t*1.4+n.index));
  const dim=Number(n.el.style.opacity||1);c.globalAlpha=clamp((hub?.92:active?.94:.58)*settings.glow*dim,0,1);
  c.drawImage(v8Sprite(V8COL[k]),p.x-size/2,p.y-size/2,size,size);
  if(hub){c.globalAlpha=.22*dim;c.strokeStyle=V8COL[k];c.lineWidth=.65;c.beginPath();c.arc(p.x,p.y,11,0,TAU);c.stroke();}
 }
 c.restore();
};
const v8OldFlight=Universe.prototype.stepFlight;
Universe.prototype.stepFlight=function(dt){
 const f=this.flight;v8OldFlight.call(this,dt);if(!f||this.flight!==f||f.ids.length<2||state.paused||settings.reduced)return;
 const u=clamp(f.elapsed/f.duration,0,1),seg=clamp(u*(f.ids.length-1),0,f.ids.length-1),i=Math.min(f.ids.length-2,Math.floor(seg)),v=easeFlight(seg-i);
 const a=nodeMap.get(f.ids[i]),b=nodeMap.get(f.ids[i+1]);if(!a||!b)return;
 const A=this.world(a),B=this.world(b),lead=clamp(u*5,0,1);
 this.targetFocus=A.map((x,j)=>lerp(f.fromFocus[j],lerp(x,B[j],v)*.72,easeFlight(lead)));
};
const v8OldDraw=Universe.prototype.draw;
Universe.prototype.draw=function(){
 v8Refresh();this.v8Hubs=v8Hubs(this.time,settings.shape);
 v8OldDraw.call(this);const weights=v8Weights();V8.metrics={groups:Array.from(weights).filter(x=>x>0).length,particles:this.particleCount||0};
};
