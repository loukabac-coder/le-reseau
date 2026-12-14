/* Apply after upgrade.mjs. Never handles credentials, snapshots or API responses. */
import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(process.argv[2]||'build');
let app=readFileSync(resolve(root,'app.js'),'utf8'),html=readFileSync(resolve(root,'shell.html'),'utf8'),css=readFileSync(resolve(root,'style.css'),'utf8');
if(app.includes('/* V5: cinematic navigation'))throw Error('V5 déjà installée. Repartir du ZIP source.');
function patch(before,after){if(!app.includes(before))throw Error('Source incompatible : '+before.slice(0,80));app=app.replace(before,after);}
patch("const SETTINGS='le-reseau.v4.settings'","const SETTINGS='le-reseau.v5.settings'");
patch('glow:.85,density:.65','glow:.92,density:.78');
patch('this.dust=Array.from({length:3000}','this.dust=Array.from({length:6000}');
patch('this.mesh=Array.from({length:250}','this.mesh=Array.from({length:400}');
patch('if(active&&state.view===\'network\')this.time+=dt;',"if(active&&state.view==='network')this.time+=dt;this.stepFlight(dt);");
patch('const open=state.selected&&this.w>760','const open=state.selected&&!this.flight&&this.w>760');
patch('this.cx=lerp(this.cx||available*.53,available*(this.w<760?.5:.56),ease);','this.cx=lerp(this.baseCx||available*.53,available*(this.w<760?.5:.54),ease);this.baseCx=this.cx;');
patch('this.scale=Math.min(available*(this.w<760?.46:.39),this.h*.42)/radiusMax*this.zoom;',"this.scale=Math.min(available*(this.w<760?.52:.54),this.h*(this.w<760?.51:.66))/radiusMax*this.zoom;this.offsetCamera(ease);");
patch('const r=this.scale*.145','const r=this.scale*.205');
patch('for(let i=0;i<320;i++)','for(let i=0;i<700;i++)');
patch('this.drawBlackHole();','this.drawAtmosphere(c);this.drawBlackHole();');
patch("quality==='cinema'?3000:quality==='balanced'?2600:2300","quality==='cinema'?6000:quality==='balanced'?5200:4400");
patch("*(mobile?.65:1)*settings.density);this.particleCount=count;","*(mobile?.58:1)*settings.density*(this.budgetFactor||1));this.particleCount=count;");
patch('for(let i=0;i<5;i++){const r=1.50+i*.11','for(let i=0;i<9;i++){const r=1.28+i*.08');
patch('const maxX=state.selected&&this.w>760','const maxX=state.selected&&!this.flight&&this.w>760');
patch('/* UI bindings */',readFileSync(resolve(here,'v5.js'),'utf8')+'\n/* UI bindings */');
patch("version:'4.0'","version:'5.0',flight:universe.flight?{ids:[...universe.flight.ids],target:universe.flight.target,elapsed:universe.flight.elapsed,duration:universe.flight.duration}:null,route:universe.route?{ids:[...universe.route.ids],target:universe.route.target}:null,focus:[...universe.focusPoint],scale:universe.scale,horizon:universe.horizonRadius");
// A sync may remove a page while travelling. Never keep a stale route or reader.
patch('store.apply(result.graph);window.dispatchEvent',"universe.cancelFlight();store.apply(result.graph);window.dispatchEvent");
html=html.replace('name="reseau-version" content="4.0"','name="reseau-version" content="5.0"').replace('V.04','V.05');
css+='\n'+readFileSync(resolve(here,'v5.css'),'utf8');

/* V6: full spatial volume, not a flattened disk. */
patch("const SETTINGS='le-reseau.v5.settings'","const SETTINGS='le-reseau.v6.settings'");
patch('glow:.92,density:.78','glow:1.15,density:.95');
patch('this.dust=Array.from({length:6000}','this.dust=Array.from({length:15000}');
patch('this.mesh=Array.from({length:400}','this.mesh=Array.from({length:650}');
patch('return {x:Math.cos(a)*r,y:Math.sin(a)*r,z:(rand()-.5)*.42,a,r};','const v=rand()*2-1,q=Math.sqrt(1-v*v);return {x:Math.cos(a)*r*q,y:Math.sin(a)*r*q,z:v*r,a,r};');
patch('return [Math.cos(a)*n.radius,Math.sin(a)*n.radius,(Math.sin(n.angle*3)*.10)*(n.depth?1:.4)];','const v=n.depth===0?0:Math.sin(n.index*2.399963)*.83,q=Math.sqrt(1-v*v);return [Math.cos(a)*n.radius*q,Math.sin(a)*n.radius*q,v*n.radius];');
patch('this.drawYaw=Math.sin(this.yaw)*.50','this.drawYaw=this.yaw');
patch('this.targetYaw+=dt*.012','this.targetYaw+=dt*.035');
patch('x=Math.cos(a)*r;y=Math.sin(a)*r;z=d.z*(.06+r*.22);','const v=d.z*2,q=Math.sqrt(Math.max(0,1-v*v));const rr=r*(1.15+d.s*.35);x=Math.cos(a)*rr*q;y=Math.sin(a)*rr*q;z=v*rr;');
patch("quality==='cinema'?6000:quality==='balanced'?5200:4400","quality==='cinema'?15000:quality==='balanced'?10500:7600");
patch("i%6===0?'#c2af8f':i%4===0?'#9aabc6':'#dde0e4'","i%3===0?'#ffd18a':i%4===0?'#aabed9':'#fff0d5'");
patch('c.globalAlpha=.105','c.globalAlpha=.19');
patch('const size=this.scale*4.05','const size=this.scale*6.2');
patch('this.scale=Math.min(available*(this.w<760?.52:.54),this.h*(this.w<760?.51:.66))/radiusMax*this.zoom;this.offsetCamera(ease);','this.scale=Math.min(available*(this.w<760?.72:.78),this.h*(this.w<760?.72:.86))/radiusMax*Math.max(.94,this.zoom);this.offsetCamera(ease);');
app=app.replaceAll(',.55,2.4)',',.94,2.4)');
patch('const per=4.8/(4.8-zz)','const per=4.8/Math.max(1.6,4.8-zz)');
patch("version:'5.0'","version:'6.0'");
html=html.replace('V.05','V.06').replace('name="reseau-version" content="5.0"','name="reseau-version" content="6.0"');

patch("version:'6.0'","version:'7.0'");
html=html.replace('V.06','V.07').replace('name="reseau-version" content="6.0"','name="reseau-version" content="7.0"');
app+='\n'+readFileSync(resolve(here,'v7.js'),'utf8');
css+='\n'+readFileSync(resolve(here,'v7.css'),'utf8');
writeFileSync(resolve(root,'app.js'),app);writeFileSync(resolve(root,'shell.html'),html);writeFileSync(resolve(root,'style.css'),css);
console.log('UI 5.0 : univers élargi, couches procédurales, voyages hiérarchiques. Collecte et chiffrement inchangés.');
