import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {build} from 'esbuild';
import handler from '../api/archivist.js';
const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost'});
globalThis.window=dom.window; globalThis.document=window.document; globalThis.localStorage=window.localStorage;
const bundle=await build({entryPoints:['src/App.jsx'],bundle:true,format:'cjs',platform:'node',packages:'external',write:false,define:{'import.meta.env':'{}'}});
import {createRequire} from 'node:module';
const module={exports:{}};
new Function('module','exports','require',bundle.outputFiles[0].text)(module,module.exports,createRequire(import.meta.url));
const app=module.exports;
test('Parser italiano, categorie ed emblemi',()=>{
 const raw=app.parseStructuredPromptOutput('[DINASTIA]\nPunto di partenza: Saxum Iuramenti\n[UNITÀ]\n- Excoriator Ultimus | Knight | Attivo');
 assert.equal(raw.fields.luogopartenza,'Saxum Iuramenti');
 assert.equal(raw.entities[0].kind,'unit');
 for(const name of ['XVII Word Bearers','XVIII Salamanders'])assert.ok(app.autoDetectSubfactionCategory(name).endsWith(name));
 for(const [name,id] of [['VIII Night Lords','night_lords'],['VII Imperial Fists','imperial_fists'],['XII World Eaters','world_eaters']])assert.equal(app.suggestEmblemId(name),id);
});
test('Mappa densamente popolata e rotte reciproche',()=>{
 const nodes=[];
 for(let i=0;i<100;i++){
 const p=app.generateFreeCoordinates(nodes);
 assert.ok(nodes.every(n=>Math.hypot(n.x-p.x,n.y-p.y)>=16));nodes.push(p);
 }
 const route=app.normalizeRoutes([{id:'a',connections:['b']},{id:'b'}]);
 assert.deepEqual(route[1].connections,['a']);
});
test('Contatto contro NPC, scontro impossibile e Megabattle',()=>{
 const nodes=['a','b','c'].map((id,i)=>({id,subUnits:[{controllerId:id}],connections:i===0?['b']:[]}));
 const get=(a,b,m=false)=>app.getContactNodesForBattle(nodes,[a],[b],m,new Set(['a','b','c','d','e'])).map(n=>n.id);
 assert.deepEqual(get('a','npc'),['a','b']);
 assert.deepEqual(get('a','a'),[]);
 assert.deepEqual(get('d','e',true),[]);
 assert.deepEqual(get('a','c'),[]);
});
test('Backup demo e mappa base',()=>{
 app.validateBackup(app.CLEAN_CAMPAIGN_DATA);app.validateBackup(app.DEMO_INITIAL_DATA);
 assert.throws(()=>app.validateBackup({schemaVersion:99}));
});
test('API senza token e compito non valido',async()=>{
 const res={status(n){this.code=n;return this},json(){return this.code}};
 assert.equal(await handler({method:'POST'},res),401);
 assert.equal(await handler({method:'POST',headers:{authorization:'Bearer test'},body:{}},res),400);
});
test('Visitatore, navigazione, login locale GM, espansione, reset e riapertura',async()=>{
 const React=await import('react');const {createRoot}=await import('react-dom/client');
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const mount=async()=>{const r=createRoot(document.querySelector('#root'));await React.act(()=>r.render(React.createElement(React.StrictMode,null,React.createElement(app.default))));return r};
 const click=async str=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes(str));assert.ok(b,str);await React.act(async()=>{b.click();await Promise.resolve()})};
 let r=await mount();assert.ok(!document.body.textContent.includes('Espandi Mappa'));
 for(const label of ['Wiki Dinastie','Cronache & Battaglie','Personaggi & Unità','Cronologia','Dispacci Vox','Mappa Stellare'])await click(label);
 await click('Accedi');await click('Admin (GM)');await click('Entra nel Portale');await click('Espandi Mappa');
 const read=()=>JSON.parse(localStorage.getItem('hh_rogue_wars_state_v4'));
 assert.equal(read().nodes.length,8);
 assert.ok(read().nodes.some(n=>n.name.includes('Omen Secundus')));
 window.confirm=()=>true;await click('Versioni');await click('Ripristina da Zero');assert.equal(read().nodes.length,5);
 await click('Wiki Dinastie');await click('Registra Prima Dinastia');
 const el=document.querySelector('textarea[placeholder*="Incolla"]');
 await React.act(()=>{
 Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,'value').set.call(el,'[DINASTIA]\nNome: Casa Prova\nPrimus: Alexander\nPunto di partenza: Vespera Tertia\n[PERSONAGGI]\n- Alexander | Primus | Attivo | Test\n[WIKI]\n## Capitolo\nEsplorazione');
 el.dispatchEvent(new window.Event('input',{bubbles:true}));
 });
 await click('Importa e revisiona');await click('Anteprima Wiki');await click('Conferma & Crea');
 assert.equal(read().characters.length,1);assert.equal(read().nodes.length,5);
 assert.equal(read().nodes[0].subUnits[0].controllerId,read().dynasties[0].id);
 assert.equal(read().timelineEvents.length,2);
 await click('Versioni');await click('Ripristina da Zero');
 await React.act(()=>r.unmount());r=await mount();assert.equal(read().dynasties.length,0);assert.ok(!document.body.textContent.includes('Espandi Mappa'));await React.act(()=>r.unmount());
});
test('Indice compatibile con le sezioni 1.1.2 e toponimo breve',()=>{
 const r=app.parseStructuredPromptOutput('[WIKI]\n# I. Origini\n## Casa\nTesto\n# II. Forze\n## Flotta\nNavi');
 const original=JSON.stringify(r.sections);
 assert.deepEqual(app.wikiChapters(r.sections).map(c=>c.title),['I. Origini','Casa','II. Forze','Flotta']);
 assert.equal(JSON.stringify(r.sections),original);
 for(const zoom of [1,2])assert.equal(app.mapLabel('Ianua, rotte esterne, 014.M31',zoom),'Ianua');
});
test('Categorie dinastiche distinte',()=>{
 const r=app.parseStructuredPromptOutput('[SOTTOFAZIONI]\n- Corte | Altro / Culto della Morte\n- Flotta | Altro / Rogue Trader Militant');
 assert.deepEqual(r.subfactions.map(f=>f.category),['Altro / Culto della Morte','Altro / Rogue Trader Militant']);
});
