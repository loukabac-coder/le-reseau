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
writeFileSync(resolve(root,'app.js'),app);writeFileSync(resolve(root,'shell.html'),html);writeFileSync(resolve(root,'style.css'),css);
console.log('UI 5.0 : univers élargi, couches procédurales, voyages hiérarchiques. Collecte et chiffrement inchangés.');
