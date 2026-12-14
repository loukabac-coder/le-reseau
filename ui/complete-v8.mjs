/* V8 is assembled after V7.1. No credential, collector or encryption changes. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {vertex,fragment} from './v8-shaders.mjs';
const root=resolve(process.argv[2]||'build'),here=dirname(fileURLToPath(import.meta.url));
let app=readFileSync(resolve(root,'app.js'),'utf8'),html=readFileSync(resolve(root,'shell.html'),'utf8'),css=readFileSync(resolve(root,'style.css'),'utf8');
if(app.includes('const V8={'))throw Error('V8 already installed');
function patch(before,after){if(!app.includes(before))throw Error('V8 source mismatch: '+before.slice(0,100));app=app.replace(before,after);}
const start=app.indexOf('const dustVS='),end=app.indexOf('Universe.prototype.initGPU=function(){',start);
if(start<0||end<=start||!app.slice(start,end).includes('const dustFS='))throw Error('V7 shader boundary missing');
app=app.slice(0,start)+'const dustVS='+JSON.stringify(vertex)+';\nconst dustFS='+JSON.stringify(fragment)+';\n'+app.slice(end);
patch("'rot','colorA','colorB']", "'rot','colorA','colorB','hubs[0]','clusterColors[0]','clusterWeights[0]']");
patch("c.strokeStyle=hot?'#ffdda0':'#a2b3c5';c.lineWidth=hot?1.15:.55;c.globalAlpha=hot?.25+.45*fade:active?.06:.17;", "const ak=V8.points.get(e.a)?.k,bk=V8.points.get(e.b)?.k,same=ak!==undefined&&ak===bk;c.strokeStyle=hot?'#ffe6b7':same?V8COL[ak]:'#a8bcd7';c.lineWidth=hot?1.15:same?.75:.52;c.globalAlpha=hot?.30+.45*fade:active?.055:same?.34:.17;");
app=app.replaceAll("this.scale=Math.min(available*(this.w<760?.72:.78),this.h*(this.w<760?.72:.86))/radiusMax*Math.max(.94,this.zoom);this.offsetCamera(ease);","this.scale=V8POS[settings.shape]?Math.min(available*(this.w<760?.36:.325),this.h*(this.w<760?.36:.435))*Math.max(.94,this.zoom):settings.shape==='solar'?Math.min(available*.46,this.h*.37)/radiusMax*Math.max(.94,this.zoom):Math.min(available*(this.w<760?.72:.78),this.h*(this.w<760?.72:.86))/radiusMax*Math.max(.94,this.zoom);this.offsetCamera(ease);");
patch('/* UI bindings */',readFileSync(resolve(here,'v8-art.js'),'utf8')+'\n'+readFileSync(resolve(here,'v8-hole.js'),'utf8')+'\n/* UI bindings */');
app=app.replaceAll("version:'7.1'","version:'8.0'");
patch("v7Init();connectionUI()", "v7Init();connectionUI();window.__RESEAU_V8__={status:()=>({version:'8.0',groups:V8.metrics.groups||0,particles:V8.metrics.particles||0,clouds:V8.clouds.size,planetTextures:V8.textures.size,planetDiscs:V8.discs.size,positions:nodeObjects.map(n=>({id:n.id,group:V8.points.get(n.id)?.k,position:universe.world(n)})),gpu:!!universe.gpuDust,gpuError:universe.gpuError||null,renderMs:universe.renderMs,frameMs:universe.frameMs,budget:universe.budgetFactor})}");
html=html.replace('name="reseau-version" content="7.1"','name="reseau-version" content="8.0"').replaceAll('V.07.1','V.08');
css+='\n'+readFileSync(resolve(here,'v8.css'),'utf8');
if(!html.includes('content="8.0"')||!app.includes('const V8={')||!app.includes('hubs[0]'))throw Error('V8 assembly failed');
writeFileSync(resolve(root,'app.js'),app);writeFileSync(resolve(root,'shell.html'),html);writeFileSync(resolve(root,'style.css'),css);
console.log('V8: constellations chromatiques, planètes texturées, lumière directionnelle, trajets et interface affinés.');
