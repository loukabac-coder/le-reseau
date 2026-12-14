/* V7 complete: loaded INSIDE the application's closure before UI bindings.
   No Notion API, token, snapshot, or encryption changes. */
const V7 = {revision:-1, cursor:null, focus:null, hot:null, hotAt:0, hoveredSet:new Set(),
  children:new Map(), descendants:new Map(), solar:new Map(), world:new Map(), visible:new Set(),
  sprites:new Map(), root:null, gpu:null, keyboard:false, uiReady:false, transitions:0};
function v7RefreshGraph(){
 if(V7.revision===state.graphRevision)return;
 V7.revision=state.graphRevision;V7.children=new Map();V7.descendants=new Map();V7.solar=new Map();V7.sprites.clear();
 for(const p of store.pages){const parent=p.parent||null;if(!V7.children.has(parent))V7.children.set(parent,[]);V7.children.get(parent).push(p.id);}
 V7.root=store.pages.find(p=>!p.parent&&p.title.trim().toLocaleLowerCase('fr')==='roadmap')?.id||null;
 const walk=id=>{const set=new Set([id]);for(const child of V7.children.get(id)||[])for(const v of walk(child))set.add(v);V7.descendants.set(id,set);return set;};
 for(const id of V7.children.get(null)||[])walk(id);
 if(V7.cursor&&!store.get(V7.cursor))V7.cursor=null;if(V7.focus&&!store.get(V7.focus))V7.focus=null;
 if(V7.root){const assign=(id,depth,index=0,total=1)=>{const n=nodeMap.get(id);const radius=depth===0?0:depth===1?.59+index*.19:Math.max(.055,.20/Math.pow(1.7,depth-2))*(1+(index%2)*.28);
  V7.solar.set(id,{depth,index,total,radius,phase:depth===1?index*2.399+.3:index/Math.max(1,total)*TAU+.6,tilt:.46+Math.sin(index*1.7+depth)*.17});
  const cs=V7.children.get(id)||[];cs.forEach((c,i)=>assign(c,depth+1,i,cs.length));};assign(V7.root,0);}
 v7Visibility();
}
function v7Visibility(){
 V7.visible=new Set(store.pages.filter(p=>(settings.shape!=='solar'||V7.solar.has(p.id))&&(!V7.focus||V7.descendants.get(V7.focus)?.has(p.id))).map(p=>p.id));
 for(const n of nodeObjects){const visible=V7.visible.has(n.id);n.el.classList.toggle('v7-hidden',!visible);n.el.classList.toggle('solar-body',settings.shape==='solar');if(settings.shape!=='solar'){n.el.style.width='';n.el.style.height='';}n.el.tabIndex=visible?0:-1;}
 if(V7.uiReady){const b=$('[data-shape="solar"]');b.disabled=!V7.root;$('#focusV7').classList.toggle('active',!!V7.focus);$('#focusV7').setAttribute('aria-pressed',String(!!V7.focus));$('#focusV7').textContent=V7.focus?'Quitter Focus':'Focus';}
}
function v7HandleSettings(){
 settings.speed=clamp(Number(settings.speed)||1,.25,3);settings.immersive=!!settings.immersive;
 $('#speedRange').value=settings.speed;$('#speedValue').textContent=settings.speed.toLocaleString('fr')+'×';
 document.body.classList.toggle('v7-immersive',settings.immersive);$('#exitImmersion').hidden=!settings.immersive;
 $('#sceneMode').textContent=settings.shape==='solar'?'ROADMAP / SYSTÈME SOLAIRE':({blackhole:'SINGULARITÉ / 01',galaxy:'GALAXIE / 02',brain:'CERVEAU / 03',orbit:'ORBITES / 04'}[settings.shape]);
}
function v7SetImmersion(on){settings.immersive=on;v7HandleSettings();saveSettings();universe.resize();}
function v7Select(id){
 if(!id||!V7.visible.has(id))return;
 V7.cursor=id;V7.keyboard=true;const n=nodeMap.get(id);if(n){universe.targetFocus=universe.world(n).map(x=>x*.72);}
 $('#universe').focus({preventScroll:true});v7SelectionUI();universe.lastSignature='';
}
function v7SelectionUI(){
 for(const n of nodeObjects)n.el.classList.toggle('keyboard-target',n.id===V7.cursor&&V7.keyboard);
 const hint=$('#keyboardHint');if(!hint)return;
 const p=store.get(V7.cursor);hint.hidden=!V7.keyboard||!p;
 if(p){const siblings=(V7.children.get(p.parent||null)||[]).filter(id=>V7.visible.has(id));$('#keyboardTitle').textContent=p.title;$('#keyboardPosition').textContent=(siblings.indexOf(p.id)+1)+' / '+siblings.length;}
 updateBreadcrumb();
}
function v7Keyboard(e){
 if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if($('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]'))return;
 if(state.view!=='network')return;
 const handled=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Escape',' '];if(!handled.includes(e.key))return;
 if((e.key==='Enter'||e.key===' ')&&e.target.closest('button,a')&&!e.target.closest('.node'))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(e.key==='Escape'){if(settings.immersive)v7SetImmersion(false);else if(state.selected)closeReader();else if(V7.focus){V7.focus=null;v7Visibility();}else{V7.keyboard=false;v7SelectionUI();}return;}
 if(e.key===' '){state.paused=!state.paused;syncSettingsUI();universe.lastSignature='';return;}
 v7RefreshGraph();const id=V7.cursor||state.selected||V7.root||store.pages[0]?.id,p=store.get(id);if(!p)return;
 if(e.key==='Enter'){V7.keyboard=false;openPage(id,true);return;}
 if(e.key==='ArrowUp'){v7Select(p.parent);return;}
 if(e.key==='ArrowDown'){v7Select((V7.children.get(id)||[]).find(x=>V7.visible.has(x)));return;}
 const siblings=(V7.children.get(p.parent||null)||[]).filter(x=>V7.visible.has(x));if(!siblings.length)return;
 const index=siblings.indexOf(id);v7Select(siblings[(index+(e.key==='ArrowRight'?1:-1)+siblings.length)%siblings.length]);
}
// Migrate settings once into a stable, version-independent key. Existing values win.
function v7Init(){
 V7.uiReady=true;v7RefreshGraph();v7HandleSettings();v7Visibility();
 $('#speedRange').oninput=e=>{settings.speed=clamp(+e.target.value,.25,3);v7HandleSettings();saveSettings();};
 $('#focusV7').onclick=()=>{V7.focus=V7.focus?null:(V7.cursor||state.selected||V7.root||store.pages[0]?.id||null);v7Visibility();universe.lastSignature='';};
 $('#focusReaderV7').onclick=()=>{$('#focusV7').click();closeReader();};
 $('#immersionV7').onclick=()=>v7SetImmersion(true);$('#exitImmersion').onclick=()=>v7SetImmersion(false);
 $('#keyboardOpen').onclick=()=>{if(V7.cursor)openPage(V7.cursor,true);};
 document.addEventListener('keydown',v7Keyboard,true);
 $('#universe').addEventListener('pointerdown',()=>{V7.keyboard=false;v7SelectionUI();},{passive:true});
 const syncUI=syncSettingsUI;syncSettingsUI=function(){syncUI();if(V7.uiReady)v7HandleSettings();};
 const prevBreadcrumb=updateBreadcrumb;updateBreadcrumb=function(){prevBreadcrumb();if(!V7.keyboard||!V7.cursor)return;
  $('#breadcrumb').replaceChildren();ancestors(V7.cursor).forEach((p,i)=>{if(i)$('#breadcrumb').append(document.createTextNode(' › '));const b=document.createElement('button');b.textContent=p.title;b.onclick=()=>openPage(p.id,true);$('#breadcrumb').append(b);});};
 const originalView=showView;showView=function(view){V7.keyboard=false;V7.cursor=null;V7.focus=null;originalView(view);v7Visibility();v7SelectionUI();};
 const originalClose=closeReader;closeReader=function(){const result=originalClose();V7.keyboard=false;v7SelectionUI();return result;};
 window.addEventListener('reseau:unlocked',()=>{V7.revision=-1;requestAnimationFrame(()=>{v7RefreshGraph();v7Visibility();v7SelectionUI();});});
 // Read-only diagnostics: no credentials. Useful for real browser regression tests.
 window.__RESEAU_V7__={status:()=>({version:'7.1',cursor:V7.cursor,focus:V7.focus,visible:[...V7.visible],root:V7.root,settings:{...settings},gpu:!!universe.gpuDust,gpuError:universe.gpuError||null,renderMs:universe.renderMs,frameMs:universe.frameMs,budget:universe.budgetFactor,solar:[...V7.solar].map(([id,v])=>({id,...v,position:universe.world(nodeMap.get(id))}))})};
}
const updateClassesV6=updateNodeClasses;updateNodeClasses=function(){updateClassesV6();for(const n of nodeObjects)n.el.classList.remove('dimmed');};
const focusV6=Universe.prototype.focus,stepV6=Universe.prototype.stepFlight,shapeV6=Universe.prototype.changeShape;
Universe.prototype.focus=function(id){
 v7RefreshGraph();if(settings.shape==='solar'&&!V7.solar.has(id)){settings.shape='blackhole';state.shape=settings.shape;saveSettings();syncSettingsUI();}
 if(V7.focus&&!V7.descendants.get(V7.focus)?.has(id))V7.focus=null;
 V7.cursor=id;V7.keyboard=false;v7Visibility();v7SelectionUI();focusV6.call(this,id);this.lastSignature='';
};
Universe.prototype.stepFlight=function(dt){stepV6.call(this,dt*clamp(settings.speed||1,.25,3));};
Universe.prototype.changeShape=function(shape){
 v7RefreshGraph();if(shape==='solar'&&!V7.root){toast('La page racine Roadmap n’est pas présente dans cet import.');return;}
 this.cancelFlight();V7.cursor=null;V7.focus=null;V7.keyboard=false;V7.world.clear();
 if(shape==='solar'){settings.shape=state.shape='solar';this.reset();saveSettings();syncSettingsUI();}else shapeV6.call(this,shape);
 v7Visibility();v7SelectionUI();this.lastSignature='';
};
const worldV6=Universe.prototype.world;
Universe.prototype.world=function(n){
 if(settings.shape!=='solar'||!V7.solar.has(n.id))return worldV6.call(this,n);
 if(V7.world.has(n.id))return V7.world.get(n.id);
 const b=V7.solar.get(n.id);if(b.depth===0)return [0,0,0];
 const parent=nodeMap.get(store.get(n.id)?.parent),base=parent?this.world(parent):[0,0,0];
 const a=b.phase+this.time*(b.depth===1?.025/(1+b.radius):.07/(1+b.depth)),r=b.radius;
 const v=[base[0]+Math.cos(a)*r,base[1]+Math.sin(a)*r*Math.cos(b.tilt),base[2]+Math.sin(a)*r*Math.sin(b.tilt)];V7.world.set(n.id,v);return v;
};
// Compute rotation coefficients once per frame instead of for every particle.
Universe.prototype.projectXYZ=function(x,y,z,out){
 const cy=this.cosY??Math.cos(this.drawYaw),sy=this.sinY??Math.sin(this.drawYaw),cp=this.cosP??Math.cos(this.drawPitch),sp=this.sinP??Math.sin(this.drawPitch);
 const xx=x*cy-z*sy,zz0=x*sy+z*cy,yy=y*cp-zz0*sp,zz=y*sp+zz0*cp,per=4.8/Math.max(1.6,4.8-zz);
 out.x=this.cx+xx*this.scale*per;out.y=this.cy+yy*this.scale*per;out.z=zz;out.p=per;return out;
};
