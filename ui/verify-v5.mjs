import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const root=resolve(process.argv[2]||'build'),here=dirname(fileURLToPath(import.meta.url));let count=0;
function ok(name,value){assert.ok(value,name);count++;console.log('PASS '+name);}
const app=readFileSync(resolve(root,'app.js'),'utf8'),html=readFileSync(resolve(root,'shell.html'),'utf8'),css=readFileSync(resolve(root,'style.css'),'utf8');
execFileSync(process.execPath,['--check',resolve(root,'app.js')]);ok('Generated JavaScript parses',true);
ok('Version 7 in HTML and diagnostics',html.includes('content="7.0"')&&app.includes("version:'7.0'"));
ok('Expanded scene and horizon',app.includes('this.w<760?.72:.86')&&app.includes('this.scale*.205'));
ok('Adaptive decorative particle budget',app.includes('this.budgetFactor||1')&&app.includes('length:15000'));
ok('Flight draws a visible signal',app.includes('Universe.prototype.drawRoute')&&app.includes('this.drawRoute(this.ctx)'));
ok('No private data in bootstrap template',html.includes('/*__DATA__*/')&&!html.includes('"pages":['));
ok('Server side encryption untouched',createHash('sha256').update(readFileSync(resolve(root,'build.mjs'))).digest('hex')==='efa8ffb53d935b1b811a633b712271eeeec57d9b7cdf9f5c29cd1dfe0ea281ef');
ok('Notion collector untouched',createHash('sha256').update(readFileSync(resolve(root,'notion.mjs'))).digest('hex')==='fa9ffa770a94d5051c0c68fea51bfa4facf4c4d49ff9d4baed10c2291bd8291c');
ok('Flight respects reduced motion and pause',app.includes("if(settings.reduced||state.paused||state.view!=='network')"));
ok('Destination reader stays hidden in transit',css.includes('body.in-transit .reader'));
ok('Volumetric dust and unrestricted yaw',app.includes('z=v*rr')&&app.includes('this.drawYaw=this.yaw')); 
ok('Minimum scene scale retained',app.includes('Math.max(.94,this.zoom)'));
const tree={root:null,finance:'root',desks:'finance',fx:'desks',rates:'desks',macro:null,news:'macro'};
const context={ancestors:id=>{const out=[];while(id&&Object.hasOwn(tree,id)){out.unshift({id});id=tree[id];}return out;}};vm.createContext(context);
const extension=readFileSync(resolve(here,'v5.js'),'utf8');vm.runInContext(extension.slice(extension.indexOf('function routeBetween'),extension.indexOf('const easeFlight')),context);
const route=(a,b)=>Array.from(context.routeBetween(a,b));
function same(name,a,b,wanted){assert.deepEqual(route(a,b),wanted);ok(name,true);}
same('Initial visit follows the whole hierarchy',null,'fx',['root','finance','desks','fx']);
same('Parent to child','finance','desks',['finance','desks']);
same('Deep child to root','fx','root',['fx','desks','finance','root']);
same('Siblings go through common parent','fx','rates',['fx','desks','rates']);
same('Separate roots do not invent a link','fx','news',['macro','news']);
same('Repeated page selection','fx','fx',['fx']);
same('Removed source recovers','removed','fx',['root','finance','desks','fx']);
same('Unknown destination rejected','fx','removed',[]);
for(const a of Object.keys(tree))for(const b of Object.keys(tree)){const r=route(a,b);for(let i=1;i<r.length;i++)assert.ok(tree[r[i]]===r[i-1]||tree[r[i-1]]===r[i]);}
ok('Every segment in all route combinations is a real parent link',true);
console.log(count+' V5 checks passed. Synthetic fixtures only.');

ok('V7 keyboard and solar controls present',app.includes('ArrowRight')&&app.includes('toggleSolar')&&app.includes('prefs.speed'));
ok('V7 settings key preserved',app.includes('le-reseau.v6.settings'));
