/* Complete V7 after the existing upgrade.mjs and v5.mjs. UI only. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(process.argv[2]||'build'),here=dirname(fileURLToPath(import.meta.url));
let app=readFileSync(resolve(root,'app.js'),'utf8'),html=readFileSync(resolve(root,'shell.html'),'utf8'),css=readFileSync(resolve(root,'style.css'),'utf8');
// Discard the draft's accidentally out-of-scope extension. Fail closed on unknown source.
const marker=app.indexOf('/* V7 interaction and solar rendering;');
const newMarker=app.indexOf('/* V7 complete: loaded INSIDE');
const cut=marker>=0?marker:newMarker;if(cut<0||!app.slice(0,cut).trimEnd().endsWith('})();'))throw Error('V7 draft boundary not recognized');
app=app.slice(0,cut).trimEnd()+'\n';
function patch(before,after){if(!app.includes(before))throw Error('V7 incompatible source: '+before.slice(0,90));app=app.replace(before,after);}
patch("const SETTINGS='le-reseau.v6.settings'","const SETTINGS='le-reseau.preferences.v1'");
patch("const settings={shape:'blackhole'","const settings={speed:1,immersive:false,shape:'blackhole'");
const migrate=`try{if(!localStorage.getItem(SETTINGS)){for(const key of ['le-reseau.v6.settings','le-reseau.v5.settings','le-reseau.v4.settings','le-reseau.v1.settings']){const raw=localStorage.getItem(key);if(!raw)continue;const saved=JSON.parse(raw);if(!saved||typeof saved!=='object'||Array.isArray(saved))continue;const extra=JSON.parse(localStorage.getItem('le-reseau.v7.preferences')||'{}');if(extra&&typeof extra.speed==='number')saved.speed=extra.speed;if(extra?.solar)saved.shape='solar';localStorage.setItem(SETTINGS,JSON.stringify(saved));break;}}}catch{}\n`;
patch("try{const s=JSON.parse(localStorage.getItem(SETTINGS)||'null');",migrate+"try{const s=JSON.parse(localStorage.getItem(SETTINGS)||'null');");
patch("['blackhole','galaxy','brain','orbit'].includes(s.shape)","['blackhole','galaxy','brain','orbit','solar'].includes(s.shape)");
patch("for(const k of ['links','autoRotate','reduced'])","if(typeof s.speed==='number')settings.speed=clamp(s.speed,.25,3);if(typeof s.immersive==='boolean')settings.immersive=s.immersive;for(const k of ['links','autoRotate','reduced'])");
patch('/* UI bindings */',readFileSync(resolve(here,'v7.js'),'utf8')+'\n'+readFileSync(resolve(here,'v7-renderer.js'),'utf8')+'\n/* UI bindings */');
patch('connectionUI();initOpeningSequence();if(window.RESEAU_LIVE)syncFromServer();','v7Init();connectionUI();initOpeningSequence();if(window.RESEAU_LIVE)syncFromServer();');
patch("renderer:universe.gl?'webgl':'canvas'","renderer:universe.gpuDust?'webgl':'canvas'");
patch("version:'7.0'","version:'7.1'");
patch("function saveSettings(){try{localStorage.setItem(SETTINGS,JSON.stringify(settings));}catch{}}","function saveSettings(){try{localStorage.setItem(SETTINGS,JSON.stringify(settings));}catch{if(!V7.storageWarned){V7.storageWarned=true;toast('Ce navigateur refuse le stockage : les préférences ne seront pas conservées.');}}}");
// The two core payload modules are intentionally not changed by this patch.
html=html.replace('name="reseau-version" content="7.0"','name="reseau-version" content="7.1"').replace('V.07','V.07.1');
html=html.replace('id="universe" aria-label','id="universe" tabindex="-1" aria-label');
html=html.replace('<button class="motion-control"', '<button class="motion-control"');
html=html.replace('<button data-shape="blackhole"','<button data-shape="solar"><span>☀</span> Solaire</button><button data-shape="blackhole"');
html=html.replace('<div class="scene-meta">','<div class="v7-tools"><button id="focusV7" aria-pressed="false" title="Isoler la page sélectionnée et ses descendants">Focus</button><button id="immersionV7" title="Masquer les menus">Immersion</button></div><div class="scene-meta">');
html=html.replace('<div class="scene-footer">','<div id="keyboardHint" hidden role="status" aria-live="polite"><span id="keyboardTitle"></span><span id="keyboardPosition"></span><button id="keyboardOpen"><kbd>Entrée</kbd> Ouvrir</button></div><div class="scene-footer">');
html=html.replace('<input id="importFile"','<button id="exitImmersion" class="exit-immersion" hidden>Quitter l’immersion · Échap</button><input id="importFile"');
html=html.replace('<div class="setting-label">ATMOSPHÈRE</div>','<label class="v7-speed" for="speedRange">Vitesse des voyages <output id="speedValue">1×</output><input id="speedRange" type="range" min="0.25" max="3" step="0.25" value="1"><small>0,25× : contemplatif · 3× : rapide. Préférences enregistrées dans ce navigateur.</small></label><div class="setting-label">ATMOSPHÈRE</div>');
html=html.replace('<button class="small-btn" id="locatePage"','<button class="small-btn" id="focusReaderV7">Focus</button><button class="small-btn" id="locatePage"');
html=html.replace('V.06','V.07.1');
// Remove the draft's trailing stylesheet, whether the old or the complete file was appended.
let cc=css.indexOf('/* V7 complete styling');if(cc<0)cc=css.indexOf('.node{min-width:28px;min-height:28px}');if(cc>=0)css=css.slice(0,cc);
css+='\n'+readFileSync(resolve(here,'v7.css'),'utf8');
if(!html.includes('speedRange')||!html.includes('focusV7')||!html.includes('data-shape="solar"'))throw Error('V7 controls missing');
writeFileSync(resolve(root,'app.js'),app);writeFileSync(resolve(root,'shell.html'),html);writeFileSync(resolve(root,'style.css'),css);
console.log('V7.1: runtime scoped correctly, GPU dust/fallback, solar pages, keyboard and persistent preferences.');
