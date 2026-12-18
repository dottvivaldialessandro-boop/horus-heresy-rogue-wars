import { useCampaign } from './useCampaign';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  isSupabaseConfigured,
  supabase,
  getCurrentUserProfile,
  signInWithEmail,
  signOutUser,
  uploadMediaFile

} from './supabaseClient.js';

// ============================================================================
// HELPER CHIAMATA MOTORE IA REALE (/api/archivist — GEMINI)
// Con fallback locale automatico se offline o senza GEMINI_API_KEY
// ============================================================================
async function callArchivistAI(task, prompt, context = {}, fallbackText = '') {
  try {
    const token=(await supabase?.auth.getSession())?.data?.session?.access_token;
    if(!token)return {text:fallbackText,isLiveAI:false,error:'Sessione assente. Accedi di nuovo.'};
    const res=await fetch('/api/archivist',{
      method:'POST',signal:AbortSignal.timeout(48000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({task,prompt,context})
    });
    let json;
    try{json=await res.json()}catch(err){if(err.name!=='SyntaxError')throw err}
    if(task==='diagnostic'&&res.ok&&json?.keyConfigured)return {isLiveAI:true,text:'API '+json.version+' · '+json.model+' · sessione GM valida · chiave presente. Disponibilità e quota Gemini non verificate.'};
    if(res.ok&&typeof json?.text==='string'&&json.text.trim())
      return {text:json.text.trim(),isLiveAI:true,model:json.model};
    const info=typeof json?.error==='string'?json.error.slice(0,350):
      res.status===404?'Percorso /api/archivist assente nel deployment.':'Risposta inattesa da Vercel.';
    return {text:fallbackText,isLiveAI:false,error:(json?.code||'HTTP '+res.status)+' · '+info+(json?.attempts?' Tentativi · '+json.attempts:'')};
  }catch(err){
    return {text:fallbackText,isLiveAI:false,error:['TimeoutError','AbortError'].includes(err?.name)?
      'Timeout del browser durante la generazione.':'Connessione all’Archivista non riuscita.'};
  }
}

// ============================================================================
// ICONE UI INLINE SVG (ZERO DIPENDENZE ESTERNE)
// ============================================================================
const SvgIcon = ({ children, className = 'w-4 h-4', ...props }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    {children}
  </svg>
);

const Compass = (p) => (<SvgIcon {...p}><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></SvgIcon>);
const BookOpen = (p) => (<SvgIcon {...p}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></SvgIcon>);
const Swords = (p) => (<SvgIcon {...p}><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5" /><line x1="13" y1="19" x2="19" y2="13" /><line x1="16" y1="16" x2="20" y2="20" /><polyline points="9.5 17.5 21 6 21 3 18 3 6.5 14.5" /><line x1="11" y1="19" x2="5" y2="13" /><line x1="8" y1="16" x2="4" y2="20" /></SvgIcon>);
const Users = (p) => (<SvgIcon {...p}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></SvgIcon>);
const Clock = (p) => (<SvgIcon {...p}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></SvgIcon>);
const Radio = (p) => (<SvgIcon {...p}><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" /><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" /><circle cx="12" cy="12" r="2" /><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" /><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19" /></SvgIcon>);
const Award = (p) => (<SvgIcon {...p}><circle cx="12" cy="8" r="7" /><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" /></SvgIcon>);
const Shield = (p) => (<SvgIcon {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></SvgIcon>);
const Plus = (p) => (<SvgIcon {...p}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></SvgIcon>);
const Sparkles = (p) => (<SvgIcon {...p}><path d="M12 3l1.9 5.8L20 10.7l-5.1 3.7 1.9 5.9L12 16.7l-4.8 3.6 1.9-5.9L4 10.7l6.1-1.9L12 3z" /></SvgIcon>);
const X = (p) => (<SvgIcon {...p}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></SvgIcon>);
const Upload = (p) => (<SvgIcon {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></SvgIcon>);
const Camera = (p) => (<SvgIcon {...p}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></SvgIcon>);
const RotateCcw = (p) => (<SvgIcon {...p}><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></SvgIcon>);
const LogIn = (p) => (<SvgIcon {...p}><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" /></SvgIcon>);
const LogOut = (p) => (<SvgIcon {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></SvgIcon>);
const Loader2 = ({ className = 'w-4 h-4', ...p }) => (<SvgIcon className={`${className} animate-spin`} {...p}><path d="M21 12a9 9 0 1 1-6.219-8.56" /></SvgIcon>);
const ZoomIn = (p) => (<SvgIcon {...p}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" /></SvgIcon>);
const ZoomOut = (p) => (<SvgIcon {...p}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="8" y1="11" x2="14" y2="11" /></SvgIcon>);
const Maximize2 = (p) => (<SvgIcon {...p}><polyline points="15 3 21 3 21 9" /><polyline points="9 21 3 21 3 15" /><line x1="21" y1="3" x2="14" y2="10" /><line x1="3" y1="21" x2="10" y2="14" /></SvgIcon>);
const MapPin = (p) => (<SvgIcon {...p}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></SvgIcon>);
const Trash2 = (p) => (<SvgIcon {...p}><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></SvgIcon>);
const Edit3 = (p) => (<SvgIcon {...p}><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></SvgIcon>);
const Eye = (p) => (<SvgIcon {...p}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></SvgIcon>);

// ============================================================================
// COSTANTI, SCHEMA VERSIONING, PROMPT STRUTTURATO E LIBRERIA EMBLEMI
// ============================================================================
const SCHEMA_VERSION = 4;
const STORAGE_KEY = 'hh_rogue_wars_state_v4';
const SNAPSHOTS_KEY = 'hh_rogue_wars_snapshots_v1';

const CHARACTER_STATUSES = ['Attivo', 'In sospensione', 'Deceduto'];

const SUBFACTION_CATEGORIES = [
  'Legiones Astartes — I Dark Angels',
  "Legiones Astartes — III Emperor's Children",
  'Legiones Astartes — IV Iron Warriors',
  'Legiones Astartes — V White Scars',
  'Legiones Astartes — VI Space Wolves',
  'Legiones Astartes — VII Imperial Fists',
  'Legiones Astartes — VIII Night Lords',
  'Legiones Astartes — IX Blood Angels',
  'Legiones Astartes — X Iron Hands',
  'Legiones Astartes — XII World Eaters',
  'Legiones Astartes — XIII Ultramarines',
  'Legiones Astartes — XIV Death Guard / Dusk Raiders',
  'Legiones Astartes — XV Thousand Sons',
  'Legiones Astartes — XVI Sons of Horus / Luna Wolves',
  'Legiones Astartes — XVII Word Bearers',
  'Legiones Astartes — XVIII Salamanders',
  'Legiones Astartes — XIX Raven Guard',
  'Legiones Astartes — XX Alpha Legion',
  'Mechanicum / Taghmata Omnissiah',
  'Solar Auxilia',
  'Imperialis Militia / Cults',
  'Blackshields',
  'Shattered Legions',
  'Questoris Familia / Imperial Knights',
  'Legio Custodes / Talons of the Emperor',
  'Altro / Forza Domestica',
  'Altro / Rogue Trader Militant',
  'Altro / Culto della Morte'
];

const EMBLEM_LIBRARY = [
  { id: 'rogue_trader', label: 'Astrolabio Rogue Trader', defaultColor: '#C5A059', keywords: ['rogue', 'casa', 'dinastia', 'domestica', 'gefolgschaft'] },
  { id: 'dusk_raiders', label: 'XIV — Dusk Raiders (Guanto/Teschio)', defaultColor: '#9CA3AF', keywords: ['dusk', 'death guard', 'xiv'] },
  { id: 'luna_wolves', label: 'XVI — Luna Wolves (Lupo e Falce Lunare)', defaultColor: '#E5E7EB', keywords: ['luna', 'wolves'] },
  { id: 'sons_of_horus', label: 'XVI — Sons of Horus (Occhio di Horus)', defaultColor: '#3B7A6C', keywords: ['sons of horus', 'horus', 'xvi'] },
  { id: 'alpha_legion', label: 'XX — Alpha Legion (Idra / Catena)', defaultColor: '#2E8B99', keywords: ['alpha', 'xx', 'harrowing'] },
  { id: 'dark_angels', label: 'I — Dark Angels (Spada Alata)', defaultColor: '#991B1B', keywords: ['dark angels', 'i '] },
  { id: 'emperors_children', label: "III — Emperor's Children (Ala Palatina)", defaultColor: '#9333EA', keywords: ['emperor', 'children', 'iii'] },
  { id: 'iron_warriors', label: 'IV — Iron Warriors (Maschera di Ferro)', defaultColor: '#94A3B8', keywords: ['iron warriors', 'iv'] },
  { id: 'white_scars', label: 'V — White Scars (Folgore)', defaultColor: '#DC2626', keywords: ['white scars', 'v '] },
  { id: 'space_wolves', label: 'VI — Space Wolves (Lupo di Fenris)', defaultColor: '#64748B', keywords: ['space wolves', 'vi '] },
  { id: 'imperial_fists', label: 'VII — Imperial Fists (Pugno Corazzato)', defaultColor: '#EAB308', keywords: ['imperial fists', 'vii'] },
  { id: 'night_lords', label: 'VIII — Night Lords (Teschio Alato)', defaultColor: '#3B82F6', keywords: ['night lords', 'viii'] },
  { id: 'blood_angels', label: 'IX — Blood Angels (Goccia Alata)', defaultColor: '#B91C1C', keywords: ['blood angels', 'ix'] },
  { id: 'iron_hands', label: 'X — Iron Hands (Mano di Ferro)', defaultColor: '#CBD5E1', keywords: ['iron hands', 'x '] },
  { id: 'world_eaters', label: 'XII — World Eaters (Mondo tra Fauci)', defaultColor: '#2563EB', keywords: ['world eaters', 'xii'] },
  { id: 'ultramarines', label: 'XIII — Ultramarines (Ultima)', defaultColor: '#1D4ED8', keywords: ['ultramarines', 'xiii'] },
  { id: 'thousand_sons', label: 'XV — Thousand Sons (Stella Esoterica)', defaultColor: '#B91C1C', keywords: ['thousand sons', 'xv'] },
  { id: 'word_bearers', label: 'XVII — Word Bearers (Tomo Fiammeggiante)', defaultColor: '#7F1D1D', keywords: ['word bearers', 'xvii'] },
  { id: 'salamanders', label: 'XVIII — Salamanders (Drago di Nocturne)', defaultColor: '#15803D', keywords: ['salamanders', 'xviii'] },
  { id: 'raven_guard', label: 'XIX — Raven Guard (Corvo)', defaultColor: '#E2E8F0', keywords: ['raven guard', 'xix'] },
  { id: 'solar_auxilia', label: 'Solar Auxilia (Sole e Aquila)', defaultColor: '#D97706', keywords: ['solar', 'auxilia', 'coorte'] },
  { id: 'mechanicum', label: 'Mechanicum (Opus Machina)', defaultColor: '#DC2626', keywords: ['mechanicum', 'taghmata', 'magos'] },
  { id: 'imperial_knights', label: 'Questoris Familia / Imperial Knights', defaultColor: '#C5A059', keywords: ['knight', 'questoris', 'cavalier', 'soglia'] },
  { id: 'custodes', label: 'Legio Custodes (Raptor Imperialis)', defaultColor: '#F59E0B', keywords: ['custodes', 'talons'] },
  { id: 'blackshields', label: 'Blackshields (Scudo Spezzato)', defaultColor: '#71717A', keywords: ['blackshield', 'shattered'] },
  { id: 'militia', label: 'Imperialis Militia (Spade Incrociate)', defaultColor: '#A1A1AA', keywords: ['militia', 'cult'] }
];

const FACTION_IMPORT_PROMPT = `Sei un assistente archivista per "Horus Heresy: Rogue Wars".
Converti il testo che ti fornisco in un formato strutturato ESATTO usando i seguenti tag tra parentesi quadre. Non aggiungere commenti fuori dai blocchi.

[DINASTIA]
Nome: <Nome della Dinastia>
Primus: <Nome del Rogue Trader Primus>
Affiliazione: <Lealista | Traditore | Neutrale>
Origine: <Pianeta/Regione di origine>
Ammiraglia: <Nome e classe della nave ammiraglia>
Motto: <Motto breve>
Panoramica: <Un paragrafo introduttivo di 3-5 righe>
LuogoPartenza: <Nome di un pianeta/stazione/asteroide citato nel testo>

[SOTTOFAZIONI]
- <Nome reparto> | <Categoria Horus Heresy> | <Breve nota>

[PERSONAGGI]
- <Nome completo> | <Ruolo/Grado> | <Attivo | In sospensione | Deceduto> | <Breve bio>

[UNITA]
- <Nome unità/nave/compagnia> | <Tipo/Effettivi> | <Attivo | In sospensione | Deceduto> | <Breve descrizione>

[WIKI]
## I. <Titolo sezione>
<Testo narrativo. Usa ### per sottoparagrafi, > per citazioni, - per elenchi e tabelle Markdown | Col1 | Col2 | se presenti>

TESTO DA CONVERTIRE:
<<< INCOLLA QUI IL TUO BACKGROUND >>>`;

function suggestEmblemId(categoryOrName = '') {
  const known=SUBFACTION_CATEGORIES.slice(0,18).findIndex(cat=>String(categoryOrName).startsWith(cat));
  if(known>=0)return ['dark_angels','emperors_children','iron_warriors','white_scars','space_wolves','imperial_fists','night_lords','blood_angels','iron_hands','world_eaters','ultramarines','dusk_raiders','thousand_sons',/luna wolves/i.test(String(categoryOrName).replace(SUBFACTION_CATEGORIES[known],''))?'luna_wolves':'sons_of_horus','word_bearers','salamanders','raven_guard','alpha_legion'][known];
  const lower = String(categoryOrName).toLowerCase();
  for (const emb of EMBLEM_LIBRARY) {
    if (emb.id==='luna_wolves'&&lower.includes('luna wolves'))return emb.id;
    if (emb.keywords.some((k) => new RegExp('\\b'+k.trim()+'\\b','i').test(lower) && k!=='wolves')) return emb.id;
  }
  return 'rogue_trader';
}

function autoDetectSubfactionCategory(text = '') {
  const low = String(text).toLowerCase();
  if (!low.trim()) return null;
  if (low.includes('dusk') || low.includes('death guard') || low.includes('xiv')) return 'Legiones Astartes — XIV Death Guard / Dusk Raiders';
  if (low.includes('luna wolves') || low.includes('sons of horus') || /\bxvi\b/.test(low)) return 'Legiones Astartes — XVI Sons of Horus / Luna Wolves';
  if (low.includes('alpha') || low.includes('harrowing') || low.includes('xx')) return 'Legiones Astartes — XX Alpha Legion';
  if (low.includes('dark angels')) return 'Legiones Astartes — I Dark Angels';
  if (low.includes("emperor's children") || low.includes('emperors children')) return "Legiones Astartes — III Emperor's Children";
  if (low.includes('iron warriors')) return 'Legiones Astartes — IV Iron Warriors';
  if (low.includes('white scars')) return 'Legiones Astartes — V White Scars';
  if (low.includes('space wolves')) return 'Legiones Astartes — VI Space Wolves';
  if (low.includes('imperial fists')) return 'Legiones Astartes — VII Imperial Fists';
  if (low.includes('night lords')) return 'Legiones Astartes — VIII Night Lords';
  if (low.includes('blood angels')) return 'Legiones Astartes — IX Blood Angels';
  if (low.includes('iron hands')) return 'Legiones Astartes — X Iron Hands';
  if (low.includes('world eaters')) return 'Legiones Astartes — XII World Eaters';
  if (low.includes('ultramarines')) return 'Legiones Astartes — XIII Ultramarines';
  if (low.includes('thousand sons')) return 'Legiones Astartes — XV Thousand Sons';
  if (low.includes('word bearers')) return 'Legiones Astartes — XVII Word Bearers';
  if (low.includes('salamanders')) return 'Legiones Astartes — XVIII Salamanders';
  if (low.includes('raven guard')) return 'Legiones Astartes — XIX Raven Guard';
  if (low.includes('solar') || low.includes('auxilia') || low.includes('coorte')) return 'Solar Auxilia';
  if (low.includes('mechanicum') || low.includes('taghmata') || low.includes('magos')) return 'Mechanicum / Taghmata Omnissiah';
  if (low.includes('knight') || low.includes('questoris') || low.includes('soglia')) return 'Questoris Familia / Imperial Knights';
  if (low.includes('custodes') || low.includes('talons')) return 'Legio Custodes / Talons of the Emperor';
  if (low.includes('blackshield')) return 'Blackshields';
  if (low.includes('militia') || low.includes('cult')) return 'Imperialis Militia / Cults';
  return null;
}

function stripHeavyBase64ForSnapshot(campaignData) {
  const cleanUrl = (u) => (typeof u === 'string' && u.startsWith('data:image/') ? '' : u || '');
  return {
    ...campaignData,
    dynasties: (campaignData.dynasties || []).map((d) => ({
      ...d,
      bannerUrl: cleanUrl(d.bannerUrl),
      groupPhotoUrl: cleanUrl(d.groupPhotoUrl)
    })),
    characters: (campaignData.characters || []).map((c) => ({ ...c, imageUrl: cleanUrl(c.imageUrl) })),
    battles: (campaignData.battles || []).map((b) => ({ ...b, imageUrl: cleanUrl(b.imageUrl) }))
  };
}

function extractFreeTextEntitiesAndSubfactions(rawText = '') {
  const subfactions = [];
  const seenSf = new Set();
  const lines = String(rawText || '').split(/\r?\n/);

  for (const line of lines) {
    const clean = line.replace(/^[-*#>\s]+/, '').trim();
    if (!clean) continue;
    const detectedCat = autoDetectSubfactionCategory(clean);
    if (detectedCat && clean.length <= 120) {
      const sfName = clean.split(':')[0].trim();
      const key = `${detectedCat.toLowerCase()}::${sfName.toLowerCase()}`;
      if (!seenSf.has(key) && sfName.length > 2) {
        seenSf.add(key);
        subfactions.push({
          id: `sf-free-${crypto.randomUUID()}-${Math.random().toString(36).slice(2, 6)}`,
          name: sfName,
          category: detectedCat,
          emblemId: suggestEmblemId(`${detectedCat} ${sfName}`),
          notes: 'Estratto automaticamente dal background.'
        });
      }
    }
  }

  const entities = [];
  const seenEnt = new Set();
  const titleRegex = /\b(Pretore|Magos|Legate(?:\s+Marshal)?|Centurione|Capit[aà]no|Lord\s+Scion|Scion|Comandante|Navigatore|Archivista|Inquisitore)\s+([A-Z][A-Za-zÀ-ÿ'’.-]+(?:\s+[A-Z][A-Za-zÀ-ÿ'’.-]+){0,2})/g;
  let m;
  while ((m = titleRegex.exec(rawText)) !== null) {
    const roleTitle = m[1].trim();
    const personName = m[2].trim();
    const key = personName.toLowerCase();
    if (personName.length > 2 && !seenEnt.has(key) && entities.length < 12) {
      seenEnt.add(key);
      entities.push({
        id: `char-free-${crypto.randomUUID()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'character',
        name: personName,
        role: roleTitle,
        status: 'Attivo',
        bio: `Citato nel background come ${roleTitle}.`
      });
    }
  }

  const unitRegex = /\b((?:\d+[ªa°]\s+)?(?:Compagnia|Coorte|Battaglione|Squadra|Flotta|Incrociatore(?:\s+pesante|\s+d'Assalto)?|Fregata|Cacciatorpediniere|Reggimento|Tercio)\s+(?:["«][^"»]+["»]|[A-Z][A-Za-zÀ-ÿ0-9'’-]+(?:\s+[A-Z][A-Za-zÀ-ÿ0-9'’-]+){0,2}))/g;
  while ((m = unitRegex.exec(rawText)) !== null) {
    const unitName = m[1].trim();
    const key = unitName.toLowerCase();
    if (unitName.length > 4 && !seenEnt.has(key) && entities.length < 18) {
      seenEnt.add(key);
      entities.push({
        id: `unit-free-${crypto.randomUUID()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'unit',
        name: unitName,
        role: 'Formazione / Vascello',
        status: 'Attivo',
        bio: 'Unità o vascello rilevato nel background.'
      });
    }
  }

  return { subfactions, entities };
}

function parseStructuredPromptOutput(rawText = '') {
  rawText=rawText.replace(/\[UNITÀ\]/gi,'[UNITA]').replace(/^\s*Punto di partenza\s*:/gim,'LuogoPartenza:').replace(/^\s*Nave ammiraglia\s*:/gim,'Ammiraglia:').replace(/^\s*Rogue Trader Primus\s*:/gim,'Primus:');
  const hasTag = /\[DINASTIA\]|\[SOTTOFAZIONI\]|\[PERSONAGGI\]|\[UNITA\]|\[WIKI\]/i.test(rawText);
  if (!hasTag) {
    const fields = {};
    const mOrig = rawText.match(/(?:Origine|Provenienza)\s*:\s*([^\n]+)/i);
    if (mOrig) fields.origine = mOrig[1].trim();
    const mShip = rawText.match(/(?:Ammiraglia|Nave Ammiraglia)\s*:\s*([^\n]+)/i);
    if (mShip) fields.ammiraglia = mShip[1].trim();
    const mMotto = rawText.match(/Motto\s*:\s*([^\n]+)/i);
    if (mMotto) fields.motto = mMotto[1].trim();

    const sections = [];
    const lines = String(rawText || '').split(/\r?\n/);
    let currentTitle = 'I. Cronache e Background Dinastico';
    let buffer = [];
    for (const line of lines) {
      const hMatch = line.match(/^#{1,2}\s+(.+)$/);
      if (hMatch) {
        if (buffer.join('\n').trim()) sections.push({ title: currentTitle, content: buffer.join('\n').trim() });
        currentTitle = hMatch[1].trim();
        buffer = [];
      } else {
        buffer.push(line);
      }
    }
    if (buffer.join('\n').trim()) sections.push({ title: currentTitle, content: buffer.join('\n').trim() });

    const freeExtracted = extractFreeTextEntitiesAndSubfactions(rawText);
    return {
      isStructured: false,
      fields,
      subfactions: freeExtracted.subfactions,
      entities: freeExtracted.entities,
      sections
    };
  }

  const getBlock = (tag) => {
    const re = new RegExp(`\\[${tag}\\]([\\s\\S]*?)(?=\\n\\[[A-Z]+\\]|$)`, 'i');
    const m = rawText.match(re);
    return m ? m[1].trim() : '';
  };

  const fields = {};
  getBlock('DINASTIA').split(/\r?\n/).forEach((line) => {
    const m = line.match(/^([A-Za-zÀ-ÿ]+)\s*:\s*(.+)$/);
    if (m) fields[m[1].toLowerCase().trim()] = m[2].trim();
  });

  const subfactions = [];
  const seenSf = new Set();
  getBlock('SOTTOFAZIONI')
    .split(/\r?\n/)
    .filter((l) => l.trim().startsWith('-'))
    .forEach((line) => {
      const parts = line.replace(/^-\s*/, '').split('|').map((s) => s.trim());
      if (!parts[0]) return;
      const cat = parts[1] || autoDetectSubfactionCategory(parts[0]) || 'Altro / Forza Domestica';
      const dedupeKey = `${cat.toLowerCase()}::${parts[0].toLowerCase()}`;
      if (seenSf.has(dedupeKey)) return;
      seenSf.add(dedupeKey);
      subfactions.push({
        id: `sf-${crypto.randomUUID()}-${Math.random().toString(36).slice(2, 6)}`,
        name: parts[0],
        category: SUBFACTION_CATEGORIES.includes(cat) ? cat : autoDetectSubfactionCategory(cat) || 'Altro / Forza Domestica',
        emblemId: suggestEmblemId(`${cat} ${parts[0]}`),
        notes: parts[2] || ''
      });
    });

  const entities = [];
  const parseEntityBlock = (tag, kind) => {
    getBlock(tag)
      .split(/\r?\n/)
      .filter((l) => l.trim().startsWith('-'))
      .forEach((line) => {
        const parts = line.replace(/^-\s*/, '').split('|').map((s) => s.trim());
        if (!parts[0]) return;
        entities.push({
          id: `${kind}-${crypto.randomUUID()}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          name: parts[0],
          role: parts[1] || (kind === 'unit' ? 'Unità Nominativa' : 'Ufficiale'),
          status: CHARACTER_STATUSES.includes(parts[2]) ? parts[2] : 'Attivo',
          bio: parts[3] || ''
        });
      });
  };
  parseEntityBlock('PERSONAGGI', 'character');
  parseEntityBlock('UNITA', 'unit');

  const wikiRaw = getBlock('WIKI');
  const sections = [];
  if (wikiRaw) {
    const lines = wikiRaw.split(/\r?\n/);
    let currentTitle = 'I. Cronache Dinastiche';
    let buffer = [];
    for (const line of lines) {
      const hMatch = line.match(/^##\s+(.+)$/);
      if (hMatch) {
        if (buffer.join('\n').trim()) sections.push({ title: currentTitle, content: buffer.join('\n').trim() });
        currentTitle = hMatch[1].trim();
        buffer = [];
      } else {
        buffer.push(line);
      }
    }
    if (buffer.join('\n').trim()) sections.push({ title: currentTitle, content: buffer.join('\n').trim() });
  }

  return { isStructured: true, fields, subfactions, entities, sections };
}

function getFactionPresenceNodeIds(nodes, factionId) {
  const direct = new Set();
  const neighbor = new Set();
  for (const n of nodes) {
    if ((n.subUnits || []).some((su) => su.controllerId === factionId)) {
      direct.add(n.id);
      (n.connections || []).forEach((cid) => neighbor.add(cid));
    }
  }
  return { direct, reachable: new Set([...direct, ...neighbor]) };
}

function getContactNodesForBattle(nodes, sideAIds, sideBIds, isMegabattle, realDynastyIds) {
  const realA = sideAIds.filter((id) => realDynastyIds.has(id));
  const realB = sideBIds.filter((id) => realDynastyIds.has(id));
  if(!realA.length&&!realB.length)return [];
  if(sideAIds.some(id=>sideBIds.includes(id)))return [];
  if (!realA.length || !realB.length) isMegabattle=true;

  if (isMegabattle) {
    const allReachable = new Set();
    [...realA, ...realB].forEach((fid) => {
      getFactionPresenceNodeIds(nodes, fid).reachable.forEach((id) => allReachable.add(id));
    });
    const filtered = nodes.filter((n) => allReachable.has(n.id));
    return filtered;
  }

  const presA = getFactionPresenceNodeIds(nodes, realA[0]);
  const presB = getFactionPresenceNodeIds(nodes, realB[0]);
  return nodes.filter(
    (n) => (presA.direct.has(n.id) && presB.reachable.has(n.id)) || (presB.direct.has(n.id) && presA.reachable.has(n.id))
  );
}

function HeraldryEmblemSVG({ emblemId = 'rogue_trader', color = '#C5A059', className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className}>
      <circle cx="16" cy="16" r="14.5" fill="#0F1115" stroke={color} strokeWidth="1.4" />
      {emblemId === 'luna_wolves' && (
        <g stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 8.5A8.5 8.5 0 1 0 21 23.5A6.5 6.5 0 1 1 21 8.5Z" fill={color} opacity="0.28" />
          <path d="M13 18l2-5 3 2 3-3 1 5-3 3-3 1-3-3z" fill={color} />
        </g>
      )}
      {emblemId === 'dusk_raiders' && (
        <g stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 12h12v7l-6 5-6-5v-7z" fill="#8A1C1C" fillOpacity="0.45" />
          <circle cx="16" cy="15" r="3.5" fill={color} />
          <line x1="16" y1="7" x2="16" y2="11" />
        </g>
      )}
      {emblemId === 'sons_of_horus' && (
        <g stroke={color} strokeWidth="1.5">
          <path d="M6 16s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z" fill={color} fillOpacity="0.25" />
          <ellipse cx="16" cy="16" rx="2" ry="4.5" fill={color} />
        </g>
      )}
      {emblemId === 'alpha_legion' && (
        <g stroke={color} strokeWidth="1.5" strokeLinecap="round">
          <path d="M9 22c0-5 3-11 7-11s7 6 7 11" />
          <path d="M12 14l4-5 4 5" />
          <circle cx="16" cy="17" r="2" fill={color} />
          <line x1="8" y1="22" x2="24" y2="22" />
        </g>
      )}
      {emblemId === 'solar_auxilia' && (
        <g stroke={color} strokeWidth="1.4">
          <circle cx="16" cy="16" r="4.5" fill={color} fillOpacity="0.3" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line key={deg} x1="16" y1="6.5" x2="16" y2="10" transform={`rotate(${deg} 16 16)`} />
          ))}
        </g>
      )}
      {emblemId === 'mechanicum' && (
        <g stroke={color} strokeWidth="1.5">
          <circle cx="16" cy="16" r="6" strokeDasharray="3 2" />
          <circle cx="16" cy="16" r="3" fill={color} fillOpacity="0.4" />
          <path d="M16 13v6M13 16h6" />
        </g>
      )}
      {emblemId === 'imperial_knights' && (
        <g stroke={color} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M10 9h12v9l-6 6-6-6V9z" fill={color} fillOpacity="0.22" />
          <path d="M16 9v15M10 14h12" />
        </g>
      )}
      {emblemId === 'custodes' && (
        <g stroke={color} strokeWidth="1.5" strokeLinecap="round">
          <path d="M7 13l5 2 4-7 4 7 5-2-3 8H10l-3-8z" fill={color} fillOpacity="0.3" />
          <line x1="16" y1="8" x2="16" y2="24" />
        </g>
      )}
      {emblemId === 'dark_angels' && (
        <g stroke={color} strokeWidth="1.5" strokeLinecap="round">
          <line x1="16" y1="6" x2="16" y2="25" />
          <line x1="12" y1="11" x2="20" y2="11" />
          <path d="M7 14l7 3M25 14l-7 3M8 18l6 2M24 18l-6 2" />
        </g>
      )}
      {emblemId === 'imperial_fists' && (
        <g stroke={color} strokeWidth="1.5" strokeLinejoin="round">
          <rect x="11" y="10" width="10" height="11" rx="2" fill={color} fillOpacity="0.3" />
          <line x1="14" y1="10" x2="14" y2="16" />
          <line x1="18" y1="10" x2="18" y2="16" />
          <line x1="11" y1="23" x2="21" y2="23" />
        </g>
      )}
      {emblemId === 'ultramarines' && (
        <path d="M11 22h-2v-2h1.5a6.5 6.5 0 1 1 11 0H23v2h-2" stroke={color} strokeWidth="2" strokeLinecap="round" />
      )}
      {emblemId === 'blood_angels' && (
        <g stroke={color} strokeWidth="1.5">
          <path d="M16 8c3 4 4 7 4 10a4 4 0 1 1-8 0c0-3 1-6 4-10z" fill={color} fillOpacity="0.4" />
          <path d="M6 15l5 2M26 15l-5 2" />
        </g>
      )}
      {emblemId === 'blackshields' && (
        <g stroke={color} strokeWidth="1.5">
          <path d="M10 9h12v9l-6 6-6-6V9z" fill={color} fillOpacity="0.18" />
          <line x1="9" y1="22" x2="23" y2="10" stroke="#8A1C1C" strokeWidth="2" />
        </g>
      )}
      {![
        'luna_wolves',
        'dusk_raiders',
        'sons_of_horus',
        'alpha_legion',
        'solar_auxilia',
        'mechanicum',
        'imperial_knights',
        'custodes',
        'dark_angels',
        'imperial_fists',
        'ultramarines',
        'blood_angels',
        'blackshields'
      ].includes(emblemId) && (
        <g stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="16,6 18.5,13.5 26,16 18.5,18.5 16,26 13.5,18.5 6,16 13.5,13.5" fill={color} fillOpacity="0.25" />
          <circle cx="16" cy="16" r="2.2" fill={color} />
        </g>
      )}
    </svg>
  );
}

const NODE_CATEGORIES = [
  { id: 'imperial_world', label: 'Mondo Imperiale / Osservatorio', short: 'Mondo' },
  { id: 'forge_world', label: 'Mondo Forgia (Mechanicum)', short: 'Forgia' },
  { id: 'fortress_asteroid', label: 'Asteroide-Fortezza (Star Fort)', short: 'Fortezza' },
  { id: 'quarantine_station', label: 'Stazione di Quarantena / Orbitale', short: 'Stazione' },
  { id: 'space_hulk_minor', label: 'Space Hulk — Classe Minore', short: 'Hulk Min.' },
  { id: 'space_hulk_major', label: 'Space Hulk — Classe Maggiore', short: 'Hulk Mag.' },
  { id: 'space_hulk_colossal', label: 'Space Hulk — Classe Colossale', short: 'Hulk Col.' },
  { id: 'void_hulk', label: 'Cantiere Orbitale / Relitto', short: 'Relitto' },
  { id: 'planetoid', label: 'Planetoide / Mondo Minerario', short: 'Planetoide' },
  { id: 'warp_anomaly', label: 'Anomalia Warp / Campo Detriti', short: 'Anomalia' },
  { id: 'astropathic_relay', label: 'Faro Astropatico / Rotta', short: 'Faro' }
];

// ============================================================================
// UPLOAD MEDIA SU SUPABASE STORAGE (CON FALLBACK BASE64 LOCALE)
// ============================================================================
function compressImageFile(file, maxSize = 1080, quality = 0.8) {
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onerror=reader.onabort=()=>reject(new Error('File illeggibile')); reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(ev.target.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Immagine non valida'));
      img.src = String(ev.target.result);
    };
    reader.readAsDataURL(file);
  });
}

async function uploadImageSmart(file, folder = 'uploads', maxSize = 1080, quality = 0.82) {
  if (isSupabaseConfigured && typeof uploadMediaFile === 'function') {
    try {
      const publicUrl = await uploadMediaFile(file, folder);
      if (publicUrl) return { url: publicUrl, storedInCloud: true };
    } catch {
      // Fallback locale se bucket o policy mancanti
    }
  }
  if(isSupabaseConfigured)window.alert('Storage non raggiungibile. La copia compressa sarà inclusa nei dati della campagna.');
  const dataUrl = await compressImageFile(file, maxSize, quality);
  if(dataUrl.length>800000)throw Error("Immagine troppo pesante. Riducila e riprova."); return { url: dataUrl, storedInCloud: false };
}

// ============================================================================
// MAPPA BASE PULITA & DATI DEMO
// ============================================================================
const CLEAN_BASE_NODES = [
  {
    id: 'vespera-tertia',
    name: 'Vespera Tertia',
    nodeCategory: 'imperial_world',
    type: 'Mondo Imperiale / Osservatorio',
    coords: 'CPZ-01 // 44.2N - 18.7E',
    x: 34,
    y: 42,
    zone: 'Margine Interno',
    description:
      'Antico sistema di osservatori astronomici che custodiscono lastre cristalline di navigazione pre-imperiali lungo il confine della Coronid Prohibition Zone.',
    connections: ['stazione-quarantena-iv', 'cordone-gholem', 'hulk-ferrum-maledictum'],
    subUnits: [
      { id: 'su-vt-1', name: 'Osservatorio Cristallino', controllerId: 'neutral', note: 'Archivio di rotte astronomiche pre-Vecchia Notte.' },
      { id: 'su-vt-2', name: 'Spazioporto Orbitale Vespera', controllerId: 'neutral', note: 'Principale punto di attracco per incrociatori.' },
      { id: 'su-vt-3', name: 'Stazione Estrattiva Gamma', controllerId: 'neutral', note: 'Riserve di prometio e materiali ceramici.' }
    ]
  },
  {
    id: 'stazione-quarantena-iv',
    name: 'Stazione di Quarantena IV',
    nodeCategory: 'quarantine_station',
    type: 'Stazione di Quarantena / Orbitale',
    coords: 'CPZ-C4 // 19.5N - 09.1E',
    x: 24,
    y: 72,
    zone: 'Cordone Esterno',
    description:
      'Una delle fortezze automatizzate del Cordone Imperiale deputate al controllo degli accessi alla Coronid Prohibition Zone.',
    connections: ['vespera-tertia', 'cordone-gholem'],
    subUnits: [
      { id: 'su-sq-1', name: 'Batterie Difensive Automatizzate', controllerId: 'neutral', note: 'Protocolli di interdizione ancora attivi.' },
      { id: 'su-sq-2', name: 'Banchina di Riparazione', controllerId: 'neutral', note: 'Struttura intatta ma priva di guarnigione.' }
    ]
  },
  {
    id: 'cordone-gholem',
    name: 'Cordone Gholem-Ships',
    nodeCategory: 'warp_anomaly',
    type: 'Anomalia Warp / Campo Detriti',
    coords: 'CPZ-GH // 61.0S - 44.8E',
    x: 56,
    y: 74,
    zone: 'Cordone Esterno',
    description:
      'Settore pattugliato dalle autonome navi cacciatrici Gholem-ships. Relitti di spedizioni clandestine testimoniano la letalità del perimetro.',
    connections: ['vespera-tertia', 'stazione-quarantena-iv', 'margine-numinal'],
    subUnits: [
      { id: 'su-cg-1', name: 'Campo Relitti del Cordone', controllerId: 'neutral', note: 'Ricco di componenti archeotecnologici.' },
      { id: 'su-cg-2', name: 'Boa di Interdizione IX', controllerId: 'neutral', note: 'Segnale di quarantena attivo su tutte le bande.' }
    ]
  },
  {
    id: 'margine-numinal',
    name: 'Margine di Numinal',
    nodeCategory: 'astropathic_relay',
    type: 'Faro Astropatico / Rotta',
    coords: 'CPZ-NM // 79.4N - 77.2E',
    x: 78,
    y: 52,
    zone: 'Confine Agathon',
    description:
      'Punto di transito strategico verso il Dominio di Agathon e le rotte che conducono al Segmentum Solar.',
    connections: ['cordone-gholem', 'hulk-ferrum-maledictum'],
    subUnits: [
      { id: 'su-mn-1', name: 'Faro Astropatico', controllerId: 'neutral', note: 'Ripetitore danneggiato ma riparabile.' },
      { id: 'su-mn-2', name: 'Postazione di Dogana', controllerId: 'neutral', note: "Abbandonata all'inizio dell'Eresia." }
    ]
  },
  {
    id: 'hulk-ferrum-maledictum',
    name: 'Hulk "Ferrum Maledictum"',
    nodeCategory: 'space_hulk_major',
    type: 'Space Hulk — Classe Maggiore',
    coords: 'CPZ-SH2 // 42.0N - 58.3E',
    x: 54,
    y: 26,
    zone: 'Interno Proibito (Alla Deriva)',
    description:
      'Conglomerato di tre incrociatori della Grande Crociata e un trasporto minerario fusi dal Warp. Emerge periodicamente dalle correnti della Zona Proibita.',
    connections: ['vespera-tertia', 'margine-numinal'],
    subUnits: [
      { id: 'su-fm-1', name: 'Ponte Comando Fuso', controllerId: 'neutral', note: 'Sistemi auspex parzialmente riattivabili.' },
      { id: 'su-fm-2', name: 'Camera del Reattore A-IV', controllerId: 'neutral', note: 'Radiazioni residue, alta priorità Mechanicum.' },
      { id: 'su-fm-3', name: 'Stiva Reliquie Sigillata', controllerId: 'neutral', note: "Obiettivo primario per squadre d'abbordaggio Zone Mortalis." }
    ]
  }
];

const CLEAN_CAMPAIGN_DATA = {
  schemaVersion: SCHEMA_VERSION,
  mapTier: 1,
  dynasties: [],
  characters: [],
  nodes: CLEAN_BASE_NODES,
  battles: [],
  timelineEvents: [
    {
      id: 'tl-launch-01',
      date: '014.M31',
      category: 'Evento GM',
      title: 'Rottura del Cordone della Coronid Prohibition Zone',
      summary:
        'Con il collasso delle rotte imperiali nei Coronid Deeps dopo Beta-Garmon, il perimetro di quarantena inizia a cedere. Diverse dinastie di Rogue Trader convergono verso la Zona Proibita in cerca di rotte sicure e reliquie.',
      relatedNodeId: 'cordone-gholem',
      author: 'Archivista GM'
    }
  ],
  voxDispatches: [
    {
      id: 'vox-launch-01',
      date: '014.M31',
      senderName: 'Boa di Interdizione IX',
      dynastyId: null,
      channel: 'Intercettazione Vox',
      title: 'AVVISO AUTOMATICO DI QUARANTENA // CORONID REACH',
      body: '++ TRASMISSIONE AUTOMATICA DEPARTMENTO CARTOGRAPHICAE ++ ZONA PROIBITA DI CORONID SOTTO INTERDIZIONE PERPETUA. OGNI VASCELLO PRIVATO PRIVO DI SIGILLO DELLA CANCELLERIA VERRÀ INTERCETTATO DALLE UNITÀ GHOLEM-SHIPS. ++ FINE SEGNALE ++'
    }
  ]
};

const DEMO_INITIAL_DATA = {
  schemaVersion: SCHEMA_VERSION,
  mapTier: 1,
  dynasties: [
    {
      id: 'waldenstein',
      name: 'Casa Waldenstein',
      primus: 'Alexander von Waldenstein',
      affiliation: 'Lealista',
      origin: 'Terra, Europa',
      flagship: 'Incrociatore pesante Auctoritas',
      motto: 'Nullius fortunae obnoxii — Soggetti a nessuna sorte',
      heraldry: "Astore d'oro ad ali spiegate in campo cremisi, sormontato da una corona murale di ferro.",
      emblemId: 'rogue_trader',
      color: '#C5A059',
      bannerUrl: '',
      groupPhotoUrl: '',
      startingNodeId: 'saxum-iuramenti',
      overview:
        "La Casa Waldenstein, formalmente conosciuta negli archivi della Cancelleria Imperiale come Domus Mercatoria et Militans Waldensteinensis, era una dinastia di Rogue Trader Militant di origine terrana, costituitasi durante gli ultimi decenni della Grande Crociata e rimasta fedele all'Imperatore dell'Umanità durante l'Eresia di Horus.",
      sections: [
        {
          title: 'I. Origini e Warrant of Trade',
          content:
            "Le origini documentate della famiglia Waldenstein risalgono ai territori montuosi dell'Europa continentale. Nel 962.M30 venne concessa alla famiglia una Warrant of Trade ereditaria promulgata durante l'amministrazione di Malcador il Sigillita. A bordo dell'incrociatore pesante Auctoritas, la dinastia ha riunito numerose formazioni lealiste isolate."
        },
        {
          title: 'II. Il Patto di Vespera e Saxum Iuramenti',
          content:
            "Nel 009.M31, nell'orbita di Vespera Tertia, Alexander von Waldenstein stipulò il Pactum Peregrinantium con il pretore Edran Veyr dei Dusk Raiders, integrando nella spedizione i veterani terrani di Saxum Iuramenti (Dusk Raiders, Luna Wolves, 418ª Coorte della Solar Auxilia e la Compagnia della Soglia)."
        }
      ],
      subfactions: [
        {
          id: 'sf-dusk-raiders',
          name: 'Dusk Raiders (Distaccamento di Agathon)',
          category: 'Legiones Astartes — XIV Death Guard / Dusk Raiders',
          emblemId: 'dusk_raiders',
          color: '#9CA3AF',
          notes: '1.000 Astartes veterani terrani della XIV Legione guidati dal Pretore Edran Veyr.'
        },
        {
          id: 'sf-luna-wolves',
          name: 'Luna Wolves (Battaglione Terrano)',
          category: 'Legiones Astartes — XVI Sons of Horus / Luna Wolves',
          emblemId: 'luna_wolves',
          color: '#E5E7EB',
          notes: '1.000 Astartes lealisti della XVI Legione al comando del Pretore Tiber Acastor.'
        },
        {
          id: 'sf-solar-auxilia',
          name: '418ª Coorte Solar Auxilia "Custodes Portae"',
          category: 'Solar Auxilia',
          emblemId: 'solar_auxilia',
          color: '#D97706',
          notes: '4.000 effettivi guidati dal Legate Marshal Mikhail von Waldenstein.'
        },
        {
          id: 'sf-soglia',
          name: 'Compagnia della Soglia',
          category: 'Questoris Familia / Imperial Knights',
          emblemId: 'imperial_knights',
          color: '#C5A059',
          notes: 'Cinque Cavalieri mendicanti guidati da Lord Scion Aldren Valcor sul Cerastus Castigator Lex Peregrina.'
        }
      ]
    },
    {
      id: 'jhuttlander',
      name: 'Flotta Corsara Jhuttlander',
      primus: 'Rom Jhuttlander',
      affiliation: 'Traditore',
      origin: '63ª Flotta di Spedizione',
      flagship: "Incrociatore d'Assalto Praedator",
      motto: 'Ex Umbra Praeda',
      heraldry: 'Teschio incoronato su campo nero bordato di verde mare.',
      emblemId: 'sons_of_horus',
      color: '#8A1C1C',
      bannerUrl: '',
      groupPhotoUrl: '',
      startingNodeId: 'cordone-gholem',
      overview:
        'Ex esploratore al servizio della 63ª Flotta di Spedizione del Signore della Guerra, Rom Jhuttlander ha sfruttato la propria conoscenza della Coronid Prohibition Zone per trasformarne i margini in una base di incursioni contro le rotte lealiste.',
      sections: [
        {
          title: 'I. Le Incursioni dalla Zona Proibita',
          content:
            'Durante la Guerra Manachea, i vascelli di Jhuttlander hanno violato ripetutamente il Cordone Gholem-Ships per depredare convogli imperiali e recuperare archeotecnologia dai relitti della zona.'
        }
      ],
      subfactions: [
        {
          id: 'sf-jhutt-soh',
          name: 'Distaccamento Incursori della XVI',
          category: 'Legiones Astartes — XVI Sons of Horus / Luna Wolves',
          emblemId: 'sons_of_horus',
          color: '#3B7A6C',
          notes: "Squadre Reaver d'assalto orbitale legate ai patti di saccheggio di Jhuttlander."
        }
      ]
    }
  ],
  characters: [
    {
      id: 'char-alexander',
      kind: 'character',
      dynastyId: 'waldenstein',
      subfactionId: null,
      name: 'Alexander von Waldenstein',
      role: 'Rogue Trader Primus',
      status: 'Attivo',
      imageUrl: '',
      bio: "Detentore della Warrant of Trade dal 005.M31 dopo la scomparsa del padre Frederick. Stratega lucido e diffidente verso le concentrazioni di potere personale, comanda la spedizione dalla plancia Aula Praetoria dell'Auctoritas.",
      honors: [
        { id: 'h-alex-1', type: 'Onorificenza', title: 'Firmatario del Patto di Vespera', date: '009.M31' },
        { id: 'h-alex-2', type: 'Cicatrice', title: 'Ricostruzione Cibernetica (Occhio e Arto)', date: '003.M31' }
      ],
      evolution:
        "Dalla stipula del Patto di Vespera fino alle prime schermaglie nella Coronid Prohibition Zone, Alexander ha consolidato la propria autorità trasformando una dinastia mercantile in una coalizione militare capace di resistere all'isolamento dell'Eresia."
    },
    {
      id: 'char-edran',
      kind: 'character',
      dynastyId: 'waldenstein',
      subfactionId: 'sf-dusk-raiders',
      name: 'Edran Veyr',
      role: 'Pretore dei Dusk Raiders (XIV Legione)',
      status: 'Attivo',
      imageUrl: '',
      bio: 'Veterano terrano di origine albionica, eletto comandante militare della forza riunita a Saxum Iuramenti dopo il ripudio di Mortarion.',
      honors: [{ id: 'h-edr-1', type: 'Onorificenza', title: 'Giuramento di Saxum Iuramenti', date: '006.M31' }],
      evolution:
        "Pilastro tattico della spedizione, Edran Veyr ha guidato i Dusk Raiders nella difesa dell'Osservatorio Cristallino di Vespera Tertia, guadagnando la piena fiducia della corte Waldenstein."
    },
    {
      id: 'char-tiber',
      kind: 'character',
      dynastyId: 'waldenstein',
      subfactionId: 'sf-luna-wolves',
      name: 'Tiber Acastor',
      role: 'Pretore dei Luna Wolves (XVI Legione)',
      status: 'Attivo',
      imageUrl: '',
      bio: "Comandante del battaglione terrano che ha cancellato l'Occhio di Horus dalle proprie corazze per ripristinare il bianco e la mezzaluna dei Luna Wolves.",
      honors: [{ id: 'h-tib-1', type: 'Rivalità', title: 'Giurato Nemico degli Incursori di Jhuttlander', date: '014.M31' }],
      evolution:
        'Impegnato costantemente a dimostrare la fedeltà dei propri guerrieri davanti a un Imperium diffidente, Acastor conduce gli assalti più rischiosi della flotta.'
    },
    {
      id: 'unit-31-compagnia',
      kind: 'unit',
      dynastyId: 'waldenstein',
      subfactionId: 'sf-dusk-raiders',
      name: '31ª Compagnia "Muro d\'Albione"',
      role: 'Fanteria di Linea Astartes (300 effettivi)',
      status: 'Attivo',
      imageUrl: '',
      bio: 'Principale formazione di linea dei Dusk Raiders di Agathon, guidata dal Centurione Hadran Morn. Specializzata in difesa ostinata e avanzata sotto fuoco pesante.',
      honors: [{ id: 'h-u31-1', type: 'Onorificenza', title: "Difensori dell'Osservatorio di Vespera", date: '014.M31' }],
      evolution: ''
    },
    {
      id: 'char-jhutt',
      kind: 'character',
      dynastyId: 'jhuttlander',
      subfactionId: null,
      name: 'Rom Jhuttlander',
      role: 'Rogue Trader Rinnegato',
      status: 'Attivo',
      imageUrl: '',
      bio: 'Navigatore spregiudicato e razziatore della Coronid Prohibition Zone, legato alle forze del Signore della Guerra.',
      honors: [],
      evolution: ''
    }
  ],
  nodes: [
    ...CLEAN_BASE_NODES.map((n) =>
      n.id === 'vespera-tertia'
        ? {
            ...n,
            connections: [...n.connections, 'saxum-iuramenti'],
            subUnits: n.subUnits.map((su, idx) => (idx === 0 ? { ...su, controllerId: 'waldenstein' } : su))
          }
        : n.id === 'cordone-gholem'
        ? {
            ...n,
            subUnits: n.subUnits.map((su, idx) => (idx === 0 ? { ...su, controllerId: 'jhuttlander' } : su))
          }
        : n
    ),
    {
      id: 'saxum-iuramenti',
      name: 'Saxum Iuramenti',
      nodeCategory: 'fortress_asteroid',
      type: 'Asteroide-Fortezza (Star Fort)',
      coords: 'CPZ-SI // 68.1N - 31.4E',
      x: 72,
      y: 28,
      zone: 'Margine Agathon (Origine Wiki)',
      description:
        "Asteroide-fortezza situato lungo l'accesso proveniente da Numinal, luogo del giuramento lealista dei contingenti aggregati a Casa Waldenstein.",
      connections: ['vespera-tertia', 'margine-numinal', 'hulk-ferrum-maledictum'],
      subUnits: [
        { id: 'su-si-1', name: 'Rocca del Giuramento', controllerId: 'waldenstein', note: 'Presidiata dai Dusk Raiders e dalla 418ª Coorte.' },
        { id: 'su-si-2', name: 'Bacini di Carena Orbitali', controllerId: 'waldenstein', note: 'Rifornimento e manutenzione per la flotta.' }
      ]
    }
  ],
  battles: [
    {
      id: 'battle-vespera-01',
      title: "Schermaglia dell'Osservatorio Cristallino",
      date: '014.M31',
      nodeId: 'vespera-tertia',
      subUnitName: 'Osservatorio Cristallino',
      belligerentA: 'Casa Waldenstein',
      belligerentB: 'Flotta Corsara Jhuttlander',
      outcome: 'Vittoria Decisiva — Casa Waldenstein',
      characterIds: ['char-alexander', 'char-edran', 'unit-31-compagnia', 'char-jhutt'],
      imageUrl: '',
      quote:
        "«Non cedemmo le rocce d'Europa durante l'Unificazione; non cederemo le carte stellari di Vespera a un predone del Signore della Guerra.» — Estratto dal registro di bordo dell'Auctoritas, 014.M31",
      summary:
        "Nel 014.M31 le forze d'avanguardia della Flotta Corsara Jhuttlander tentarono un colpo di mano orbitale sull'Osservatorio Cristallino di Vespera Tertia per impadronirsi delle antiche lastre di navigazione. Il Pretore Edran Veyr schierò la 31ª Compagnia \"Muro d'Albione\" lungo i bastioni esterni, respingendo l'abbordaggio mentre Alexander von Waldenstein coordinava il fuoco di sbarramento dall'orbita.",
      sections: [
        {
          title: 'I. Preludio allo Scontro',
          content:
            "Intercettata una trasmissione anomala proveniente dal Cordone Gholem-Ships, Rom Jhuttlander lanciò un'incursione rapida verso Vespera Tertia contando sull'isolamento della guarnigione locale."
        },
        {
          title: 'II. La Difesa dei Dusk Raiders',
          content:
            "Sotto la guida di Edran Veyr, la 31ª Compagnia \"Muro d'Albione\" trasformò i corridoi dell'Osservatorio Cristallino in una trappola di logoramento, costringendo gli incursori a ritirarsi verso le proprie navette d'assalto."
        }
      ]
    }
  ],
  timelineEvents: [
    {
      id: 'tl-01',
      date: '009.M31',
      category: 'Alleanza',
      title: 'Stipula del Patto di Vespera (Pactum Peregrinantium)',
      summary:
        "Nell'orbita di Vespera Tertia, Alexander von Waldenstein ed Edran Veyr sanciscono l'aggregazione delle forze di Saxum Iuramenti sotto la Warrant of Trade.",
      relatedNodeId: 'vespera-tertia',
      author: 'Archivio Dinastico'
    },
    {
      id: 'tl-02',
      date: '014.M31',
      category: 'Evento GM',
      title: 'Emersione dello Space Hulk "Ferrum Maledictum"',
      summary:
        'I sensori del Cordone rilevano la riemersione dal Warp di un agglomerato navale di Classe Maggiore nel cuore della Coronid Prohibition Zone.',
      relatedNodeId: 'hulk-ferrum-maledictum',
      author: 'Archivista GM'
    }
  ],
  voxDispatches: [
    {
      id: 'vox-01',
      date: '014.M31',
      senderName: 'Alexander von Waldenstein',
      dynastyId: 'waldenstein',
      channel: 'Proclama Dinastico',
      title: 'Editto di Transito — Orbita di Vespera Tertia',
      body: 'A tutti i comandanti fedeli al Trono nel Coronid Reach: la Casa Waldenstein garantisce asilo logistico e riparazioni presso Saxum Iuramenti e Vespera Tertia a ogni formazione lealista provvista di ruolini verificabili. Qualsiasi vascello battente insegne del Traditore sarà trattato come ostile.'
    },
    {
      id: 'vox-02',
      date: '014.M31',
      senderName: 'Rom Jhuttlander',
      dynastyId: 'jhuttlander',
      channel: 'Intercettazione Vox',
      title: 'Avvertimento dal Cordone Gholem-Ships',
      body: "++ SEGNALE PARZIALMENTE DECIFRATO ++ ...dite al mercante dell'Auctoritas che le lastre di Vespera non lo salveranno dalle Gholem-ships. Il Ferrum Maledictum appartiene a chi osa prenderlo per primo... ++ FINE ++"
    }
  ]
};

function migrateCampaignData(saved) {
  if (!saved || typeof saved !== 'object') return DEMO_INITIAL_DATA;
  return {
    ...DEMO_INITIAL_DATA,
    ...saved,
    schemaVersion: SCHEMA_VERSION,
    mapTier: saved.mapTier || 1,
    dynasties: Array.isArray(saved.dynasties)
      ? saved.dynasties.map((d) => ({
          ...d, emblemId: d.emblemId || 'rogue_trader',
          bannerUrl: d.bannerUrl || '',
          groupPhotoUrl: d.groupPhotoUrl || '',
          subfactions: Array.isArray(d.subfactions)
            ? d.subfactions.map((sf) => ({
                emblemId: sf.emblemId || suggestEmblemId(sf.category || sf.name),
                color: sf.color || '#C5A059',
                ...sf
              }))
            : [],

        }))
      : [],
    characters: Array.isArray(saved.characters)
      ? saved.characters.map((c) => ({
          ...c, kind: c.kind || 'character',
          imageUrl: c.imageUrl || '',
          honors: Array.isArray(c.honors) ? c.honors : [],

        }))
      : [],
    nodes: Array.isArray(saved.nodes) ? normalizeRoutes(saved.nodes) : CLEAN_BASE_NODES,
    battles: Array.isArray(saved.battles) ? saved.battles.map((b) => ({ imageUrl: '', ...b, summary:b.summary||'', characterIds:b.characterIds||[] })) : [],
    timelineEvents: Array.isArray(saved.timelineEvents) ? saved.timelineEvents : [],
    voxDispatches: Array.isArray(saved.voxDispatches) ? saved.voxDispatches : []
  };
}

function extractLocationsFromWikiText(text = '') {
  if (!text || text.trim().length < 20) return [];
  const candidates = [];
  const regex =
    /\b(?:sistema(?:\s+di)?|pianeta|luna(?:\s+di)?|stazione(?:\s+di)?|asteroide(?:-fortezza)?(?:\s+di)?|fortezza(?:\s+di)?|mondo(?:\s+di)?|presso|orbita\s+di)\s+([A-Z][A-Za-zÀ-ÿ0-9'’-]+(?:\s+[A-Z][A-Za-zÀ-ÿ0-9'’-]+){0,2})/g;
  let match;
  const seen = new Set();
  while ((match = regex.exec(text)) !== null) {
    const name = match[1].trim();
    const low = name.toLowerCase();
    if (name.length > 3 && !seen.has(low) && !['Terra', 'Imperium', 'Segmentum', 'Grande'].includes(name)) {
      seen.add(low);
      candidates.push(name);
    }
    if (candidates.length >= 4) break;
  }
  return candidates;
}

function generateFreeCoordinates(existingNodes, mapTier = 1) {
  const spread = mapTier === 1 ? 100 : mapTier === 2 ? 128 : 156+Math.max(0,mapTier-3)*20;
  const minX = 50 - spread * 0.42;
  const maxX = 50 + spread * 0.42;
  const minY = 50 - spread * 0.4;
  const maxY = 50 + spread * 0.4;

  for (let attempt = 0; attempt < 35; attempt++) {
    const x = Math.round(minX + Math.random() * (maxX - minX));
    const y = Math.round(minY + Math.random() * (maxY - minY));
    const tooClose = existingNodes.some((n) => Math.hypot(n.x - x, n.y - y) < 16);
    if (!tooClose) return { x, y };
  }
  for(let ring=0;;ring++) for(let i=0;i<32;i++){
    const r=16*ring,x=Math.round(50+r*Math.cos(i*Math.PI/16)),y=Math.round(50+r*Math.sin(i*Math.PI/16));
    if(existingNodes.every(n=>Math.hypot(n.x-x,n.y-y)>=16))return {x,y};
  }
}

function findNearestNodeIds(x, y, existingNodes, count = 2) {
  return [...existingNodes]
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
    .slice(0, count)
    .map((n) => n.id);
}

function WikiText({ text, entities, onNavigate }) {
  const safeText = typeof text === 'string' ? text : String(text || '');
  const { regex, entityMap } = useMemo(() => {
    const map = new window.Map();
    const valid = (entities || []).filter((e) => e && e.name && e.name.trim().length > 2);
    if (!valid.length) return { regex: null, entityMap: map };

    const sorted = [...valid].sort((a, b) => b.name.length - a.name.length);
    const escaped = [];
    for (const ent of sorted) {
      const key = ent.name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, ent);
        escaped.push(ent.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      }
    }
    if (!escaped.length) return { regex: null, entityMap: map };
    return { regex: new RegExp(`(${escaped.join('|')})`, 'gi'), entityMap: map };
  }, [entities]);

  if (!safeText) return null;
  const linked = value => {
  if (!regex) return value;

  const parts = value.split(regex);
  return (
    <span>
      {parts.map((part, idx) => {
        const hit = entityMap.get(part.toLowerCase());
        if (hit) {
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onNavigate(hit)}
              className="text-[#E6C987] underline decoration-[#C5A059]/60 hover:text-[#FFF3D1] hover:decoration-[#E6C987] font-medium transition-colors inline"
              title={`Apri voce Wiki: ${hit.name}`}
            >
              {part}
            </button>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
  };
  return <span>{safeText.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map((token,i)=>{
    if(i%2===0) return <React.Fragment key={i}>{linked(token)}</React.Fragment>;
    return token.startsWith('**') ? <strong key={i}>{linked(token.slice(2,-2))}</strong>
      : <em key={i}>{linked(token.slice(1,-1))}</em>;
  })}</span>;
}

function wikiChapters(sections) {
  const chapters=[];
  for(const section of sections){
    let title=section.title, lines=[];
    function flush(){
      const content=lines.join('\n').trim();
      if(content || (title && title!=='I. Cronache Dinastiche')) chapters.push({title,content});
      lines=[];
    }
    for(const line of String(section.content||'').split(/\r?\n/)){
      const heading=line.match(/^#\s+(.+)/);
      if(heading){flush();title=heading[1].trim()}
      else lines.push(line);
    }
    flush();
  }
  return chapters;
}

function Chronicle({sections,entities,onNavigate}){
  const chapters=useMemo(()=>wikiChapters(sections),[sections]);
  const root=useRef(null);
  if(!chapters.length)return null;
  function expand(open){root.current.querySelectorAll('details').forEach(el=>{el.open=open})}
  return <div ref={root} className="space-y-3 min-w-0 break-words">
    <div className="flex flex-wrap gap-3 text-xs text-[#E6C987] items-center">
      <select aria-label="Indice della Wiki" className="min-w-0 max-w-full flex-1 bg-[#101318] border border-[#C5A059]/30 p-2 rounded" value="" onChange={e=>{
        if(!e.target.value)return;
        const el=root.current.children[Number(e.target.value)+1];
        el.open=true;
        el.querySelector('summary')?.focus({preventScroll:true});
        el.scrollIntoView({block:'start'});
      }}>
        <option value="">Indice della Wiki</option>
        {chapters.map((c,i)=><option key={i} value={i}>{c.title}</option>)}
      </select>
      <button type="button" onClick={()=>expand(true)}>Apri tutto</button>
      <button type="button" onClick={()=>expand(false)}>Chiudi tutto</button>
    </div>
    {chapters.map((c,i)=>c.content?
      <details className="scroll-mt-32" key={i} open>
        <summary className="cursor-pointer font-imperial text-lg text-[#E6C987] border-b border-[#C5A059]/20 pb-1 mb-2">{c.title}</summary>
        <WikiRichBlocks content={c.content} entities={entities} onNavigate={onNavigate}/>
      </details>:<h2 key={i} className="scroll-mt-32 font-imperial text-xl text-[#F3DFB1] pt-3">{c.title}</h2>)}
  </div>
}

const shipClassRegex = /^(?:incrociatore(?:\s+pesante|\s+d'assalto|\s+da\s+battaglia)?|fregata|cacciatorpediniere|trasporto|corazzata|vanguardia|nave\s+di\s+linea)/i;

function WikiRichBlocks({ content, entities, onNavigate }) {
  const lines = String(content || '').split(/\r?\n/);
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i].trim();
    if (!raw) { i++; continue; }
    if (raw.startsWith('### ')) { blocks.push({ type: 'subh', text: raw.replace(/^###\s+/, '') }); i++; continue; }
    if (raw.startsWith('> ')) {
      const q = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) { q.push(lines[i].trim().replace(/^>\s+/, '')); i++; }
      blocks.push({ type: 'quote', text: q.join(' ') });
      continue;
    }
    if (raw.startsWith('|') && raw.endsWith('|')) {
      const tLines = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { tLines.push(lines[i].trim()); i++; }
      const rows = tLines.filter((l) => !/^\|[\s\-:|]+\|$/.test(l)).map((l) => l.slice(1, -1).split('|').map((c) => c.trim()));
      if (rows.length > 0) blocks.push({ type: 'table', headers: rows[0], rows: rows.slice(1) });
      continue;
    }
    if (raw.startsWith('- ') || raw.startsWith('* ')) {
      const items = [];
      while (i < lines.length && (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))) { items.push(lines[i].trim().replace(/^[-*]\s+/, '')); i++; }
      blocks.push({ type: 'list', items });
      continue;
    }
    const l1 = lines[i + 1]?.trim() || '';
    const l2 = lines[i + 2]?.trim() || '';
    if (raw && !raw.startsWith('#') && shipClassRegex.test(l1) && l2) {
      const fleetRows = [];
      while (i + 2 < lines.length) {
        const nName = lines[i]?.trim() || '';
        const nClass = lines[i + 1]?.trim() || '';
        const nDesc = lines[i + 2]?.trim() || '';
        if (!nName || !shipClassRegex.test(nClass) || !nDesc) break;
        fleetRows.push([nName, nClass, nDesc]);
        i += 3;
        while (i < lines.length && !lines[i].trim()) i++;
      }
      if (fleetRows.length > 0) {
        blocks.push({ type: 'table', headers: ['Vascello / Formazione', 'Classe', 'Ruolo Operativo'], rows: fleetRows });
        continue;
      }
    }
    blocks.push({ type: 'p', text: raw });
    i++;
  }

  return (
    <div className="space-y-3">
      {blocks.map((b, idx) => {
        if (b.type === 'subh') return <h4 key={idx} className="font-imperial text-base text-[#E6C987] pt-2">{b.text}</h4>;
        if (b.type === 'quote') return <blockquote key={idx} className="p-3 rounded bg-[#101318] border-l-4 border-[#C5A059] font-imperial italic text-xs sm:text-sm text-[#E6C987]"><WikiText text={b.text} entities={entities} onNavigate={onNavigate} /></blockquote>;
        if (b.type === 'table') {
          return (
            <div key={idx} className="overflow-x-auto rounded-lg border border-[#C5A059]/30">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#1C2028] text-[#E6C987] font-imperial">
                  <tr>{b.headers.map((h, hi) => (<th key={hi} className="px-3 py-2 border-b border-[#C5A059]/25">{h}</th>))}</tr>
                </thead>
                <tbody className="divide-y divide-[#C5A059]/15 bg-[#101318]">
                  {b.rows.map((r, ri) => (<tr key={ri}>{r.map((cell, ci) => (<td key={ci} className="px-3 py-2 text-[#D1C9BA]"><WikiText text={cell} entities={entities} onNavigate={onNavigate} /></td>))}</tr>))}
                </tbody>
              </table>
            </div>
          );
        }
        if (b.type === 'list') return <ul key={idx} className="list-disc pl-5 space-y-1 text-sm text-[#D1C9BA]">{b.items.map((item, ii) => (<li key={ii}><WikiText text={item} entities={entities} onNavigate={onNavigate} /></li>))}</ul>;
        return <p key={idx} className="text-sm text-[#D1C9BA] leading-relaxed"><WikiText text={b.text} entities={entities} onNavigate={onNavigate} /></p>;
      })}
    </div>
  );
}

function StatusBadge({ status, large = false }) {
  const styles =
    status === 'Attivo'
      ? 'bg-emerald-950/70 text-emerald-300 border-emerald-600/40'
      : status === 'Deceduto'
      ? 'bg-red-950/70 text-red-300 border-red-600/40'
      : 'bg-amber-950/70 text-amber-300 border-amber-600/40';
  return (
    <span className={`inline-flex items-center rounded border font-mono-imp uppercase tracking-wider ${styles} ${large ? 'px-2.5 py-1 text-xs' : 'px-1.5 py-0.5 text-[10px]'}`}>
      {status || 'Attivo'}
    </span>
  );
}

// Bug 4 fix: reset automatico di imgFailed quando cambia src
const CAMPAIGN_BADGE=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100">
<defs><linearGradient id="brass" x2="0" y2="1"><stop stop-color="#fff0b0"/><stop offset="1" stop-color="#b88a42"/></linearGradient></defs>
<path d="M50 3 94 15 90 60Q86 78 50 97Q14 78 10 60L6 15Z" fill="#17191e" stroke="url(#brass)" stroke-width="4"/>
<path d="M50 10 86 20 83 58Q80 72 50 89Z" fill="#831f2a"/>
<path fill="#ffe1a1" d="M50 9 53 18 65 21 53 24 50 33 47 24 35 21 47 18Z"/>
<g fill="none" stroke="#ffe4a8" stroke-width="5.6" stroke-linejoin="miter">
<path d="M24 64V36H35C49 36 49 51 35 51H24M34 51 46 64M48 35 55 62 63 44 71 62 79 35"/>
</g>
<path fill="#edc47a" d="M33 70H67L62 74H38ZM43 77H57L50 83Z"/></svg>`;
const BADGE_SRC='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(CAMPAIGN_BADGE);
function BrandLogo(){
  useEffect(()=>{
    const link=document.querySelector('link[rel="icon"]')||document.createElement('link');
    link.rel='icon'; link.type='image/svg+xml'; link.href=BADGE_SRC;
    if(!link.isConnected) document.head.appendChild(link);
  },[]);
  return <img src={BADGE_SRC} alt="Rogue Wars" className="shrink-0 w-12 h-12 sm:w-16 sm:h-16" />;
}

// ============================================================================
// APP PRINCIPALE
// ============================================================================
async function vault163(op,p={}){
 const {data,error}=await supabase.rpc('rw_stability',{op,p});
 if(error)throw Error(error.code==='PGRST202'?'Installa lo script SQL 1.6.3.':error.message);
 return data;
}
const fmt163=x=>new Date(x).toLocaleString('it-IT');
function mediaPaths163(doc){
 const paths=new Set(),base=import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/,'')+'/storage/v1/object/public/campaign-media/';
 JSON.parse(doc,(_,x)=>{
  if(typeof x==='string'&&x.startsWith(base)){
   const path=decodeURIComponent(x.slice(base.length).split('?')[0]);
   if(!/^[a-zA-Z0-9._/-]+$/.test(path)||path.split('/').some(s=>!s||s==='..'||s==='.'))throw Error('Percorso immagine da verificare');
   paths.add(path);
  }
  return x;
 });
 return [...paths];
}
async function encode163(blob){
 return new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>fail(Error('Immagine illeggibile'));reader.readAsDataURL(blob)});
}
async function digest163(blob){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');
}
function Vault163({reload}){
 const [board,show]=useState(null),[busy,wait]=useState(false),[message,tell]=useState(''),[label,write]=useState('');
 const [preview,compare]=useState(null),[code,type]=useState(''),[media,include]=useState(true);
 const bucket=supabase.storage.from('campaign-media');
 async function execute(fn){
  wait(true);tell('');
  try{await fn()}catch(err){tell(err.message||'Operazione non completata. Aggiorna l’elenco.')}finally{wait(false)}
 }
 async function refresh(){show(await vault163('list'))}
 useEffect(()=>{execute(refresh)},[]);
 async function save(){
  await vault163('save',{label});write('');await refresh();tell('Copia salvata su Supabase. Usa Scarica per conservarla anche fuori dal progetto.');
 }
 async function download(id){
  const copy=await vault163('export',{id});
  const paths=mediaPaths163(copy.document);
  const files=[];
  if(media)for(const path of paths){
   tell('Immagini · '+(files.length+1)+' / '+paths.length);
   const {data,error}=await bucket.download(path);
   if(error)throw Error('Immagine non scaricabile · '+path+'. Puoi esportare i soli dati.');
   files.push({path,hash:await digest163(data),data:await encode163(data)});
  }
  const blob=new Blob([JSON.stringify({...copy,files})],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='Rogue-Wars-163-'+id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
  tell('Esportazione preparata · '+files.length+' immagini incorporate. Conserva il file in un luogo riservato.');
 }
 async function inspect(id,file){
  compare(null);type('');
  let result;
  if(file){
   const input=JSON.parse(await file.text());
   if(!input.id||typeof input.document!=='string'||!Array.isArray(input.files))throw Error('Scegli una copia 1.6.3 di questa campagna.');
   result=await vault163('verify',{id:input.id,document:input.document});
   const expected=new Set(mediaPaths163(input.document)),files=[];
   for(const f of input.files){
    if(!expected.delete(f.path)||!/^data:image\/(png|jpeg|webp);base64,/.test(f.data))throw Error('Allegato inatteso.');
    const blob=await (await fetch(f.data)).blob();
    if(blob.size>10485760||await digest163(blob)!==f.hash)throw Error('Immagine corrotta · '+f.path);
    files.push({path:f.path,blob});
   }
   result.files=files;
  }else result=await vault163('preview',{id});
  compare(result);tell('Confronto pronto. Nessuna modifica applicata.');
 }
 async function restore(){
  if(!preview||code!=='RIPRISTINA'||!window.confirm('Sostituire i dati della campagna? I giocatori dovranno ricaricare la pagina.'))return;
  const r=await vault163('restore',{id:preview.id,guard:preview.guard,confirm:code});
  const files=preview.files||[];compare(null);type('');
  const issues=[];
  for(const f of files){
   try{
    const {data}=await bucket.download(f.path);
    if(data){if(await digest163(data)!==await digest163(f.blob))issues.push(f.path);continue}
    const {error}=await bucket.upload(f.path,f.blob,{upsert:false,contentType:f.blob.type});
    if(error)issues.push(f.path);
   }catch{issues.push(f.path)}
  }
  window.alert('Dati ripristinati. Copia precedente · '+r.safety+(issues.length?'\nImmagini da verificare, nessuna sovrascrittura · '+issues.join(', '):''));
  await reload();
 }
 const labels={map_nodes:'Nodi',dynasties:'Dinastie',characters:'Effettivi',battles:'Battaglie',fleets:'Flotte',engagements:'Ingaggi',ledger:'Registro',versions163:'Versioni',links:'Comandi',command_log:'Assegnazioni storiche',timeline_events:'Eventi',vox_dispatches:'Vox'};
 return <fieldset disabled={busy} className={card160}>
  <h3 className={heading160}>Archivio di sicurezza · 1.6.3</h3>
  <p>La copia sul server comprende campagna, comandi, flotte, ordini, ingaggi, registri, diplomazia e dossier riservati, decreti e versioni narrative. Gli account e i ruoli restano invariati. Le immagini su Storage sono collegate.</p>
  <div className="flex flex-wrap items-center gap-2"><input maxLength={90} value={label} onChange={ev=>write(ev.target.value)} className={field160+' flex-1'} placeholder="Nome della copia"/><button className={gold160} onClick={()=>execute(save)}>Crea copia GM</button><button className={btn160} onClick={()=>execute(refresh)}>Aggiorna elenco</button></div>
  <label className="block"><input type="checkbox" checked={media} onChange={e=>include(e.target.checked)}/> Includi nel download le immagini collegate di campaign-media</label>
  <label className="block text-xs">Verifica file 1.6.3 con la copia sul server<input className={field160} type="file" accept=".json" onChange={e=>{const f=e.target.files[0];e.target.value='';if(f)execute(()=>inspect(null,f))}}/></label>
  <p role="status" className="text-amber-200">{message||(busy?'Operazione in corso…':'')}</p>
  {preview&&<div className="rounded border border-amber-600/60 p-3 space-y-2">
   <h4 className={heading160}>Confronto · {preview.label}</h4>
   <table className="w-full text-left text-xs"><thead><tr><th>Archivio</th><th>Ora</th><th>Copia</th></tr></thead><tbody>{Object.entries(labels).map(([k,t])=><tr key={k} className={preview.now[k]!==preview.then[k]?'text-amber-200':''}><td>{t}</td><td>{preview.now[k]}</td><td>{preview.then[k]}</td></tr>)}</tbody></table>
   <p>Il ripristino sostituisce anche le modifiche a parità di conteggio. Crea automaticamente una copia dello stato precedente. Avvisa i giocatori prima di procedere.</p>
   <p>Immagini allegate · {preview.files?.length||0}. Recupero separato dopo il ripristino, solo per file mancanti. Lo storico amministrativo rimane.</p>
   <input className={field160} value={code} onChange={e=>type(e.target.value)} placeholder="Scrivi RIPRISTINA"/>
   <div className="flex gap-2"><button className={btn160} onClick={()=>compare(null)}>Annulla confronto</button><button className={gold160} disabled={code!=='RIPRISTINA'} onClick={()=>execute(restore)}>Ripristina campagna</button></div>
  </div>}
  {board?.copies.length===0&&<p>Nessuna copia ancora salvata.</p>}
  <p className="text-xs">Il confronto dei file richiede la copia originale sul server. I download contengono dati riservati e appunti del GM.</p>
  <div className="max-h-64 overflow-auto">{board?.copies.map(c=><div key={c.id} className="border-t border-gray-700 py-2 flex gap-2 items-center flex-wrap"><div className="flex-1 min-w-40"><strong>{c.label}</strong><p className="text-xs">{fmt163(c.stamp)} · {c.counts.battles} battaglie · {c.counts.fleets} flotte</p></div><button className={btn160} onClick={()=>execute(()=>download(c.id))}>Scarica</button><button className={btn160} onClick={()=>execute(()=>inspect(c.id))}>Confronta</button></div>)}</div>
  <details><summary className="cursor-pointer">Registro GM · ultime 60 operazioni</summary><div className="max-h-52 overflow-auto">{board?.log.map((l,i)=><p key={i} className="text-xs border-t border-gray-700 py-1">{fmt163(l.stamp)} · {l.gm} · {l.action} · {l.item}</p>)}</div></details>
 </fieldset>
}
function Revision163({battle,people,setData}){
 const [versions,list]=useState(null),[draft,edit]=useState(''),[msg,tell]=useState(''),[busy,wait]=useState(false);
 const notes=versions?.find(v=>v.kind==='rapporto'&&v.body?.notes)?.body.notes||'';
 async function history(){
  wait(true);tell('');
  try{list(await vault163('history',{item:battle.id}))}catch(err){tell(err.message)}finally{wait(false)}
 }
 async function generate(){
  wait(true);tell('Archivista al lavoro…');
  const r=await callArchivistAI('battle_chronicle','Rielabora la cronaca in 200–450 parole, trattando A e B come avversari e omettendo attribuzioni contraddittorie, senza alterare avvenimenti o attribuire azioni ai presenti per il solo fatto che compaiono nell’elenco.',{
   titolo:battle.title,data:battle.date,settore:battle.subUnitName,esito:battle.outcome,A:battle.belligerentA,B:battle.belligerentB,
   esitoCodificato:battle.resolution?.outcomeKey,appunti:notes.slice(0,6500),presenti:people.map(c=>c.name+' · '+(battle.resolution?.sideA?.includes(c.dynastyId)?'A':battle.resolution?.sideB?.includes(c.dynastyId)?'B':'lato ignoto')).join(', ').slice(0,1600)
  });
  if(r.isLiveAI){edit(r.text);tell('Bozza da revisionare. La cronaca pubblicata è invariata.')}else tell(r.error);
  wait(false);
 }
 async function apply(){
  if(!draft.trim()||!window.confirm('Pubblicare questa versione della cronaca?'))return;
  wait(true);
  const ok=await setData(prev=>({...prev,battles:prev.battles.map(b=>b.id===battle.id?{...b,summary:draft.trim()}:b)}));
  if(ok){edit('');await history();tell('Cronaca pubblicata e versione precedente conservata.')}
  else tell('Salvataggio non confermato.');
  wait(false);
 }
 return <details onToggle={ev=>{if(ev.currentTarget.open&&!versions&&!busy)history()}} className={card160}>
  <summary className="cursor-pointer text-[#efd49a]">Archivista GM · appunti e versioni</summary>
  <fieldset className="space-y-2 min-w-0" disabled={busy}>
   <p className="text-xs text-gray-400">La rigenerazione usa gli atti e gli appunti originali. Se mancano appunti, la cronaca sarà breve. Puoi usare una versione come bozza manuale.</p>
   {notes&&<p className="whitespace-pre-wrap max-h-44 overflow-auto">{notes}</p>}
   {versions?.map(v=><details key={v.id}><summary className="cursor-pointer">{fmt163(v.stamp)} · {v.kind}</summary><p className="whitespace-pre-wrap">{v.body.text||v.body.story||v.body.notes}</p>
   {v.body.notes&&v.body.story&&<p className="whitespace-pre-wrap text-gray-400">{v.body.notes}</p>}
   {(v.body.text||v.body.story)&&<button className={btn160} onClick={()=>edit(v.body.text||v.body.story)}>Usa come bozza</button>}</details>)}
   <div className="flex gap-2 flex-wrap"><button className={btn160} onClick={history}>Rileggi versioni</button><button disabled={!versions} className={btn160} onClick={generate}>Rigenera cronaca</button></div>
   {draft&&<><textarea className={field160} rows={9} value={draft} onChange={ev=>edit(ev.target.value)}/><button className={gold160} onClick={apply}>Pubblica revisione</button> <button className={btn160} onClick={()=>edit('')}>Scarta bozza</button></>}
  </fieldset><p role="status">{msg}</p>
 </details>
}
function Progress163(){
 const [elapsed,seconds]=useState(0);
 useEffect(()=>{const timer=setInterval(()=>seconds(x=>x+1),1000);return ()=>clearInterval(timer)},[]);
 return <span aria-live="polite">Archivista al lavoro · {elapsed} s</span>
}
function Diagnostics163(){
 const [msg,tell]=useState(''),[busy,wait]=useState(false);
 async function check(){
  wait(true);
  try{
   const r=await callArchivistAI('diagnostic','');
   tell(r.isLiveAI?r.text:r.error);
  }finally{wait(false)}
 }
 return <div className={card160}>
  <button className={btn160} disabled={busy} onClick={check}>{busy?'Verifica in corso…':'Diagnostica Archivista'}</button>
  <span className="block text-xs" role="status">{msg||'Verifica la sessione e la configurazione senza generare testo.'}</span>
 </div>
}
function Alerts163({go}){
 const [counts,set]=useState(null);
 useEffect(()=>{
  let live=true,running=false;
  async function check(){
   if(document.hidden||running)return;
   running=true;
   try{const r=await supabase.rpc('rw_alerts163');if(live&&!r.error)set(r.data)}catch{}finally{running=false}
  }
  check();const id=setInterval(check,60000);
  document.addEventListener('visibilitychange',check);window.addEventListener('rw-update',check);
  return ()=>{live=false;clearInterval(id);document.removeEventListener('visibilitychange',check);window.removeEventListener('rw-update',check)};
 },[]);
 if(!counts?.total)return null;
 return <button className="ml-3 text-[#9ad7cd] underline" onClick={go}>Ingaggi aperti {counts.total} · in verifica {counts.review} · rettifiche {counts.corrections}</button>
}

export default function App() {
  const [generation,reset]=useState(0);
  return <CampaignSession key={generation} resetSession={()=>reset(n=>n+1)}/>;
}

function CampaignSession({resetSession}) {
  const {data,setData,retrySave,session,state,failed,recovery,recover,load,login,logout}=useCampaign(()=>{
    if(isSupabaseConfigured)return {...CLEAN_CAMPAIGN_DATA,nodes:[],timelineEvents:[],voxDispatches:[]};
    try{const saved=localStorage.getItem(STORAGE_KEY);if(saved)return migrateCampaignData(JSON.parse(saved))}catch{}
    return migrateCampaignData(DEMO_INITIAL_DATA);
  },migrateCampaignData,STORAGE_KEY,resetSession);

  const [snapshots, setSnapshots] = useState(() => {
    try {
      const raw = localStorage.getItem(SNAPSHOTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });
  const [vault,openVault]=useState(false);
  const [snapshotLabel, setSnapshotLabel] = useState('');

  const [toast, setToast] = useState(null);
  const toastTimer=useRef();
  useEffect(()=>()=>clearTimeout(toastTimer.current),[]);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    clearTimeout(toastTimer.current);toastTimer.current=setTimeout(() => setToast(null), 4000);
  };

  const role = session?.role || 'guest';
  useEffect(()=>{if(failed)setToast(null)},[failed]);
  const isLoggedIn = role === 'admin' || role === 'player';

  useEffect(() => {
    try {
      localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(snapshots));
    } catch {
      showToast('Quota browser insufficiente per salvare altre istantanee.', 'error');
    }
  }, [snapshots]);

  const [activeTab, setActiveTab] = useState('map');
  useEffect(()=>{if(state!=='Caricamento'&&((!isLoggedIn&&['strategy','engagements'].includes(activeTab))||(role!=='admin'&&activeTab==='command')))setActiveTab('map')},[role,isLoggedIn,activeTab,state]);
  const [selectedNodeId, setSelectedNodeId] = useState(() => data.nodes[0]?.id || '');
  const [selectedDynastyId, setSelectedDynastyId] = useState(() => data.dynasties[0]?.id || '');
  const [selectedBattleId, setSelectedBattleId] = useState(() => data.battles[0]?.id || '');
  const [selectedCharId, setSelectedCharId] = useState(() => data.characters[0]?.id || '');

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showDynastyWizard, setShowDynastyWizard] = useState(false);
  const [showSubfactionModal, setShowSubfactionModal] = useState(false);
  const [charModalKind, setCharModalKind] = useState(null);
  const [showBattleWizard, setShowBattleWizard] = useState(false);
  const [showAddNodeModal, setShowAddNodeModal] = useState(false);

  useEffect(() => {
    if (data.nodes.length && !data.nodes.some((n) => n.id === selectedNodeId)) setSelectedNodeId(data.nodes[0].id);
    if (data.dynasties.length && !data.dynasties.some((d) => d.id === selectedDynastyId)) setSelectedDynastyId(data.dynasties[0].id);
    else if (!data.dynasties.length && selectedDynastyId) setSelectedDynastyId('');
    if (data.battles.length && !data.battles.some((b) => b.id === selectedBattleId)) setSelectedBattleId(data.battles[0].id);
    else if (!data.battles.length && selectedBattleId) setSelectedBattleId('');
    if (data.characters.length && !data.characters.some((c) => c.id === selectedCharId)) setSelectedCharId(data.characters[0].id);
    else if (!data.characters.length && selectedCharId) setSelectedCharId('');
  }, [data, selectedNodeId, selectedDynastyId, selectedBattleId, selectedCharId]);

  const allEntities = useMemo(() => {
    const list = [];
    data.dynasties.forEach((d) => {
      list.push({ type: 'dynasty', id: d.id, name: d.name });
      if (d.primus) list.push({ type: 'dynasty', id: d.id, name: d.primus });
    });
    data.characters.forEach((c) => list.push({ type: 'character', id: c.id, name: c.name }));
    data.nodes.forEach((n) => list.push({ type: 'node', id: n.id, name: n.name }));
    data.battles.forEach((b) => list.push({ type: 'battle', id: b.id, name: b.title }));
    return list;
  }, [data]);

  const handleCrossLinkNavigate = (entity) => {
    if (!entity) return;
    if (entity.type === 'dynasty') { setSelectedDynastyId(entity.id); setActiveTab('wiki'); }
    else if (entity.type === 'character') { setSelectedCharId(entity.id); setActiveTab('characters'); }
    else if (entity.type === 'node') { setSelectedNodeId(entity.id); setActiveTab('map'); }
    else if (entity.type === 'battle') { setSelectedBattleId(entity.id); setActiveTab('battles'); }
  };

  const handleLogout = async () => {
    try{await signOutUser()}catch(error){showToast(error.message,'error');return}
    logout();
    setActiveTab("map");

    showToast('Disconnesso. Modalità Visitatore Pubblico (sola lettura).', 'info');
  };

  const handleSaveSnapshot = () => {
    const label = snapshotLabel.trim() || `Versione ${snapshots.length + 1} (${new Date().toLocaleDateString('it-IT')})`;
    const newSnap = { id: `snap-${crypto.randomUUID()}`, label, createdAt: new Date().toLocaleString('it-IT'), payload: stripHeavyBase64ForSnapshot(data) };
    setSnapshots((prev) => [newSnap, ...prev].slice(0, 10));
    setSnapshotLabel('');
    showToast(`Istantanea leggera "${label}" salvata.`);
  };

  const handleRestoreSnapshot = (snap) => {
    if (!snap?.payload) return;
    if(!window.confirm('Ripristinare la versione senza le immagini locali escluse?'))return; setData(migrateCampaignData(snap.payload),true);
    setShowResetModal(false);
    showToast(`Campagna ripristinata alla versione "${snap.label}".`, 'info');
  };

  const handleDeleteSnapshot = (snapId) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== snapId));
    showToast('Istantanea eliminata.', 'info');
  };

  const handleExportBackup = () => {
    try {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rogue-wars-backup-v${SCHEMA_VERSION}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Copia parziale esportata. Flotte e ingaggi sono esclusi.');
    } catch { showToast('Impossibile esportare il backup.', 'error'); }
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw=JSON.parse(String(reader.result));
        validateBackup(raw);
        if(!window.confirm('Importazione parziale. Può modificare la mappa e i collegamenti delle flotte. Hai già creato un backup GM?'))return;
        setData(migrateCampaignData(raw),true);
        showToast('Backup importato e migrato con successo.');
      } catch (error) { showToast(error.message, 'error'); }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const reset = async wipe => {
    if(role!=='admin'||!window.confirm(wipe?'Azzerare la campagna e cancellare tutte le istantanee locali?':'Azzerare la campagna conservando le istantanee?'))return;
    if(!await setData(structuredClone(CLEAN_CAMPAIGN_DATA),true))return;
    if(wipe)setSnapshots([]);
    setShowResetModal(false);
    showToast('Campagna azzerata.');
  };
  const handleLaunchCleanCampaign=()=>reset(false);
  const handleWipeAllSaves=()=>reset(true);

  const navItems = [
    { id: 'map', label: 'Mappa', fullLabel: 'Mappa Stellare', icon: Compass },
    { id: 'wiki', label: 'Wiki', fullLabel: 'Wiki Dinastie', icon: BookOpen },
    { id: 'battles', label: 'Battaglie', fullLabel: 'Cronache & Battaglie', icon: Swords },
    { id: 'characters', label: 'OdB', fullLabel: 'Personaggi & Unità', icon: Users },
    { id: 'timeline', label: 'Cronologia', fullLabel: 'Cronologia', icon: Clock },
    { id: 'vox', label: 'Vox', fullLabel: 'Dispacci Vox', icon: Radio },
    ...(isLoggedIn?[{id:'strategy',label:'Strategia',fullLabel:'Strategia',icon:Shield},{id:'engagements',label:'Ingaggi',fullLabel:'Ingaggi',icon:Swords},{id:'diplomacy',label:'Diplomazia',fullLabel:'Diplomazia',icon:Seal190}]:[]),
    ...(supabase?[{id:'roll',label:'Albo',fullLabel:'Albo dinastico',icon:Shield}]:[]),
    {id:'books',label:'Volumi',fullLabel:'Remembrancer',icon:BookOpen},
    ...(role==='admin'?[{id:'command',label:'Plancia GM',fullLabel:'Plancia GM',icon:Compass}]:[])
  ];

  return (
    <div className="min-h-screen bg-[#0D0F14] text-[#E6E0D4] flex flex-col selection:bg-[#C5A059]/30">
      <div role="status" className="bg-[#12151B] p-2 text-center text-xs text-[#E6C987]">RW 2.0.0-rc.1 · {state}
        {supabase&&isLoggedIn&&state==='Sincronizzato'&&<button className="ml-3 underline" onClick={()=>{if(window.confirm('Ricaricare la campagna? Le modifiche non salvate nei moduli andranno perse.'))window.location.reload()}}>Ricarica campagna</button>}
        {supabase&&isLoggedIn&&<Alerts163 key={session.userId} go={()=>setActiveTab('engagements')}/>}
        {state.startsWith('Errore') && <button className="ml-3 underline" onClick={load}>Riprova</button>}
      </div>
      {(state==='Salvataggio'||state==='Caricamento'||failed||recovery) &&
        <div className="fixed inset-0 z-[100] bg-black/80 grid place-items-center">
          <div className="max-w-md p-5 space-y-4 rounded bg-[#161920]">
            {recovery?<form className="space-y-3" onSubmit={async e=>{
              e.preventDefault();const password=e.currentTarget.elements.password.value;
              const {error}=await supabase.auth.updateUser({password});
              if(error)return window.alert(error.message);
              recover(false);load();
            }}><h2>Nuova password</h2><input name="password" autoComplete="new-password" type="password" required minLength={8} className="text-black p-2"/><button className="block">Salva password</button></form>:
            <><p>{state}</p>{failed&&<>
              <p>La modifica è solo in memoria. Salva una copia prima di ricaricare.</p>
              {!failed.conflict&&<button disabled={state==='Salvataggio'} className="block underline" onClick={retrySave}>Riprova il salvataggio</button>}
              <button onClick={handleExportBackup} className="underline">Esporta copia JSON</button>
              <button onClick={()=>{if(window.confirm('Scartare la copia locale e rileggere il server?'))load()}} className="ml-3 underline">Ricarica server</button>
            </>}</>}
          </div>
        </div>}
      <style>{`
        .font-imperial { font-family: Georgia, "Times New Roman", serif; }
        .font-mono-imp { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
        .cogitator-grid {
          background-image:
            linear-gradient(to right, rgba(197, 160, 89, 0.06) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(197, 160, 89, 0.06) 1px, transparent 1px);
          background-size: 32px 32px;
        }
      `}</style>

      {toast && !failed && state!=='Salvataggio' && (
        <div className={`fixed bottom-4 right-4 z-[70] max-w-sm px-4 py-3 rounded-lg border shadow-2xl text-xs font-medium backdrop-blur-md ${toast.type === 'error' ? 'bg-[#2A1215]/95 border-[#8A1C1C] text-red-200' : toast.type === 'info' ? 'bg-[#161B24]/95 border-[#C5A059]/60 text-[#E6C987]' : 'bg-[#13221C]/95 border-emerald-500/50 text-emerald-200'}`}>
          {toast.msg}
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#12151B]/95 backdrop-blur-md border-b border-[#C5A059]/30">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo />
            <div className="min-w-0">
              <h1 className="font-imperial text-[11px] sm:text-lg font-bold tracking-wider text-[#E6C987] sm:truncate">HORUS HERESY: ROGUE WARS</h1>
              <p className="font-mono-imp hidden sm:block text-[11px] text-[#9CA3AF] uppercase tracking-widest truncate">Una campagna narrativa di Horus Heresy · Coronid Prohibition Zone</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {role === 'admin' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={supabase?()=>openVault(true):handleExportBackup} className="px-2.5 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/30 text-[11px] font-mono-imp text-[#E6C987] transition-colors">Backup</button>
                {!supabase&&<label className="px-2.5 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/30 text-[11px] font-mono-imp text-[#9CA3AF] hover:text-[#E6E0D4] cursor-pointer transition-colors">
                  Importa
                  <input type="file" accept="application/json" onChange={handleImportBackup} className="hidden" />
                </label>}
                <button type="button" onClick={() => setShowResetModal(true)} className="p-1.5 rounded bg-[#1C2028] hover:bg-[#8A1C1C]/30 border border-[#C5A059]/30 text-[#C5A059] transition-colors" title="Versioni, Salvataggi & Reset">
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            )}

            {isLoggedIn ? (
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setShowLoginModal(true)} className="px-2.5 py-1.5 rounded bg-[#1C2028] border border-[#C5A059]/40 text-[11px] font-mono-imp text-[#E6C987] max-w-[130px] sm:max-w-[200px] truncate" title="Profilo attivo">
                  {role === 'admin' ? 'GM Admin' : session.label}
                </button>
                <button type="button" onClick={handleLogout} className="p-2 rounded bg-[#1C2028] hover:bg-[#8A1C1C]/30 border border-[#C5A059]/30 text-[#9CA3AF] hover:text-[#E6E0D4]" title="Esci">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setShowLoginModal(true)} className="px-3 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold flex items-center gap-1.5">
                <LogIn className="w-3.5 h-3.5" />
                <span>Accedi</span>
              </button>
            )}
          </div>
        </div>

        <div className="border-t border-[#C5A059]/15 bg-[#0F1218]">
          <div className="max-w-7xl mx-auto px-2 sm:px-6 flex items-center gap-1 overflow-x-auto lg:flex-wrap no-scrollbar py-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button key={item.id} type="button" onClick={() => setActiveTab(item.id)} className={`flex items-center gap-1.5 px-2 py-2 rounded text-xs font-medium whitespace-nowrap transition-all shrink-0 ${active ? 'bg-[#C5A059]/20 text-[#F3DFB1] border border-[#C5A059]/60 shadow-sm' : 'text-[#9CA3AF] hover:text-[#E6E0D4] hover:bg-[#1A1E27] border border-transparent'}`}>
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">{item.label}</span>
                  <span className="hidden sm:inline">{item.fullLabel}</span>
                </button>
              );
            })}
            {role === 'admin' && (
              <button type="button" onClick={() => setShowResetModal(true)} className="md:hidden ml-auto px-2.5 py-2 rounded text-[11px] font-mono-imp text-[#C5A059] bg-[#1C2028] border border-[#C5A059]/30 shrink-0">Versioni</button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {activeTab==='books'&&<Press115 data={data}/>}
        {activeTab==='roll'&&supabase&&<Roll110 key={JSON.stringify([session?.userId,role,session?.dynastyId])} data={data} gm={role==='admin'} onNavigate={handleCrossLinkNavigate}/>}
        {activeTab==='diplomacy'&&isLoggedIn&&<Diplomacy190 key={JSON.stringify([session.userId,role,session.dynastyId])} data={data} session={session} onNavigate={handleCrossLinkNavigate}/>}
        {activeTab==='engagements'&&isLoggedIn&&<Engagements key={session.userId} data={data} session={session} done={async id=>{await load();setSelectedBattleId(id);setActiveTab('battles')}}/>}
        {activeTab==='command'&&role==='admin'&&<CommandBoard reload={load} key={session.userId} data={data}/>}
        {activeTab==='strategy'&&isLoggedIn&&<Strategy reload={load} key={session.userId||role} data={data} session={session} go={nodeId=>{setSelectedNodeId(nodeId);setActiveTab('map')}}/>}
        {activeTab === 'map' && (
          <StarMapSection key={JSON.stringify([session?.userId,role,session?.dynastyId])} session={session} onEngage={()=>setActiveTab('engagements')}
            data={data}
            setData={setData}
            role={role}
            selectedNodeId={selectedNodeId}
            setSelectedNodeId={setSelectedNodeId}
            onOpenAddNode={() => setShowAddNodeModal(true)}
            
            onSelectBattle={(id) => { setSelectedBattleId(id); setActiveTab('battles'); }}
            showToast={showToast}
          />
        )}
        {activeTab === 'wiki' && (
          <WikiSection
            data={data}
            setData={setData}
            role={role}
            session={session}
            isLoggedIn={isLoggedIn}
            selectedDynastyId={selectedDynastyId}
            setSelectedDynastyId={setSelectedDynastyId}
            allEntities={allEntities}
            onNavigate={handleCrossLinkNavigate}
            onOpenDynastyWizard={() => setShowDynastyWizard(true)}
            onOpenSubfactionModal={() => setShowSubfactionModal(true)}
            onOpenCharModal={(kind) => setCharModalKind(kind)}
            
            showToast={showToast}
          />
        )}
        {activeTab === 'battles' && (
          <BattlesSection session={session}
            data={data}
            setData={setData}
            role={role}
            isLoggedIn={isLoggedIn}
            selectedBattleId={selectedBattleId}
            setSelectedBattleId={setSelectedBattleId}
            allEntities={allEntities}
            onNavigate={handleCrossLinkNavigate}
            onOpenBattleWizard={() => setShowBattleWizard(true)}
            
            showToast={showToast}
          />
        )}
        {activeTab === 'characters' && (
          <CharactersSection
            data={data}
            setData={setData}
            role={role}
            session={session}
            selectedCharId={selectedCharId}
            setSelectedCharId={setSelectedCharId}
            allEntities={allEntities}
            onNavigate={handleCrossLinkNavigate}
            onSelectBattle={(id) => { setSelectedBattleId(id); setActiveTab('battles'); }}
            
            showToast={showToast}
          />
        )}
        {activeTab === 'timeline' && (
          <TimelineSection data={data} setData={setData} role={role} isLoggedIn={isLoggedIn} allEntities={allEntities} onNavigate={handleCrossLinkNavigate} onSelectBattle={(id) => { setSelectedBattleId(id); setActiveTab('battles'); }}  showToast={showToast} />
        )}
        {activeTab === 'vox' && (
          <VoxSection data={data} setData={setData} role={role} session={session} isLoggedIn={isLoggedIn} allEntities={allEntities} onNavigate={handleCrossLinkNavigate}  showToast={showToast} />
        )}
      </main>

      <footer className="border-t border-[#C5A059]/20 bg-[#0A0C10] py-4 px-4 text-center">
        <div className="max-w-5xl mx-auto space-y-1">
          <p className="font-imperial text-xs text-[#C5A059] tracking-wider">HORUS HERESY: ROGUE WARS — Campagna Narrativa Amatoriale di Gruppo (Coronid Prohibition Zone)</p>
          <p className="text-[11px] text-[#6B7280] leading-relaxed">Disclaimer: Questo portale è un progetto fan-made non ufficiale e senza scopo di lucro dedicato al gioco da tavolo Warhammer: The Horus Heresy. Tutti i marchi, nomi, fazioni, ambientazioni e proprietà intellettuali ufficiali appartengono a Games Workshop Limited.</p>
        </div>
      </footer>

      {showLoginModal && <LoginModal data={data} onClose={() => setShowLoginModal(false)} onLogin={(newSession) => { login(newSession); setShowLoginModal(false); showToast(`Accesso effettuato come ${newSession.label}.`); }} />}

      {vault&&role==='admin'&&supabase&&<ModalWrapper wide title="Backup e ripristino GM" onClose={()=>openVault(false)}><Vault163 reload={()=>{openVault(false);load()}}/></ModalWrapper>}
      {showResetModal && role==='admin' && (
        <ModalWrapper title="Strumenti GM — Versioni, Salvataggi & Reset" onClose={() => setShowResetModal(false)} wide>
          <div className="space-y-5 text-xs text-[#D1C9BA]">
            <div className="p-3.5 rounded-lg bg-[#101318] border border-[#C5A059]/30 space-y-2.5">
              <div className="font-imperial text-sm text-[#E6C987] font-semibold">Istantanea locale parziale</div>
              <p className="text-[11px] text-[#9CA3AF]">Esclude la parte strategica. Per il ripristino usa Backup GM. Le istantanee escludono le immagini base64 locali per proteggere la quota del browser.</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input value={snapshotLabel} onChange={(e) => setSnapshotLabel(e.target.value)} placeholder="es. Prima dell'assalto a Vespera Tertia" className="flex-1 bg-[#161920] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" />
                <button type="button" onClick={handleSaveSnapshot} className="px-4 py-2 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold shrink-0">+ Salva Versione</button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">Versioni Salvate ({snapshots.length}/10)</div>
              {snapshots.length === 0 ? (
                <p className="text-[11px] text-[#6B7280] italic p-3 rounded bg-[#101318] border border-[#C5A059]/15">Nessuna istantanea ancora salvata.</p>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {snapshots.map((snap) => (
                    <div key={snap.id} className="p-3 rounded-lg bg-[#101318] border border-[#C5A059]/25 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#F3DFB1] truncate">{snap.label}</div>
                        <div className="font-mono-imp text-[10px] text-[#9CA3AF]">{snap.createdAt} · {snap.payload?.dynasties?.length || 0} dinastie · {snap.payload?.battles?.length || 0} battaglie</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => handleRestoreSnapshot(snap)} className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-[11px] text-[#E6C987]">Ripristina</button>
                        <button type="button" onClick={() => handleDeleteSnapshot(snap.id)} className="p-1.5 rounded bg-[#1C2028] hover:bg-[#8A1C1C]/40 border border-[#C5A059]/20 text-[#9CA3AF] hover:text-red-200" title="Elimina versione"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#C5A059]/20">
              <button type="button" onClick={handleLaunchCleanCampaign} className="p-3 rounded-lg bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/50 text-left space-y-1">
                <div className="font-imperial text-sm text-[#E6C987] font-semibold">Ripristina da Zero (Mappa Pulita)</div>
                <p className="text-[11px] text-[#9CA3AF]">Azzera la campagna attuale (anche su Supabase) mantenendo le istantanee salvate.</p>
              </button>
              <button type="button" onClick={handleWipeAllSaves} className="p-3 rounded-lg bg-[#1C2028] hover:bg-[#8A1C1C]/30 border border-[#8A1C1C]/50 text-left space-y-1">
                <div className="font-imperial text-sm text-red-200 font-semibold">Cancella Tutti i Salvataggi</div>
                <p className="text-[11px] text-[#9CA3AF]">Elimina tutte le istantanee locali e riporta il portale (e Supabase) allo stato pulito.</p>
              </button>
            </div>

            <div className="pt-3 border-t border-[#C5A059]/20 flex flex-wrap gap-2">
              <button type="button" onClick={handleExportBackup} className="px-3 py-2 rounded bg-[#C5A059] text-[#0F1115] font-semibold">Esporta JSON parziale</button>
              <label className="px-3 py-2 rounded bg-[#1C2028] border border-[#C5A059]/40 text-[#E6C987] cursor-pointer">Importa JSON parziale<input type="file" accept="application/json" onChange={handleImportBackup} className="hidden" /></label>
            </div>
          </div>
        </ModalWrapper>
      )}

      {showDynastyWizard && (
        <DynastyWizardModal
          data={data}
          onClose={() => setShowDynastyWizard(false)}
          onCreate={(newDynasty, extractedChars, nodeAction) => {
            setData((prev) => {
              let updatedNodes = [...prev.nodes];
              if (nodeAction?.type === 'create_node' && nodeAction.node) {
                const newNode = nodeAction.node;
                updatedNodes = updatedNodes.map((n) => (newNode.connections.includes(n.id) ? { ...n, connections: Array.from(new Set([...n.connections, newNode.id])) } : n));
                updatedNodes.push(newNode);
              } else if (nodeAction?.type === 'claim_existing' && nodeAction.nodeId) {
                updatedNodes = updatedNodes.map((n) => {
                  if (n.id !== nodeAction.nodeId) return n;
                  return { ...n, subUnits: n.subUnits.map((su, idx) => (idx === n.subUnits.findIndex(s=>s.controllerId==="neutral") && su.controllerId === 'neutral' ? { ...su, controllerId: newDynasty.id, note: `Testa di ponte iniziale di ${newDynasty.name}.` } : su)) };
                });
              }
              const launchEvent = {
                id: `tl-dyn-${crypto.randomUUID()}`,
                date: '014.M31',
                category: 'Nuova Dinastia',
                title: `Ingresso di ${newDynasty.name} nella Coronid Prohibition Zone`,
                summary: `La flotta del Rogue Trader Primus ${newDynasty.primus} (${newDynasty.affiliation}) ha stabilito la propria presenza operativa presso ${nodeAction?.label || 'il margine del settore'}.`,
                relatedNodeId: nodeAction?.nodeId || nodeAction?.node?.id || null,
                author: 'Archivista IA'
              };
              return {
                ...prev,
                dynasties: [...prev.dynasties, newDynasty],
                characters: [...prev.characters, ...extractedChars],
                nodes: updatedNodes,
                timelineEvents: [launchEvent, ...prev.timelineEvents]
              };
            });

            setSelectedDynastyId(newDynasty.id);
            if (nodeAction?.node?.id) setSelectedNodeId(nodeAction.node.id);
            else if (nodeAction?.nodeId) setSelectedNodeId(nodeAction.nodeId);
            setShowDynastyWizard(false);
            showToast(`Dinastia "${newDynasty.name}" creata e posizionata sulla mappa!`);
          }}
        />
      )}

      {showSubfactionModal && selectedDynastyId && (
        <AddSubfactionModal dynasty={data.dynasties.find((d) => d.id === selectedDynastyId)} onClose={() => setShowSubfactionModal(false)} onAdd={(newSf) => { setData((prev) => ({ ...prev, dynasties: prev.dynasties.map((d) => (d.id === selectedDynastyId ? { ...d, subfactions: [...d.subfactions, newSf] } : d)) })); setShowSubfactionModal(false); showToast(`Sottofazione "${newSf.name}" aggregata.`); }} />
      )}

      {charModalKind && selectedDynastyId && (
        <AddCharacterModal kind={charModalKind} dynasty={data.dynasties.find((d) => d.id === selectedDynastyId)} onClose={() => setCharModalKind(null)} onAdd={(newChar) => { setData((prev) => ({ ...prev, characters: [...prev.characters, newChar] })); setSelectedCharId(newChar.id); setCharModalKind(null); showToast(`${charModalKind === 'unit' ? 'Unità' : 'Personaggio'} "${newChar.name}" aggiunto all'Ordine di Battaglia.`); }} />
      )}

      {showBattleWizard && (
        <BattleWizardModal session={session}
          data={data}
          onClose={() => setShowBattleWizard(false)}
          onCreate={(newBattle, statusUpdates) => {
            setData((prev) => ({
              ...prev,
              battles: [newBattle, ...prev.battles],
              characters: prev.characters.map((c) => (statusUpdates[c.id] ? { ...c, status: statusUpdates[c.id] } : c)),
            }));
            setSelectedBattleId(newBattle.id);
            setActiveTab('battles');
            setShowBattleWizard(false);
            showToast(`Cronaca Wiki "${newBattle.title}" archiviata!`);
          }}
        />
      )}

      {showAddNodeModal && (
        <AddNodeModal data={data} onClose={() => setShowAddNodeModal(false)} onAdd={(newNode) => { setData((prev) => ({ ...prev, nodes: [...prev.nodes.map((n) => (newNode.connections.includes(n.id) ? { ...n, connections: Array.from(new Set([...n.connections, newNode.id])) } : n)), newNode] })); setSelectedNodeId(newNode.id); setShowAddNodeModal(false); showToast(`Nodo "${newNode.name}" aggiunto alla Mappa Stellare.`); }} />
      )}
    </div>
  );
}

// ============================================================================
// SEZIONE 1: MAPPA STELLARE INTERATTIVA (ESPANSIONE VARIA + LEGENDA + DELETE)
// ============================================================================
function MapNodeIconSVG({ category, color, isPreview = false }) {
  const s = isPreview ? 1 : 0.36;
  const sw = isPreview ? 1.8 : 2.1;
  return (
    <g transform={`scale(${s})`} stroke={color} strokeWidth={sw} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {category === 'space_hulk_minor' && (<><polygon points="-6,-3 1,-6 6,-1 4,5 -4,4" fill="#12151B" /><line x1="-3" y1="-1" x2="3" y2="2" /><circle cx="-1" cy="1" r="1.2" fill={color} /></>)}
      {category === 'space_hulk_major' && (<><polygon points="-8,-4 -1,-8 7,-5 9,2 3,8 -6,6 -9,1" fill="#12151B" /><polygon points="-4,-2 2,-4 5,1 -1,4" fill={color} opacity="0.35" /><line x1="-7" y1="0" x2="7" y2="-1" /><line x1="0" y1="-7" x2="2" y2="7" /></>)}
      {category === 'space_hulk_colossal' && (<><circle cx="0" cy="0" r="10.8" strokeDasharray="2.5 2" opacity="0.65" /><polygon points="-9,-5 -3,-9 5,-8 10,-2 8,6 1,9 -7,7 -10,1" fill="#12151B" /><polygon points="-5,-3 3,-5 6,2 -2,5 -6,1" fill={color} opacity="0.45" /><line x1="-8" y1="-1" x2="8" y2="2" /><line x1="-2" y1="-8" x2="3" y2="8" /><circle cx="0" cy="0" r="2" fill={color} /></>)}
      {category === 'forge_world' && (<><circle cx="0" cy="0" r="7.5" fill="#12151B" strokeDasharray="3 1.5" /><circle cx="0" cy="0" r="3.2" fill={color} opacity="0.45" /></>)}
      {category === 'fortress_asteroid' && (<><polygon points="0,-9 8,-4 8,4 0,9 -8,4 -8,-4" fill="#12151B" /><polygon points="0,-4 4,0 0,4 -4,0" fill={color} /></>)}
      {category === 'quarantine_station' && (<><rect x="-6.5" y="-6.5" width="13" height="13" fill="#12151B" /><line x1="-9" y1="0" x2="9" y2="0" /><line x1="0" y1="-9" x2="0" y2="9" /></>)}
      {category === 'warp_anomaly' && (<><path d="M-7,0 C-4,-8 4,-8 7,0 C4,8 -4,8 -7,0 Z" fill="#12151B" strokeDasharray="2 1.5" /><circle cx="0" cy="0" r="2.5" fill={color} /></>)}
      {category === 'astropathic_relay' && (<><polygon points="0,-9 3,-2 9,0 3,2 0,9 -3,2 -9,0 -3,-2" fill="#12151B" /><circle cx="0" cy="0" r="2" fill={color} /></>)}
      {!['space_hulk_minor', 'space_hulk_major', 'space_hulk_colossal', 'forge_world', 'fortress_asteroid', 'quarantine_station', 'warp_anomaly', 'astropathic_relay'].includes(category) && (<><circle cx="0" cy="0" r="7.5" fill="#12151B" /><ellipse cx="0" cy="0" rx="10" ry="3.2" opacity="0.65" /></>)}
    </g>
  );
}

function describeControl(data,node){
    const subUnits = node.subUnits || [];
    if (!subUnits.length) return { label: 'Neutrale', color: '#9CA3AF', contested: false };
    const unique = Array.from(new Set(subUnits.map((su) => su.controllerId || 'neutral')));
    if (unique.length === 1 && unique[0] === 'neutral') return { label: 'Neutrale', color: '#9CA3AF', contested: false };
    if (unique.length === 1 && unique[0] !== 'neutral') {
      const dyn = data.dynasties.find((d) => d.id === unique[0]);
      return { label: dyn?.name || 'Controllato', color: dyn?.color || '#C5A059', contested: false };
    }
    return { label: 'Conteso', color: '#DC2626', contested: true };
  };

// I numeri di pagina rinviano ai due mission pack, senza incorporarne i testi.
const BRIEFINGS=[
 ['Crucial Supplies',11,'Deposito conteso. Quattro obiettivi di due valori diversi.', 'Hammer and Anvil'],
 ['Hidden Caches',12,'Ricerca di scorte nascoste. Controlla la dispersione prima di segnare i punti.', 'Search and Destroy'],
 ['Unknown Munitions',13,'Recupero di materiali dispersi. Il valore di ogni cassa può cambiare per ciascun giocatore.', 'Flanking Strike'],
 ['No Quarter',15,'Eliminazione delle forze nemiche con un’opzione aggiuntiva dopo il corpo a corpo.', 'Tip of the Spear'],
 ['Cut Off the Head',16,'Decapitazione del comando. Le sfide letali premiano il vincitore.', 'Determined Push'],
 ['Thin the Ranks',17,'Logoramento delle formazioni. Verifica i bonus per ruolo, vantaggio Prime e Line.', 'Dawn of War'],
 ['High Ground',18,'Controllo di cinque settori. Il centro vale più dei settori esterni.', 'Dawn of War'],
 ['Shattered Earth',19,'Controllo di quattro settori con instabilità tettonica variabile.', 'Search and Destroy'],
 ['Secure the Highway',21,'Controllo di cinque fasce. Lascia libera da terreno la corsia centrale.', 'Hammer and Anvil'],
 ['Sector Sweep',15,'Bonifica di ambienti interni e controllo di quattro obiettivi.'],
 ['Terminal Control',16,'Assalto ai terminali e controllo di cinque obiettivi.'],
 ['Signal Influx',17,'Triangolazione di segnali. Tre obiettivi cambiano posizione a ogni turno di battaglia.']
];
function suggestBrief(node,sector,goal){
  const closed=/^space_hulk/.test(node?.nodeCategory||'')||/stiva|reattore|cunicolo|corridoio|ponte comando|catacomb|intern[oi] (del|della)/i.test(sector?.name||'');
  if(goal==='boarding'||(closed&&goal==='auto')){
    const name=sector?.name||'';
    return /comando|terminal|batterie/i.test(name)?10:/boa|segnal|faro/i.test(name)?11:9;
  }
  if(goal!=='auto')return Number(goal);
  const preset={'su-vt-1':6,'su-vt-2':8,'su-vt-3':0,'su-sq-1':4,'su-sq-2':8,'su-cg-1':2,'su-cg-2':1,'su-mn-1':6,'su-mn-2':8};
  if(preset[sector?.id]!=null)return preset[sector.id];
  const text=sector?.name||'';
  if(/minier|deposit|estratt|riforn/i.test(text))return 0;
  if(/rovine|sism|bombard/i.test(text))return 7;
  if(/porto|attracco|ponte|dogana/i.test(text))return 8;
  return sector?6:3;
}
function contactReport(nodes,fleets,houses){
  const houseIds=new Set(houses.map(h=>h.id));
  const result=[];
  for(const node of nodes){
    const present=new Set(fleets.filter(f=>f.location===node.id&&houseIds.has(f.house)).map(f=>f.house));
    const owners=new Set((node.subUnits||[]).map(s=>s.controllerId).filter(k=>houseIds.has(k)));
    const parties=[...new Set([...present,...owners])];
    for(let i=0;i<parties.length;i++)for(let j=i+1;j<parties.length;j++){
      const a=parties[i],b=parties[j];
      if(!present.has(a)&&!present.has(b))continue;
      result.push({node,a,b,meeting:present.has(a)&&present.has(b)});
    }
  }
  return result;
}
const field160='block my-1 w-full min-w-0 rounded border border-[#c5a059]/40 bg-[#0c1118] text-[#eee5d3] p-2 text-sm';
const card160='min-w-0 space-y-3 rounded-lg border border-[#c5a059]/35 bg-[#151920] p-4 text-sm text-[#e2ded1] break-words';
const btn160='rounded border border-[#c5a059]/60 px-3 py-2 text-[#efd49a] hover:bg-[#c5a059]/15 disabled:opacity-40';
const gold160='rounded bg-[#d2ac61] text-[#10131a] font-semibold px-4 py-2 disabled:opacity-40';
const heading160='font-imperial text-xl text-[#efd49a]';
function isNPC(s){return ['neutral-garrison','cordon-gholem'].includes(s.controllerId)||(s.controllerId==='neutral'&&s.npc===true)}
const maps160=[
 ['Search and Destroy','M0 0H36V24H0Z','Quadranti opposti · esclusione centrale Ø 18″'],
 ['Hammer and Anvil','M0 0H24V48H0Z','24″ da ciascun bordo corto'],
 ['Dawn of War','M0 0H72V12H0Z','12″ da ciascun bordo lungo'],
 ['Flanking Strike','M0 0H72V24Z','Dal vertice alla metà del bordo corto opposto'],
 ['Determined Push','M12 0H60V15H12Z','Profondità 15″ · margini laterali 12″'],
 ['Tip of the Spear','M0 0H12L27 24L12 48H0Z','Base 12″ · punte distanti 18″']
];
const objectives160=['Valori dei quattro segnalini · 2 / 2 / 1 / 1','Quattro casse da 2 PV. Verifica la dispersione di 3″.','Quattro casse. Tieni separato il valore scoperto da ciascun giocatore.',
 ...Array(3).fill('Distruggi unità nemiche. Dividi il costo per 100 e arrotonda al più vicino, minimo 1 PV. Verifica le eccezioni della scheda.'),
 'Settori esterni da 3 PV · centro da 5 PV','Quattro settori da 4 PV · 5 con instabilità','Fasce da 10″ / 10″ / 8″ / 10″ / 10″ · PV 3 / 4 / 6 / 4 / 3'];
const secondary160=[[3,3,3,3],[2,4,2,4],[3,2,3,4],[3,4,2,3],[5,3,2,3],[2,2,4,4],[3,3,3,3],[3,2,3,4],[3,3,4,2]];
function plan160(index,points=1000){
 return {index,points,mission:BRIEFINGS[index]?.[0]||'',deployment:BRIEFINGS[index]?.[3]||(index===12?'':'Da missione'),variant:index<3||(index>=6&&index<9)?'Escalation':'',instructions:''}
}
function valid160(p){return /^[1-9][0-9]{0,5}$/.test(p.points)&&!!String(p.mission).trim()&&String(p.mission).trim().toLowerCase()!=='altra'}
function Brief160({plan:p,set,locked=false}){
 const i=+p.index, zm=i>=9&&i<12, other=i===12, spec=BRIEFINGS[i],map=maps160.find(m=>m[0]===p.deployment);
 const change=(k,v)=>set({...p,[k]:v});
 const link=zm?'https://assets.warhammer-community.com/eng_06-11_additionalrules_thehorusheresy_zone-mortalis-05ydhlu5wp-vllnduuxzc.pdf':'https://assets.warhammer-community.com/eng_11-11_thh_core_mission_pack_imperium_at_war-dfw9x8jvtg-no8wbubufo.pdf';
 return <fieldset disabled={locked} className="grid gap-4 md:grid-cols-2 min-w-0">
 <div className="space-y-2 min-w-0">
 <label className="block">Missione<select aria-label="Missione" className={field160} value={i} onChange={e=>set({...plan160(+e.target.value,p.points),instructions:p.instructions||''})}>
 {BRIEFINGS.map(([t],j)=><option value={j} key={t}>{j>=9?'ZM · ':''}{t}</option>)}<option value="12">Altra</option></select></label>
 {other&&<label className="block">Specifica missione e fonte<input className={field160} placeholder="Titolo · Journal · pagina" maxLength={220} value={p.mission} onChange={e=>change('mission',e.target.value)}/></label>}
 <label className="block">{p.team?'Punti dello schieramento A':'Punti per parte'}<input className={field160} inputMode="numeric" maxLength={6} value={p.points} onChange={e=>change('points',e.target.value.replace(/\D/g,''))}/></label>
 {!locked&&<div className="flex flex-wrap gap-1">{[1000,1500,2000,2500,3000].map(v=><button type="button" className={+p.points===v?gold160:btn160} key={v} onClick={()=>change('points',v)}>{v}</button>)}</div>}
 <p className="text-xs text-[#b8c5d2]">Crescita libera. Concordate la forza prima di ogni partita.{!other&&+p.points!==(zm?1500:3000)?' Formato di campagna. Concordate anche tavolo, distanze e liste.':''}</p>
 {!zm&&<label className="block">Schieramento{other?<input className={field160} value={p.deployment} onChange={e=>change('deployment',e.target.value)}/>:<select aria-label="Schieramento" className={field160} value={p.deployment} onChange={e=>change('deployment',e.target.value)}>{maps160.map(([t])=><option key={t}>{t}</option>)}</select>}</label>}
 {!!p.variant&&<label className="block">Punteggio<select className={field160} value={p.variant} onChange={e=>change('variant',e.target.value)}><option>Escalation</option><option>Hammerblow</option></select></label>}
 <label className="block">Obiettivi, tavolo e accordi<textarea className={field160} maxLength={1500} rows={3} value={p.instructions||''} onChange={e=>change('instructions',e.target.value)}/></label>
 </div>
 <div className="space-y-2 bg-[#0c1118] rounded p-3 min-w-0">
 <div className="font-mono-imp text-xs text-[#8ed3c6]">{other?'JOURNAL / SCENARIO LIBERO':zm?'ZONE MORTALIS':'IMPERIUM AT WAR'} · {p.team?p.team.aPoints+' / '+p.team.bPoints:p.points} pt</div>
 <h4 className={heading160}>{p.mission||'Altra missione'}</h4>
 {other?<p className="whitespace-pre-wrap">{p.instructions||'Annota le condizioni di vittoria e le regole del supplemento.'}</p>:<>
 <p>{spec?.[2]} {objectives160[i]}</p>
 {p.variant&&<p>{p.variant==='Escalation'?'Dal secondo turno, nella propria sottofase di vittoria.':'Conteggio a fine battaglia, previo accordo.'}</p>}
 <p className="text-xs text-[#e2c382]">{zm?'Slay the Warlord 2 · First Strike 2 · Last Man Standing 1':secondary160[i]?.map((v,j)=>['Slay the Warlord','Giant Killer','Breakthrough','First Strike'][j]+' '+v).join(' · ')}</p>
 {map&&!zm&&<figure className="max-w-sm mx-auto"><svg role="img" aria-label={map[0]} viewBox="0 0 72 48" className="w-full border border-slate-500 bg-[#101824]">
 <path d={map[1]} fill="#286561"/><path d={map[1]} transform="rotate(180 36 24)" fill="#874034"/>
 {map===maps160[0]&&<circle cx="36" cy="24" r="9" fill="#101824" stroke="#dac38c" strokeWidth=".2"/>}
 {Array.from({length:5},(_,k)=><path key={k} d={'M'+12*(k+1)+' 0v48 M0 '+12*(k+1)+'h72'} stroke="#ffffff" opacity=".32" strokeWidth=".17" strokeDasharray=".6 .6"/>)}
 <g fill="#fff" fontSize="4" textAnchor="middle">{[[map===maps160[3]?55:map===maps160[4]?36:10,7],[map===maps160[3]?17:map===maps160[4]?36:62,43]].map(([x,y],j)=><text key={j} x={x} y={y}>{j?'B':'A'}</text>)}</g></svg>
 <figcaption className="text-xs mt-1">{map[2]} · griglia 12″ · lati indicativi</figcaption></figure>}
 <p className="text-xs">Standard · {zm?'1.500 pt · 48″ × 48″ · 5 turni':'3.000 pt · 72″ × 48″ · 5 turni, sesto con 4+'}</p>
 <a className="block underline text-[#8ed3c6]" target="_blank" rel="noreferrer" href={link+'#page='+spec?.[1]}>{zm?'Apri mappa e obiettivi':'Apri missione e obiettivi'} · p. {spec?.[1]} ↗</a>
 </>}
 </div></fieldset>
}
function verdict160(s){
 if(!s.every(x=>/^\d{1,5}$/.test(x)))return null;
 const a=+s[0]+ +s[1],b=+s[2]+ +s[3],side=a>b?'a':'b',close=Math.abs(a-b)<=5;
 return {code:a===b?'draw':(close?'marginal_':'decisive_')+side,text:'A '+a+' · B '+b+' — '+(a===b?'Pareggio':'Vittoria '+(close?'marginale':'decisiva')+' '+side.toUpperCase())};
}
function Score160({s,set}){
 return <div><div className="grid gap-2 grid-cols-2 sm:grid-cols-4">{['A · Primari','A · Secondari','B · Primari','B · Secondari'].map((l,i)=><label key={l}>{l}<input className={field160} inputMode="numeric" maxLength={5} value={s[i]} placeholder="PV" onChange={e=>set(s.map((x,j)=>j===i?e.target.value.replace(/\D/g,''):x))}/></label>)}</div>
 <p className="text-[#efd49a]" role="status">{verdict160(s)?.text||'Inserisci anche gli zeri. Scarto 1–5 marginale, da 6 decisiva.'}</p></div>
}
const types160={interception:'A · Intercettazione',invasion:'B · Invasione',boarding:'C · Abbordaggio'};
function Contact170({pair,gm,mine,...props}){
 const [first,select]=useState(mine===pair.b&&!gm?pair.b:pair.a),[switched,flip]=useState(false);
 const c=first===pair.a?pair:{...pair,a:pair.b,b:pair.a,fa:pair.fb,fb:pair.fa};
 return <Encounter160 key={c.a} {...props} c={c} switched={switched} direction={gm&&<label className="block">Attaccante A<select className={field160} value={first} onChange={ev=>{flip(true);select(ev.target.value)}}>
 {[pair.a,pair.b].map(id=><option key={id} value={id}>{props.name(id)}</option>)}</select></label>}/>
}
function Manual170({data,positions,send,name}){
 const [site,locate]=useState(data.nodes[0]?.id),[a,setA]=useState(data.dynasties[0]?.id),[b,setB]=useState(data.dynasties[1]?.id);
 const field=(title,value,set,list)=><label>{title}<select className={field160} value={value} onChange={ev=>set(ev.target.value)}>{list.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>;
 if(!a||!b||!site)return null;
 const there=id=>positions.some(f=>f.house===id&&f.location===site);
 return <details className={card160}><summary className="cursor-pointer">GM · Battaglia concordata</summary>
 <p>Consente uno scontro anche senza contatto. Per conquistare un settore resta necessaria la flotta attaccante sul nodo.</p>
 <div className="grid gap-2 sm:grid-cols-3">{field('Nodo',site,locate,data.nodes)}{field('Comandante A',a,setA,data.dynasties)}{field('Comandante B',b,setB,data.dynasties)}</div>
 {a===b?<p>Seleziona due dinastie diverse.</p>:<Encounter160 key={JSON.stringify([a,b,site])} c={{site,a,b,manual:true,fa:there(a),fb:there(b)}} node={data.nodes.find(n=>n.id===site)} send={send} name={name}/>}</details>
}
function House171({data,id}){
 const d=data.dynasties.find(x=>x.id===id);
 return <span className="flex items-center gap-2 min-w-0 py-1">
 {d?.bannerUrl?<img alt="" className="w-9 h-10 object-contain shrink-0" src={d.bannerUrl}/>:<HeraldryEmblemSVG emblemId={d?.emblemId} color={d?.color} className="w-8 h-8 shrink-0"/>}
 <strong className="break-words min-w-0">{d?.name||id}</strong></span>
}
function Sides171({data,a,b,code,plan,award}){
 return <div className="grid sm:grid-cols-2 gap-3">{[a,b].map((ids,i)=>{
 const side=i?'B':'A',won=code?.endsWith('_'+side.toLowerCase());
 return <section key={side} className={'min-w-0 rounded border p-3 '+(i?'bg-[#24191e] border-[#9b5356]':'bg-[#102127] border-[#397d85]')}>
 <h4 className={i?'text-rose-200':'text-cyan-200'}>{side} · {i?'Difesa':'Attacco'} {code&&<b className={won?'text-emerald-300':'text-gray-300'}> · {code==='draw'?'Pareggio':won?'Vittoria':'Sconfitta'}</b>}</h4>
 {ids.map(id=>{
 const m=plan?.team?.roster?.find(x=>x.house===id);
 return <div key={id} className="border-t border-white/10 mt-2 text-sm"><House171 data={data} id={id}/>
 {(m?.pts||(!plan?.team&&plan?.points))&&<span>{m?.pts||plan.points} pt</span>}
 {m?.goal&&<p>{m.goal}</p>}{id===award&&<strong className="block text-[#efd49a]">◆ Beneficiario del settore</strong>}</div>
 })}</section>})}</div>
}
function Archive171({battle,data,admin}){
 const [check,set]=useState(null),[why,write]=useState(''),[busy,wait]=useState(false);
 const r=battle.resolution, house=id=>data.dynasties.find(d=>d.id===id)?.name||id,node=id=>data.nodes.find(n=>n.id===id);
 const verdict=Array.isArray(r?.scores)&&r.scores.length===4?verdict160(r.scores):null;
 async function run(op){
  if(op==='apply'&&!window.confirm('Annullare «'+battle.title+'» e applicare i ripristini elencati?'))return;
  wait(true);
  try{
   const {data:v,error}=await supabase.rpc('rw_void171',{op,bid:battle.id,reason:why,guard:check?.guard||''});
   if(error)throw error;
   if(op==='apply'&&v.ok){window.location.reload();return}
   set(v);
  }catch(err){set({message:err.message||'Verifica non disponibile'})}finally{wait(false)}
 }
 return <div className="space-y-3 my-4 text-sm">
 {verdict&&<h4 className={heading160}>{verdict.text}</h4>}
 {Array.isArray(r?.sideA)&&Array.isArray(r?.sideB)&&<Sides171 data={data} a={r.sideA} b={r.sideB} code={r.outcomeKey} plan={r.plan} award={r.outcomeKey?.endsWith('_a')?r.beneficiary:null}/>}
 {Object.entries(r?.retreats||{}).map(([id,to])=><p key={id}>Ritirata · {house(id)} → {node(to)?.name||to}</p>)}
 {admin&&battle.id.startsWith('eng-')&&<details className="border border-red-300/30 p-3 rounded">
 <summary className="cursor-pointer text-rose-200">Annullamento amministrativo</summary>
 <fieldset disabled={busy} className="space-y-2 mt-3 min-w-0">
 <button className={btn160} onClick={()=>run('preview')}>Verifica conseguenze</button>
 {check?.message&&<p role="alert">{check.message}</p>}
 {check?.ok&&<>
 <p>La cronaca uscirà dall’archivio pubblico e l’ingaggio sarà annullato. Il GM conserverà una copia dell’intera campagna e la motivazione nel registro.</p>
 {check.fleets.map(f=><p key={f.house}>{house(f.house)} → {node(f.location)?.name||f.location}{f.pending?' · ripristino richiesta Warp verso '+(node(f.pending)?.name||f.pending):''}</p>)}
 {Object.entries(check.nodes).flatMap(([site,units])=>units.filter(u=>node(site)?.subUnits?.find(x=>x.id===u.id)?.controllerId!==u.controllerId).map(u=><p key={site+u.id}>{node(site)?.name} · {u.name} → {u.npc||['neutral-garrison','cordon-gholem'].includes(u.controllerId)?'NPC':house(u.controllerId)||'Neutrale'}</p>))}
 <input value={why} onChange={ev=>write(ev.target.value)} className={field160} placeholder="Motivazione obbligatoria" maxLength={1000}/>
 <button className={btn160} disabled={!why.trim()} onClick={()=>run('apply')}>Annulla battaglia convalidata</button></>}
 </fieldset></details>}
 </div>
}
function conflict171(text,a,b){
 const aliases=names=>names.map(n=>String(n||"").toLowerCase().split(/\s+/).pop()).filter(n=>n.length>=4);
 const left=aliases(a),right=aliases(b);
 return text.toLowerCase().split(/[.\n!?]/).some(line=>/coordinat|alleat|insieme|congiunt|coalizione|al fianco/.test(line)&&left.some(x=>line.includes(x))&&right.some(x=>line.includes(x)));
}

function Team170({e,data,send,positions,name,gm,mine,dirty}){
 const team=e.plan.team,ref={id:e.id,version:e.version};
 const [rows,set]=useState(team?.roster||[e.a,e.b].map((house,i)=>({house,side:i?'B':'A',pts:e.plan.points,goal:''})));
 const [beneficiary,award]=useState(team?.beneficiary||e.a),[date,schedule]=useState(team?.date||''),[objective,write]=useState(team?.objective||''),[approve,allow]=useState(false),[reason,explain]=useState('');
 const free=data.dynasties.filter(d=>!rows.some(r=>r.house===d.id));
 const total=side=>rows.filter(r=>r.side===side).reduce((a,r)=>a+Number(r.pts),0);
 const unequal=total('A')!==total('B');
 const change=(house,patch)=>set(rows.map(m=>m.house===house?{...m,...patch}:m));
 const member=team?.roster.find(r=>r.house===mine);
 const editable=e.phase==='open'&&(!e.report||e.report.reopened);
 const ready=team?.roster.every(r=>r.state==='accepted');
 return <>
 {team&&<div className="space-y-2 bg-[#0c1118] p-3 rounded">
 <h4 className={heading160}>{team.roster.length>2?'Megabattle':'Scontro concordato'} · {ready?'Pronto':'Inviti da risolvere'}</h4>
 {team.date&&<p>Data proposta · {team.date.split('-').reverse().join('/')}</p>}
 {team.objective&&<p>{team.objective}</p>}
 <div className="grid sm:grid-cols-2 gap-3">{['A','B'].map(side=><div key={side} className={"min-w-0 p-3 rounded border "+(side==="A"?"bg-[#102127] border-[#397d85]":"bg-[#24191e] border-[#9b5356]")}>
 <strong className="text-[#efd49a]">{side} · {side==='A'?team.aPoints:team.bPoints} pt</strong>
 {team.roster.filter(m=>m.side===side).map(m=><div key={m.house} className="border-t border-gray-700 py-2">
 <House171 data={data} id={m.house}/><p>{m.pts} pt {e.sector&&team.beneficiary===m.house&&<b className="text-[#efd49a]"> · ◆ Beneficiario designato</b>}</p>
 <p className={m.state==='accepted'?'text-teal-200 text-xs':'text-amber-300 text-xs'}>{[e.a,e.b].includes(m.house)?'Comandante':({pending:'Invito inviato',accepted:'Confermato',declined:'Rinuncia'})[m.state]}{m.reason?' · '+m.reason:''}</p>
 {m.goal&&<p className="text-xs">{m.goal}</p>}</div>)}</div>)}</div>
 {e.sector&&<p>In caso di vittoria di A il settore spetta a {name(team.beneficiary)}.</p>}
 {editable&&member&&![e.a,e.b].includes(mine)&&<div className="flex flex-wrap gap-2">
 <button className={gold160} disabled={member.state==='accepted'} onClick={()=>send('respond',{...ref,answer:'accepted'})}>Accetta invito</button>
 <input className={field160} placeholder="Motivo della rinuncia" value={reason} onChange={ev=>explain(ev.target.value)} maxLength={400}/>
 <button className={btn160} disabled={!reason.trim()} onClick={()=>send('respond',{...ref,answer:'declined',reason})}>Rinuncia</button></div>}
 </div>}
 {gm&&editable&&<details className="space-y-3 rounded border border-[#c5a059]/40 p-3">
 <summary className="text-[#efd49a] cursor-pointer">Organizza Megabattle · data, alleati e punti</summary>
 <p className="text-xs">Salva prima la missione. La composizione blocca il piano tattico. Dopo l’invio del rapporto usa Riapri coalizioni in Gestione GM. Ogni modifica richiede nuove accettazioni degli alleati con giocatore. Il GM rappresenta le casate libere.</p>
 <label className="block">Data proposta<input type="date" className={field160} value={date} onChange={ev=>schedule(ev.target.value)}/></label>
 <input className={field160} value={objective} placeholder="Obiettivo comune e accordi" maxLength={550} onChange={ev=>write(ev.target.value)}/>
 <div className="grid md:grid-cols-2 gap-3">{['A','B'].map(side=><div className={"min-w-0 space-y-2 rounded p-2 border "+(side==="A"?"bg-[#102127] border-[#397d85]":"bg-[#24191e] border-[#9b5356]")} key={side}>
 <h4 className={heading160}>{side} · {total(side)} pt</h4>
 {rows.filter(r=>r.side===side).map(m=><div key={m.house} className="bg-[#0d1219] rounded p-2">
 <House171 data={data} id={m.house}/><p>{positions.find(f=>f.house===m.house)?.location===e.site?'Flotta presente':'Senza flotta sul nodo'}</p>
 <label>Punti<input className={field160} inputMode="numeric" maxLength={6} value={m.pts} onChange={ev=>change(m.house,{pts:ev.target.value.replace(/\D/g,'')})}/></label>
 <input className={field160} value={m.goal} placeholder="Obiettivo individuale" maxLength={350} onChange={ev=>change(m.house,{goal:ev.target.value})}/>
 {![e.a,e.b].includes(m.house)&&<button className={btn160} onClick={()=>{set(rows.filter(x=>x.house!==m.house));if(beneficiary===m.house)award(e.a)}}>Rimuovi alleato</button>}
 </div>)}
 <select className={field160} aria-label={'Invita alleato '+side} value="" disabled={!free.length} onChange={ev=>set([...rows,{side,house:ev.target.value,pts:1000,goal:''}])}><option value="">{free.length?'Invita alleato '+side:'Nessuna altra dinastia'}</option>{free.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select>
 </div>)}</div>
 {e.sector&&<label className="block">Beneficiario della conquista<select className={field160} value={beneficiary} onChange={ev=>award(ev.target.value)}>{rows.filter(m=>m.side==='A').map(m=><option key={m.house} value={m.house}>{name(m.house)}</option>)}</select></label>}
 {unequal&&<label className="block text-amber-200"><input type="checkbox" checked={approve} onChange={ev=>allow(ev.target.checked)}/> Autorizzo la disparità di punti</label>}
 {dirty&&<p className="text-amber-200">Prima salva il piano condiviso nella sezione della missione.</p>}
 <button className={gold160} disabled={dirty||rows.some(m=>!/^\d+$/.test(m.pts)||+m.pts<1)||unequal&&!approve} onClick={()=>send('organize',{...ref,roster:rows,date,objective,beneficiary,asymmetric:approve})}>Salva schieramenti e inviti</button>
 </details>}
 </>
}
function Decision170({sideA,sideB,e,node,data,name,positions,losers,result,target,send}){
 const [routes,set]=useState({}),[waiver,explain]=useState('');
 const present=positions.filter(f=>f.location===e.site&&losers.includes(f.house));
 const adjacent=data.nodes.filter(n=>n.id!==e.site&&(n.connections?.includes(e.site)||node?.connections?.includes(n.id)));
 const required=result?.code.startsWith('decisive')&&present.some(f=>!routes[f.house]);
 const beneficiary=e.plan.team?.beneficiary||e.a;
 const gains=target&&result?.code.endsWith('_a');
 const lines=present.map(f=>{
  const dest=adjacent.find(x=>x.id===routes[f.house]);
  const npc=dest?.subUnits?.filter(u=>['neutral-garrison','cordon-gholem'].includes(u.controllerId)||(u.controllerId==='neutral'&&u.npc))||[];
  return name(f.house)+' · '+node?.name+(dest?' → '+dest.name+(f.pending?' · ordine Warp annullato':'')+(npc.length?' · presidi NPC sulla rotta di arrivo · '+npc.map(u=>u.name).join(', '):''):' · resta sul nodo');
 });
 const summary=[result?.text,'A · '+sideA.map(name).join(' + '),'B · '+sideB.map(name).join(' + '),gains?target+' → '+name(beneficiary):'Controllo invariato',...lines,required?'Deroga · '+waiver:''].join('\n');
 return <div className="space-y-2">
 <h4 className={heading160}>Esito e conseguenze · {result?.text}</h4>
 <Sides171 a={sideA} b={sideB} plan={e.plan} data={data} code={result?.code} award={gains?beneficiary:null}/>
 <p>{target&&result?.code.endsWith('_a')?'Trasferimento a '+name(beneficiary)+' · '+target:'Controllo del settore invariato'}</p>
 {present.length>0&&<p className="text-xs">Ritirata obbligatoria dopo una sconfitta decisiva, facoltativa dopo una marginale. La ritirata annulla eventuali richieste Warp e conquista gli NPC all’arrivo.</p>}
 {present.map(f=><label key={f.house} className="block">{name(f.house)}{f.pending?' · Salto pendente':''}
 <select className={field160} value={routes[f.house]||''} onChange={ev=>set({...routes,[f.house]:ev.target.value})}><option value="">Rimane sul nodo</option>{adjacent.map(n=><option key={n.id} value={n.id}>Ripiega su {n.name}</option>)}</select></label>)}
 {required&&<label className="block">Deroga GM per le flotte che restano<input className={field160} placeholder="Motivazione obbligatoria" maxLength={400} value={waiver} onChange={ev=>explain(ev.target.value)}/></label>}
 {lines.map((l,i)=><p key={i} className="p-2 text-xs bg-black/30 text-[#efd49a]">{l}</p>)}
 <button className={gold160} disabled={required&&!waiver.trim()} onClick={()=>{if(window.confirm(summary+'\n\nConvalidare e pubblicare?'))send('confirm',{id:e.id,version:e.version,retreats:routes,waiver:required?waiver:'',tokens:Object.fromEntries(present.map(f=>[f.house,f.token]))})}}>Convalida e pubblica</button>
 </div>
}

function Encounter160({c,node,send,name,direction,switched}){
 const targets=c.fa?(node?.subUnits||[]).filter(s=>s.controllerId===c.b):[];
 const [kind,pick]=useState('interception'),[sector,choose]=useState('');
 const recommend=(k,s)=>suggestBrief(node,targets.find(t=>t.id===s),k==='boarding'?'boarding':'auto');
 const [plan,set]=useState(()=>plan160(recommend(kind,sector)));
 function change(k,s){pick(k);choose(s);set({...plan160(recommend(k,s),plan.points),instructions:plan.instructions})}
 return <details open={!!c.manual||!!switched} className={card160}>
 <summary className="cursor-pointer text-[#efd49a]">{node?.name} · {c.manual?'Battaglia concordata':c.fa&&c.fb?'Flotte in contatto':'Flotta e presidio'} · A {name(c.a)} → B {name(c.b)}</summary>
 <div className="grid gap-3 md:grid-cols-2">{direction}<label>Operazione<select className={field160} value={kind} onChange={e=>change(e.target.value,e.target.value==='invasion'?targets[0]?.id:'')}>{Object.entries(types160).map(([v,t])=><option key={v} disabled={v==='invasion'&&!targets.length} value={v}>{t}</option>)}</select></label>
 {kind!=='interception'&&<label>Settore in palio<select className={field160} value={sector} onChange={e=>change(kind,e.target.value)}>{kind==='boarding'&&<option value="">Nessuno</option>}{targets.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}</div>
 <p>{sector?'Solo la vittoria di A convalidata dal GM trasferisce il settore.':'Nessun trasferimento territoriale.'} Missione consigliata · {BRIEFINGS[recommend(kind,sector)][0]}</p>
 <Brief160 plan={plan} set={set}/>
 <button className={gold160} disabled={!valid160(plan)||(!sector&&kind==='invasion')} onClick={()=>send('open',{manual:!!c.manual,a:c.a,b:c.b,site:c.site,kind,sector,plan})}>Apri ingaggio</button></details>
}
function draftKey161(user,e){return 'rw.report.161.'+user+'.'+e.id}
function rosterText(value){
 return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
}
function ParticipantPicker({data,sideA,sideB,selected,onChange,review=false}){
 const [query,search]=useState(''),[side,chooseSide]=useState('all'),[kind,chooseKind]=useState('all'),[only,showSelected]=useState(false);
 const chosen=new Set(selected);
 const terms=rosterText(query).trim().split(/\s+/).filter(Boolean);
 const rows=data.characters.flatMap(c=>{
   const team=sideA.includes(c.dynastyId)?'A':sideB.includes(c.dynastyId)?'B':null;
   if(review?!chosen.has(c.id):(!team||c.status!=='Attivo'))return [];
   const house=data.dynasties.find(d=>d.id===c.dynastyId);
   const formation=house?.subfactions?.find(f=>f.id===c.subfactionId)?.name;
   return [{c,team,house:house?.name,formation}];
 }).sort((a,b)=>String(a.team).localeCompare(String(b.team))||a.c.name.localeCompare(b.c.name,'it'));
 const visible=rows.filter(({c,team,house,formation})=>{
   if(side!=='all'&&team!==side||kind!=='all'&&(c.kind||'character')!==kind||only&&!chosen.has(c.id))return false;
   const text=rosterText([c.name,c.role,c.bio,house,formation].join(' '));
   return terms.every(t=>text.includes(t));
 });
 const count=t=>rows.filter(r=>r.team===t&&chosen.has(r.c.id)).length;
 const active=rows.filter(r=>chosen.has(r.c.id)).map(r=>r.c.id);
 function reset(){search('');chooseSide('all');chooseKind('all');showSelected(false)}
 return <details className="min-w-0 rounded border border-[#c5a059]/30 p-3 bg-[#101318] text-sm">
  <summary className="cursor-pointer text-[#efd49a]">Personaggi e unità presenti ({active.length}) · A {count('A')} / B {count('B')}</summary>
  <div className="mt-3 space-y-2">
   <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
    <input className={field160+' lg:col-span-2 sm:col-span-2'} type="search" aria-label="Cerca partecipanti" placeholder="Cerca nome, ruolo, biografia, dinastia o sottofazione…" value={query} onChange={ev=>search(ev.target.value)} onKeyDown={ev=>{if(ev.key==='Enter')ev.preventDefault()}}/>
    <select className={field160} aria-label="Schieramento dei partecipanti" value={side} onChange={ev=>chooseSide(ev.target.value)}>
     <option value="all">Entrambi i lati</option><option value="A">Schieramento A</option><option value="B">Schieramento B</option>
    </select>
    <select className={field160} aria-label="Tipo di partecipante" value={kind} onChange={ev=>chooseKind(ev.target.value)}>
     <option value="all">Tutti</option><option value="character">Personaggi</option><option value="unit">Unità</option>
    </select>
   </div>
   <div className="flex items-center flex-wrap gap-3 text-xs">
    <span aria-live="polite">{visible.length} di {rows.length} {review?'nel rapporto':'attivi'}</span>
    {!review&&<label className="cursor-pointer"><input type="checkbox" checked={only} onChange={ev=>showSelected(ev.target.checked)}/> Solo selezionati</label>}
    <button className="underline text-[#efd49a]" type="button" onClick={reset}>Azzera filtri</button>
   </div>
   <div className="max-h-64 overflow-auto grid sm:grid-cols-2 gap-1" key={JSON.stringify([query,side,kind,only])}>
    {visible.map(({c,team,house,formation})=><label key={c.id} className={'flex min-w-0 gap-2 p-2 rounded border '+(chosen.has(c.id)?'bg-[#29261f] border-[#c5a059]/70':'border-[#353b44] cursor-pointer')}>
     {!review&&<input type="checkbox" className="accent-[#c5a059]" checked={chosen.has(c.id)} onChange={ev=>onChange(ev.target.checked?[...active,c.id]:active.filter(id=>id!==c.id))}/>}
     <span className="min-w-0 break-words"><span className="block text-[#efd49a]">{team} · {c.name}</span>
     <span className="block text-xs text-[#c2c9d4]">{[c.kind==='unit'?'Unità':'Personaggio',c.role,formation].filter(Boolean).join(' · ')}</span>
     <span className="block text-xs text-[#9faab8]">{house}{review&&c.status!=='Attivo'?' · Oggi in stato «'+c.status+'»':''}</span></span>
    </label>)}
   </div>
   {!visible.length&&<p className="text-xs">{rows.length?'Nessuna corrispondenza. Prova ad azzerare i filtri.':review?'Nessun partecipante indicato.':'Nessun effettivo attivo per questi schieramenti.'}</p>}
  </div>
 </details>
}

function Case160({e,data,node,gm,name,send,user,positions,mine}){
 const team=e.plan.team, commander=gm||[e.a,e.b].includes(mine);
 const ready=!team||team.roster.every(m=>m.state==='accepted');
 const members=side=>team?team.roster.filter(m=>m.side===side&&m.state==='accepted').map(m=>m.house):[side==='A'?e.a:e.b];
 const sideA=members('A'),sideB=members('B');
 const locked=e.phase==='review', key=draftKey161(user,e);
 const [storageError,warnStorage]=useState(false);
 const [saved]=useState(()=>{
  if(locked||!user)return null;
  try{
   const d=JSON.parse(sessionStorage.getItem(key));
   if(d?.version===e.version&&Array.isArray(d.scores)&&d.scores.length===4&&
      Array.isArray(d.characters)&&['title','date','story','notes'].every(k=>typeof d[k]==='string'))return d;
  }catch{}
  return null;
 });
 const old=saved||e.report||{};
 const [plan,set]=useState(e.plan),[s,score]=useState(old.scores||['','','','']);
 const [notes,write]=useState(old.notes||''),[story,edit]=useState(old.story||''),[title,titleSet]=useState(old.title||''),[date,dateSet]=useState(old.date||'014.M31');
 const allowedIds=new Set(data.characters.filter(c=>c.status==='Attivo'&&[...sideA,...sideB].includes(c.dynastyId)).map(c=>c.id));
 const [reason,why]=useState(''),[roster,mark]=useState(old.characters||[]);
 const characters=useMemo(()=>locked?roster:roster.filter(id=>allowedIds.has(id)),[locked,roster,data.characters,e.a,e.b,team]);
 const omitted=locked?0:roster.length-characters.length;
 const [thinking,think]=useState(false),[error,tell]=useState('');
 useEffect(()=>set(e.plan),[e.version]);
 useEffect(()=>{
  if(!user||!commander)return;
  try{
   if(locked)sessionStorage.removeItem(key);
   else sessionStorage.setItem(key,JSON.stringify({version:e.version,scores:s,notes,story,title,date,characters}));
   warnStorage(false);
  }catch{warnStorage(true)}
 },[locked,key,e.version,user,s,notes,story,title,date,characters]);
 const dirty=JSON.stringify(e.plan)!==JSON.stringify(plan), ref={id:e.id,version:e.version};
 const target=node?.subUnits?.find(x=>x.id===e.sector)?.name||e.sector;
 const result=verdict160(s);
 const conflict=conflict171(notes+'\n'+story,sideA.map(name),sideB.map(name));
 async function narrate(){
  if(conflict&&!window.confirm('Gli appunti potrebbero indicare come alleate due dinastie avversarie. Hai verificato gli schieramenti?'))return;
  if(story&& !window.confirm('Sostituire la bozza della cronaca?'))return;
  think(true);tell('');
  const r=await callArchivistAI('battle_chronicle','Scrivi una cronaca militare di massimo 450 parole in italiano per gli archivi di Rogue Wars. Trasforma gli appunti in prosa. A e B sono nemici. Usa gli schieramenti registrati per attribuire le azioni. Ometti le attribuzioni contraddittorie. Rispetta esito e nomi, senza inventare perdite o conquiste.',{title,date,nodo:node?.name,settore:target,A:sideA.map(name).join(' + '),B:sideB.map(name).join(' + '),esito:result?.text,esitoCodificato:result?.code,missione:plan.mission,presenti:data.characters.filter(c=>characters.includes(c.id)).map(c=>c.name+' · '+(sideA.includes(c.dynastyId)?'A':'B')+' · '+name(c.dynastyId)).join(', ').slice(0,2400),appunti:notes});
  if(r.isLiveAI){edit(r.text);if(conflict171(r.text,sideA.map(name),sideB.map(name)))tell('Verifica le alleanze nella bozza prima dell’invio.')}else tell(r.error+' Gli appunti e la cronaca precedente restano disponibili.');
  think(false);
 }
 return <article className={card160}>
 <div className="text-xs text-[#8ed3c6] font-mono-imp">{locked?'IN ATTESA DEL GM':'DA GIOCARE / INSERIRE RISULTATO'} · {types160[e.kind]}</div>
 <h3 className={heading160}>{node?.name||e.site} · {target||'Nessun settore in palio'}</h3>
 {!team&&!locked&&<Sides171 data={data} a={sideA} b={sideB} plan={plan}/>}
 <Team170 key={e.version} {...{e,data,send,positions,name,gm,mine,dirty}}/>
 {e.reason&&<p className="text-amber-200">Rettifica richiesta dal GM · {e.reason}</p>}
 <details open={!locked&&!team} className="space-y-3"><summary className="cursor-pointer text-[#efd49a]">{plan.mission} · {team?team.aPoints+' / '+team.bPoints:plan.points} pt · Piano di battaglia</summary>
 <Brief160 plan={plan} set={set} locked={locked||!!team||!commander}/>
 {dirty&&<div className="flex flex-wrap gap-2"><button className={btn160} disabled={!valid160(plan)} onClick={()=>send('plan',{...ref,plan})}>Salva piano condiviso</button><button className={btn160} onClick={()=>set(e.plan)}>Ripristina piano</button></div>}</details>
 {commander&&ready&&<>
 <fieldset disabled={locked||thinking} className="space-y-3 min-w-0">
 <Score160 s={s} set={score}/>
 <div className="grid sm:grid-cols-2 gap-2"><label>Titolo facoltativo<input className={field160} maxLength={200} value={title} onChange={ev=>titleSet(ev.target.value)}/></label>
 <label>Data imperiale<input className={field160} maxLength={60} value={date} onChange={ev=>dateSet(ev.target.value)}/></label></div>
 </fieldset>
 {omitted>0&&<p className="text-amber-200">Partecipanti non disponibili rimossi dalla bozza · {omitted}. Verifica la cronaca prima di inviare.</p>}
 <fieldset className="min-w-0" disabled={thinking}>
 <ParticipantPicker data={data} sideA={sideA} sideB={sideB} selected={characters} onChange={mark} review={locked}/>
 </fieldset>
 <fieldset disabled={locked||thinking} className="space-y-3 min-w-0">
 <label className="block">Appunti · testo o punti elenco<textarea rows={4} maxLength={6500} className={field160} value={notes} onChange={ev=>write(ev.target.value)}/></label>
 {conflict&&<p role="alert" className="text-amber-200">Possibile incongruenza tra alleati e avversari. Verifica appunti e cronaca rispetto ai lati A e B.</p>}
 {!locked&&<button className={btn160} disabled={!notes.trim()||!result} onClick={narrate}>{thinking?<Progress163/>:'Genera cronaca con IA'}</button>}
 {error&&<p role="alert">{error}</p>}
 <label className="block">Cronaca dello scontro<textarea rows={5} className={field160} maxLength={14000} value={story} onChange={ev=>edit(ev.target.value)}/></label>
 {!locked&&<><p className="text-xs">Se la cronaca è vuota saranno pubblicati gli appunti. Salva il piano prima di inviare. {storageError?'Salvataggio locale non disponibile. Copia gli appunti prima di ricaricare.':'Bozza salvata in questa scheda fino all’invio o alla chiusura.'}</p>
 <button className={gold160} disabled={dirty||!result} onClick={()=>send('submit',{...ref,scores:s,notes,story,title,date,characters})}>Invia al GM</button></>}
 </fieldset>
 </>}
 {!commander&&locked&&e.report&&<p>{result?.text} · {e.report.story||e.report.notes}</p>}
 {gm&&<div className="space-y-2 border-t border-[#c5a059]/30 pt-3">
 {locked&&<Decision170 key={e.version} {...{sideA,sideB,e,node,data,name,positions,result,target,send}} losers={result?.code.endsWith('_a')?sideB:result?.code.endsWith('_b')?sideA:[]}/>}
 <details><summary className="cursor-pointer">Gestione GM · coalizioni, rettifica o annullamento</summary>
 <input className={field160} placeholder="Motivazione obbligatoria" maxLength={1000} value={reason} onChange={ev=>why(ev.target.value)}/>
 {e.report&&!e.report.reopened&&<button className={btn160} disabled={!reason.trim()} onClick={()=>{if(window.confirm('Riaprire le coalizioni? Gli alleati con giocatore dovranno confermare di nuovo. Punteggi, appunti e cronaca rimangono in bozza.'))send('reopen',{...ref,reason})}}>Riapri coalizioni</button>}
 {locked&&<button disabled={!reason.trim()} className={btn160} onClick={()=>send('return',{...ref,reason})}>Richiedi rettifica</button>}
 <button disabled={!reason.trim()} className={btn160} onClick={()=>{if(window.confirm('Annullare definitivamente questo ingaggio?'))send('cancel',{...ref,reason})}}>Annulla ingaggio</button></details>
 </div>}</article>
}
function Engagements({data,session,done}){
 const [board,show]=useState(null),[busy,wait]=useState(false),[msg,tell]=useState(''),[plan,set]=useState(()=>plan160(0));
 const gm=session.role==='admin', name=id=>data.dynasties.find(d=>d.id===id)?.name||id, node=id=>data.nodes.find(n=>n.id===id);
 const seq=useRef(0);
 async function send(cmd='read',p={}){
  const n=++seq.current;wait(true);tell('');
  try{
   if(!supabase)throw Error('Per gli ingaggi condivisi serve Supabase.');
   const {data:next,error}=await supabase.rpc('rw_engage',{cmd,p,rev:data.revision});
   if(n!==seq.current)return;
   if(error)throw error;
   if(cmd!=='read')window.dispatchEvent(new Event('rw-update'));
   if(['submit','cancel','confirm'].includes(cmd)){
    try{sessionStorage.removeItem(draftKey161(session.userId,p))}catch{}
   }
   if(cmd==='confirm'){done('eng-'+p.id);return}
   show(next);tell(({reopen:'Coalizioni riaperte. Controlla inviti e presenti.',organize:'Schieramenti salvati.',respond:'Risposta registrata.',open:'Ingaggio aperto',submit:'Rapporto inviato al GM',plan:'Piano aggiornato',return:'Rettifica richiesta',cancel:'Ingaggio annullato'})[cmd]||'');
  }catch(err){if(n===seq.current)tell(err.code==='PGRST202'?'Installa la migrazione SQL 1.6.0.':err.message||'Errore di rete')}
  finally{if(n===seq.current)wait(false)}
 }
 useEffect(()=>{send();return ()=>{seq.current++}},[data.revision]);
 const contacts=(board?.contacts||[]).filter(c=>gm||(session.dynastyId===c.a&&c.fa)||(session.dynastyId===c.b&&c.fb)).filter(c=>!board.cases.some(e=>e.site===c.site&&[e.a,e.b].includes(c.a)&&[e.a,e.b].includes(c.b)));
 return <fieldset disabled={busy} className="min-w-0 space-y-4 text-sm">
 <div className="flex flex-wrap items-center justify-between gap-2"><h2 className={heading160}>Ingaggi · Coronid</h2><button className={btn160} onClick={()=>send()}>Aggiorna ingaggi</button></div>
 {(busy||msg)&&<p className="sticky top-1 z-10 p-2 text-[#efd49a] bg-[#191f29]" role="status">{busy?'Sincronizzazione…':msg}</p>}
 {board&&!board.positions&&<p role="alert">Applica la migrazione 1.7.1 prima di gestire gli ingaggi.</p>}
 {board?.positions&&board.cases.map(e=><Case160 positions={board.positions||[]} mine={session.dynastyId} user={session.userId} key={e.id+(e.phase==='review'?e.version:JSON.stringify(e.report))} e={e} data={data} node={node(e.site)} gm={gm} name={name} send={send}/>)}
 {gm&&board?.positions&&<Manual170 data={data} positions={board.positions||[]} send={send} name={name}/>}
 <h3 className={heading160}>Contatti disponibili</h3>
 {!gm&&<p className="text-teal-200">Sono visibili i contatti della tua flotta, gli ingaggi della tua dinastia e gli inviti ricevuti. Gli altri scontri compaiono nelle cronache dopo la pubblicazione.</p>}
 <p>Il contatto è automatico. A prende l’iniziativa. Per invadere occorre una flotta sul nodo e un settore di B come bersaglio. Per una Megabattle apri lo scontro tra i comandanti. Il GM può poi invitare le altre dinastie e convalidare l’esito.</p>
 {board&&!contacts.length&&<p className="text-gray-400">Nessun nuovo contatto. Puoi preparare una partita qui sotto.</p>}
 {board?.positions&&contacts.map(c=><Contact170 key={JSON.stringify([c.site,c.a,c.b,c.fa,c.fb])} pair={c} gm={gm} mine={session.dynastyId} node={node(c.site)} name={name} send={send}/>)}
 <details className={card160}><summary className="cursor-pointer text-[#efd49a]">Tavolo di prova · missioni e schieramenti</summary><p>Simulazione privata, senza salvataggio.</p><Brief160 plan={plan} set={set}/></details>
 </fieldset>
}

function BriefingDesk({data,fleets}){
  const [nodeId,locate]=useState('');
  const [sectorId,aim]=useState('');
  const [goal,plan]=useState('auto');
  const [preview,change]=useState(null);

  const [scores,score]=useState(['','','','']);
  const node=data.nodes.find(n=>n.id===nodeId)||data.nodes.find(n=>n.id===fleets[0]?.location)||data.nodes[0];
  const sector=node?.subUnits?.find(s=>s.id===sectorId);
  const contacts=contactReport(data.nodes,fleets,data.dynasties);
  const name=k=>data.dynasties.find(h=>h.id===k)?.name||k;
  const reset=()=>{change(null);score(['','','',''])};
  const move=id=>{locate(id);aim('');plan('auto');reset()};
  const recommended=suggestBrief(node,sector,goal);
  const sim=preview||plan160(recommended);


  const field='w-full min-w-0 bg-[#0c1119] rounded border border-[#c5a059]/30 p-2 text-[#ede2ca] text-sm';
  
  
  return <details className="rounded-lg border border-[#c5a059]/40 bg-[#151a22] p-4 space-y-3">
    <summary className="cursor-pointer text-[#e6c987] font-imperial text-lg">Contatti e missioni · {contacts.length} {contacts.length===1?'contatto potenziale':'contatti potenziali'}</summary>
    <p className="text-xs text-[#b8c5d2]">Simulazione GM · Posizioni attuali, senza storico dei passaggi. Nessun ordine, risultato o territorio viene modificato.</p>
    {contacts.map(c=><button type="button" className="block text-left underline text-[#98d6cf]" key={JSON.stringify([c.node.id,c.a,c.b])} onClick={()=>move(c.node.id)}>
      {c.meeting?'Flotte nello stesso nodo':'Flotta e presidio'} · {c.node.name} · {name(c.a)} / {name(c.b)}
    </button>)}
    <div className="grid gap-3 md:grid-cols-2">
      <div className="space-y-2 min-w-0">
        <label className="block">Nodo<select aria-label="Nodo" className={field} value={node?.id||''} onChange={e=>move(e.target.value)}>
          {data.nodes.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}
        </select></label>
        <label className="block">Posta in gioco<select className={field} value={sector?.id||''} onChange={e=>{aim(e.target.value);reset()}}>
          <option value="">Intercettazione · nessun territorio</option>
          {node?.subUnits?.map(s=><option value={s.id} key={s.id}>{s.name} · {s.controllerId==='neutral'?'Neutrale':name(s.controllerId)}</option>)}
        </select></label>
        <label className="block">Intento operativo<select className={field} value={goal} onChange={e=>{plan(e.target.value);reset()}}>
          {[['auto','Suggerisci dal luogo'],['0','Prendere un deposito'],['1','Localizzare scorte'],['2','Recuperare carichi dispersi'],['3','Scontro ravvicinato'],['4','Colpire il comando'],['5','Logorare il nemico'],['6','Dominare il centro'],['7','Occupare rovine instabili'],['8','Aprire un corridoio logistico'],['boarding','Abbordaggio o interni confinati']].map(([v,t])=><option key={v} value={v}>{t}</option>)}
        </select></label>
        <p>Missione consigliata · {BRIEFINGS[recommended][0]}</p>
      </div>
    </div>
    <Brief160 plan={sim} set={change}/>
    <Score160 s={scores} set={score}/>


















    <p className="text-xs text-[#b8c5d2]">A è l’attaccante. {sector?'Solo '+sector.name+' sarebbe in palio, previa convalida.':'L’intercettazione lascia invariato il controllo territoriale.'}</p>
  </details>;
}

function CommandBoard({data,reload}){
  const [board,show]=useState(null);
  const [busy,wait]=useState(false);
  const [message,tell]=useState('');
  const [nodeId,select]=useState('');
  const [playerId,choose]=useState('');
  const [target,setTarget]=useState('');
  const [query,search]=useState('');
  const [map,toggle]=useState(false);
  const seq=useRef(0);
  const nodes=useMemo(()=>normalizeRoutes(data.nodes),[data.nodes]);
  const fleets=board?.fleets||[],players=board?.players||[];
  const name=k=>data.dynasties.find(h=>h.id===k)?.name||k;
  const place=k=>nodes.find(n=>n.id===k)?.name||'Base da assegnare';
  const player=players.find(p=>p.id===playerId);
  const who=p=>(p.label||'Giocatore')+' · '+p.id.slice(-8);
  const selected=nodes.find(n=>n.id===nodeId)||nodes.find(n=>fleets.some(f=>f.location===n.id))||nodes[0];
  const pending=fleets.filter(f=>f.pending);
  const free=fleets.filter(f=>!f.taken&&!f.owner&&!f.pending);
  const linked=fleets.find(f=>f.house===player?.house);
  const residents=k=>fleets.filter(f=>f.location===k);
  const panel='rounded-lg bg-[#151a22] border border-[#c5a059]/30 p-4 space-y-3 min-w-0 break-words';
  const gold='font-imperial text-lg text-[#e6c987]';
  const control='text-sm p-2 min-w-0 max-w-full rounded border border-[#c5a059]/40 bg-[#0f131a] text-[#eee1cb] disabled:opacity-50';
  const primary='rounded px-3 py-2 font-semibold text-[#101318] bg-[#d2b16b] disabled:opacity-50';
  async function fetchBoard(op='read',f=null){
    if(!supabase)return;
    const ticket=++seq.current;
    wait(true);tell('');
    let decided=false;
    try{
      if(f){
        const {error}=await supabase.rpc('rw_strategy',{cmd:op,d:f.house,dest:f.pending,ver:f.token,rev:data.revision,prior:null});
        if(error)throw error;
        decided=true;
        if(op==='approve'&&data.nodes.find(n=>n.id===f.pending)?.subUnits?.some(isNPC)){reload();return}
      }
      const {data:next,error}=await supabase.rpc('rw_command_board',{
        op:f?'read':op,player_id:!f&&op!=='read'?playerId:null,
        house_id:op==='link'?target:op==='unlink'?player.house:null,expected:data.revision
      });
      if(error)throw error;
      if(ticket!==seq.current)return;
      show(next);setTarget('');
      tell(({approve:'Salto approvato.',reject:'Salto respinto.',link:'Comando assegnato. Il giocatore deve ricaricare la pagina.',unlink:'Comando revocato. Il giocatore deve ricaricare la pagina.'})[op]||'');
    }catch(error){
      if(ticket!==seq.current)return;
      show(null);setTarget('');
      tell((decided?'Decisione salvata. ':'')+(error.code==='PGRST202'?'Verifica l’installazione dello script SQL 1.5.0.':error.message||'Errore di rete. Aggiorna la plancia.'));
    }finally{if(ticket===seq.current)wait(false)}
  }
  useEffect(()=>{fetchBoard();return ()=>{seq.current++}},[data.revision]);
  if(!supabase)return <p>La plancia GM richiede Supabase.</p>;
  return <section className="space-y-4 text-sm">
    <div className="flex items-center justify-between flex-wrap gap-3">
      <div><p className="font-mono-imp text-xs text-[#cca961]">CORONID · 2.0.0-rc.1</p><h2 className="font-imperial text-2xl">Plancia GM</h2></div>
      <button className={control} disabled={busy} onClick={()=>fetchBoard()}>{busy?'Sincronizzazione…':'Aggiorna plancia'}</button>
    </div>
    {message&&<div role="status" className={control}>{message}</div>}
    {board&&<>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[['Flotte',fleets.length],['Richieste Warp',pending.length],['Giocatori',players.length],['Senza dinastia',players.filter(p=>!p.house).length]].map(([label,n])=>
          <div className={panel} key={label}><strong className="text-2xl font-imperial text-[#e6c987]">{n}</strong> · {label}</div>)}
      </div>
      <Diagnostics163/>
      <BriefingDesk data={data} fleets={fleets}/>
      <div className={panel}>
        <h3 className={gold}>Salti Warp in attesa</h3>
        {!pending.length&&<p className="text-[#b2bccc]">Nessuna richiesta da arbitrare.</p>}
        {pending.map(f=><div key={f.house} className="flex flex-wrap gap-3 items-center border-t border-[#c5a059]/20 pt-3">
          <div className="flex-1 min-w-[160px]"><strong>{name(f.house)}</strong><p>{place(f.location)} → {place(f.pending)}</p></div>
          {['approve','reject'].map(op=>{
            const label=op==='approve'?'Approva':'Respingi';
            return <button key={op} disabled={busy} className={op==='approve'?primary:control} onClick={()=>{
              if(window.confirm(label+' il salto di '+name(f.house)+' da '+place(f.location)+' verso '+place(f.pending)+'?'))fetchBoard(op,f)
            }}>{label}</button>
          })}
        </div>)}
      </div>
      <div className="flex flex-wrap gap-3 items-center">
        <h3 className={gold}>Dislocazione delle flotte</h3>
        <input type="search" className={control+' flex-1'} placeholder="Cerca dinastia o nodo" value={query} onChange={e=>search(e.target.value)}/>
        <button className={control} onClick={()=>toggle(!map)}>{map?'Chiudi carta':'Mostra carta GM'}</button>
      </div>
      {map&&selected&&<div className="rounded-lg overflow-hidden border border-[#c5a059]/30">
        <SectorChart nodes={nodes} selected={selected} select={select} controller={n=>describeControl(data,n)} tier={data.mapTier} fleets={fleets}/>
        <div className="bg-[#171e27] p-3"><strong className="text-[#92dcd7]">Flotte a {selected.name}</strong> · {residents(selected.id).map(f=>name(f.house)).join(' · ')||'Nessuna'}</div>
      </div>}
      <div className="grid lg:grid-cols-5 gap-4">
        <div className={panel+' lg:col-span-3'}>
          {!fleets.length&&<p>Nessuna flotta registrata.</p>}
          {fleets.filter(f=>(name(f.house)+' '+place(f.location)).toLowerCase().includes(query.trim().toLowerCase())).map(f=>{
            const commander=players.find(p=>p.house===f.house);
            return <article key={f.house} className="border-b border-[#c5a059]/20 pb-3 space-y-1">
              <h4 className="font-imperial text-base text-[#f3dfb1]">{name(f.house)}</h4>
              <button disabled={!f.location} className="text-left text-[#92dcd7] underline underline-offset-4" onClick={()=>{select(f.location);toggle(true)}}>{place(f.location)}</button>
              <p>{commander?who(commander):f.owner||f.taken?'Verifica associazione':'Gestione GM'} · {f.pending?'In attesa di salto':'Nessun salto pendente'}</p>
            </article>
          })}
        </div>
        <div className={panel+' lg:col-span-2'}>
          <h3 className={gold}>Gestione giocatori</h3>
          {!players.length?<p>Nessun profilo giocatore. Il GM può già gestire le dinastie senza assegnatario.</p>:<>
            <select className={control+' w-full'} aria-label="Giocatore" disabled={busy} value={playerId} onChange={e=>{choose(e.target.value);setTarget('')}}>
              <option value="">Seleziona giocatore</option>
              {players.map(p=><option key={p.id} value={p.id}>{who(p)} · {name(p.house)||'Libero'}</option>)}
            </select>
            {player&&<>
              <p className="text-xs break-all text-[#b2bccc]">Verifica ID utente · {player.id}</p>
              {player.house?<><p>{name(player.house)}</p>
                {linked?.pending?<p>Risolvi prima la richiesta Warp.</p>:<button className={control} disabled={busy} onClick={()=>{
                  if(window.confirm('Revocare a '+who(player)+' il comando di '+name(player.house)+'? La dinastia resterà al GM. Il giocatore potrà registrare una nuova dinastia.'))fetchBoard('unlink')
                }}>Revoca comando</button>}
              </>:<>
                <select aria-label="Dinastia da assegnare" className={control+' w-full'} disabled={busy} value={target} onChange={e=>setTarget(e.target.value)}>
                  <option value="">{free.length?'Scegli dinastia libera':'Nessuna dinastia disponibile'}</option>
                  {free.map(f=><option key={f.house} value={f.house}>{name(f.house)}</option>)}
                </select>
                <p className="text-xs text-[#b2bccc]">L’assegnazione consente di impartire ordini e modificare le schede della dinastia.</p>
                <button className={primary} disabled={busy||!target} onClick={()=>{
                  if(window.confirm('Affidare '+name(target)+' a '+who(player)+'?'))fetchBoard('link')
                }}>Assegna comando</button>
              </>}
            </>}
          </>}
        </div>
      </div>
      <details className={panel}><summary className="cursor-pointer text-[#e6c987]">Ultimi 20 cambi di comando dalla plancia</summary>
        {!board.history.length&&<p>Nessun cambio registrato.</p>}
        {board.history.map(h=><p key={h.seq}>{new Date(h.stamp).toLocaleString('it-IT')} · {h.operation==='link'?'Assegnazione':'Revoca'} · {h.house_name} · {h.player.slice(-8)} · GM {h.actor.slice(-8)}</p>)}
      </details>
    </>}
  </section>;
}

function Strategy({data,session,go,reload}){
  const gm=session.role==='admin';
  const [picked,pick]=useState(session.dynastyId||'');
  const [dest,choose]=useState('');
  const [result,setResult]=useState(null);
  const [busy,wait]=useState(false);
  const [message,report]=useState('');
  const [filter,setFilter]=useState('all');
  const request=useRef(0);
  const houses=data.dynasties;
  const nodes=useMemo(()=>normalizeRoutes(data.nodes),[data.nodes]);
  const house=houses.find(h=>h.id===picked)||houses[0];
  const id=house?.id;
  const name=k=>k==='neutral'?'Neutrale':houses.find(h=>h.id===k)?.name||k||'—';
  const place=k=>nodes.find(n=>n.id===k)?.name||k||'—';
  const intel=useOculus180(data,nodes,session,session.dynastyId,gm,result,false);
  const fleet=result?.fleets.find(f=>f.house===id);
  const from=nodes.find(n=>n.id===fleet?.location);
  const direct=from?.connections.includes(dest);
  const mode=!from?'base':direct?'move':'request';
  async function send(cmd='read',target=null,prior=null){
    if(!supabase)return;
    const seq=++request.current;
    wait(true);report('');
    try{
      const {data:reply,error}=await supabase.rpc('rw_strategy',{
        cmd,d:id||null,dest:target,ver:fleet?.token||null,rev:data.revision,prior
      });
      if(seq!==request.current)return;
      if(error)throw error;
      setResult(old=>({...reply,more:reply.events.length>50,events:[...(prior?old.events:[]),...reply.events.slice(0,50)]}));
      if(['move','base','approve'].includes(cmd)&&nodes.find(n=>n.id===(target||fleet?.pending))?.subUnits?.some(isNPC)){reload();return}
      if(cmd!=='read'){choose('');report(reply.events[0]?.kind||'Ordine registrato')}
    }catch(err){
      if(seq===request.current){
        setResult(null);
        report(err.code==='PGRST202'?'Modulo strategico assente. Verifica la migrazione SQL 1.4.0.':err.message||'Errore di rete. Aggiorna prima di riprovare.');
      }
    }finally{if(seq===request.current)wait(false)}
  }
  useEffect(()=>{
    setResult(null);choose('');send();
    return ()=>{request.current++};
  },[data.revision,session.userId]);
  const owned=nodes.filter(n=>n.subUnits?.some(u=>u.controllerId===id));
  const full=owned.filter(n=>n.subUnits.every(u=>u.controllerId===id));
  const border=nodes.filter(n=>!owned.includes(n)&&owned.some(o=>o.connections.includes(n.id)));
  const contacts=[...new Set([...owned,...border].flatMap(n=>(n.subUnits||[]).map(u=>u.controllerId)).filter(k=>k&&k!==id&&k!=='neutral'))];
  const active=data.characters.filter(c=>c.dynastyId===id&&c.status==='Attivo');
  const events=(result?.events||[]).filter(e=>filter==='all'||(filter==='land'?!e.house:[e.house,e.old_house,e.new_house].includes(id)));
  const card='min-w-0 bg-[#161920] rounded-lg border border-[#C5A059]/30 p-4 space-y-3 break-words';
  const field='min-w-0 max-w-full bg-[#0f1218] border border-[#c5a059]/40 rounded p-2 text-sm text-[#eee1cb]';
  const action='px-3 py-2 rounded bg-[#C5A059] text-[#101318] font-semibold disabled:opacity-50';
  const title='font-imperial text-lg text-[#e6c987]';
  const jump=n=><button key={n.id} onClick={()=>go(n.id)} className="text-left text-[#ebcf94] underline underline-offset-4">{n.name}</button>;
  const selectHouse=k=>{pick(k);choose('');report('')};
  return <section className="space-y-4 text-sm">
    <div className="flex items-center flex-wrap gap-3">
      <h2 className={title}>Intelligence dinastica</h2>
      <select aria-label="Dinastia osservata" disabled={busy} className={field+' flex-1'} value={id||''} onChange={e=>selectHouse(e.target.value)}>
        {houses.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
      </select>
      {supabase&&<button className={field} disabled={busy} onClick={()=>send()}>{busy?'Sincronizzazione…':'Aggiorna ordini e registro'}</button>}
    </div>
    {supabase&&!gm&&<Oculus180 intel={intel} data={data} observer={session.dynastyId} full={false} jump={go}/>}
    {!supabase&&<p>Modalità locale. Ordini e registro richiedono Supabase.</p>}
    {message&&<p role="status" className={field}>{message}</p>}
    {gm&&result?.fleets.some(f=>f.pending)&&<div className={card}>
      <h3 className={title}>Salti Warp in attesa</h3>
      {result.fleets.filter(f=>f.pending).map(f=><button key={f.house} disabled={busy} className="block text-left underline" onClick={()=>selectHouse(f.house)}>{name(f.house)} · {place(f.location)} → {place(f.pending)}</button>)}
    </div>}
    {!house?<p>Nessuna dinastia registrata.</p>:<>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[['Nodi controllati',full.length],['Nodi contesi con presenza',owned.length-full.length],['Personaggi attivi',active.filter(c=>c.kind!=='unit').length],['Unità attive',active.filter(c=>c.kind==='unit').length]].map(([label,count])=>
          <div className={card} key={label}><div className="text-2xl font-imperial text-[#efcf8c]">{count}</div><div>{label}</div></div>)}
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className={card}>
          <h3 className={title}>Presidi e confini</h3>
          {owned.map(n=><div key={n.id}>{jump(n)} · {n.subUnits.filter(u=>u.controllerId===id).length}/{n.subUnits.length} settori</div>)}
          {!owned.length&&<p>Nessun settore controllato.</p>}
          <h4 className="text-[#aaaeb9]">Nodi confinanti</h4>
          <div className="flex flex-wrap gap-3">{border.length?border.map(jump):'Nessuno'}</div>
          <h4 className="text-[#aaaeb9]">Altre dinastie nei nodi condivisi o confinanti</h4>
          <p>{contacts.map(name).join(' · ')||'Nessuna'}</p>
        </div>
        <div className={card}>
          <h3 className={title}>Ordini alla flotta</h3>
          {!fleet?<p>{busy?'Lettura in corso…':!gm&&session.dynastyId!==id?'Ordini riservati alla dinastia e al GM.':'Posizione non disponibile.'}</p>:<>
            <p>Posizione attuale · {from?jump(from):'Base da assegnare'}</p>
            {fleet.pending?<div className="space-y-3">
              <p>Salto Warp in attesa verso {place(fleet.pending)}</p>
              <div className="flex gap-2 flex-wrap">
                {(gm?[['approve','Approva salto'],['reject','Respingi salto']]:[['cancel','Ritira richiesta']]).map(([cmd,label])=>
                  <button key={cmd} disabled={busy} className={cmd==='approve'?action:field} onClick={()=>send(cmd,fleet.pending)}>{label}</button>)}
              </div>
            </div>:(!from&&!gm)?<p>Chiedi al GM di assegnare una base.</p>:<>
              <select aria-label="Destinazione" value={dest} className={field+' w-full'} disabled={busy} onChange={e=>choose(e.target.value)}>
                <option value="">Scegli una destinazione</option>
                {nodes.filter(n=>n.id!==from?.id).map(n=><option key={n.id} value={n.id}>{!from?'Base':from.connections.includes(n.id)?'Diretta':'Warp'} · {n.name}</option>)}
              </select>
              {dest&&<button disabled={busy} className={action} onClick={()=>send(mode,dest)}>{mode==='base'?'Assegna base':direct?'Muovi flotta':'Richiedi salto Warp'}</button>}
            </>}
            <p className="text-xs text-[#b8bec9]">Una rotta diretta per ordine. Il salto Warp richiede l’approvazione del GM. L’arrivo conquista i presidi NPC. Controlla i contatti in Ingaggi.</p>
          </>}
        </div>
      </div>
    </>}
    <div className={card}>
      <div className="flex flex-wrap justify-between gap-2">
        <h3 className={title}>Registro territoriale</h3>
        <select className={field} aria-label="Filtra registro" value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="all">Tutte le voci visibili</option><option value="land">Solo territori</option><option value="house">Dinastia selezionata</option>
        </select>
      </div>
      {result&&!events.length&&<p>Nessuna voce corrispondente tra quelle caricate.</p>}
      {events.map(e=><article key={e.seq} className="grid sm:grid-cols-[10rem_1fr] gap-1 py-2 border-t border-[#c5a059]/20">
        <time className="text-xs text-[#aeb6c4]">{new Date(e.stamp).toLocaleString('it-IT')}</time>
        <div><strong className="text-[#e6c987]">{e.kind}</strong> · {e.house?name(e.house):[e.place,e.sector].filter(Boolean).join(' · ')}
          <div>{e.house?[place(e.origin),place(e.destination)].join(' → '):[e.old_house,e.new_house].filter(Boolean).map(name).join(' → ')}</div>
        </div>
      </article>)}
      {result?.more&&<button className={field} disabled={busy} onClick={()=>send('read',null,result.events.at(-1).seq)}>Carica voci precedenti</button>}
      <p className="text-xs text-[#aeb6c4]">Lo storico parte dall’attivazione del registro. Il backup GM 1.6.3 comprende posizioni, ingaggi e ordini.</p>
    </div>
  </section>;
}

function plotSector(nodes, width, height, zoom, pan, selectedId) {
  const xs=nodes.map(n=>n.x), ys=nodes.map(n=>n.y);
  const mid=(values)=>values.length?(Math.min(...values)+Math.max(...values))/2:50;
  const span=values=>Math.max(32,Math.max(...values)-Math.min(...values));
  const scale=Math.max(.01,Math.min((width-108)/span(xs),(height-124)/span(ys)))*zoom;
  const cx=mid(xs),cy=mid(ys);
  const px=x=>width/2+(x-cx+pan.x)*scale;
  const py=y=>height/2+(y-cy+pan.y)*scale;
  const points=nodes.map(n=>({...n,x:px(n.x),y:py(n.y)}));
  const boxes=points.map(p=>({x:p.x,y:p.y,w:44,h:44}));
  const labels=new Map();
  const priority=[...points].sort((a,b)=>Number(b.id===selectedId)-Number(a.id===selectedId));
  for(const p of priority){
    if(p.x<0||p.y<0||p.x>width||p.y>height)continue;
    const name=mapLabel(p.name,1);
    const w=Math.min(width-10,Math.max(56,Math.ceil(name.length*8.6)+16));
    const center=Math.min(width-w/2-4,Math.max(w/2+4,p.x));
    for(const [x,y] of [[center,p.y+37],[center,p.y-37],[p.x+w/2+26,p.y],[p.x-w/2-26,p.y]]){
      if(x<w/2||x>width-w/2||y<13||y>height-13) continue;
      if(boxes.some(b=>Math.abs(x-b.x)<(w+b.w)/2+1&&Math.abs(y-b.y)<(24+b.h)/2+1))continue;
      labels.set(p.id,{x,y,name,w});
      boxes.push({x,y,w,h:24});
      break;
    }
  }
  return {points,labels,scale,cx,cy,origin:[px(50),py(50)]};
}

function SectorChart({nodes,selected,select,controller,tier,fleets=[],sites=[],signals=new Set(),mine}){
  const [zoom,setZoom]=useState(1);
  const [pan,setPan]=useState({x:0,y:0});
  const [size,setSize]=useState({width:760,height:480});
  const [local,setLocal]=useState(false);
  useEffect(()=>{
    setZoom(1);
    setPan({x:0,y:0});
  },[nodes.length]);
  const chart=useRef(null), drag=useRef(null);
  useEffect(()=>{
    if(typeof ResizeObserver==='undefined'){
      const measure=()=>{
        const {clientWidth:width,clientHeight:height}=chart.current;
        if(width&&height)setSize({width,height});
      };
      measure();
      window.addEventListener('resize',measure);
      return ()=>window.removeEventListener('resize',measure);
    }
    const observer=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      if(width&&height)setSize({width,height});
    });
    observer.observe(chart.current);
    return ()=>observer.disconnect();
  },[]);
  const {width,height}=size;
  const {points,labels,scale,cx,cy,origin}=plotSector(nodes,width,height,zoom,pan,selected?.id);
  const byId=new Map(points.map(n=>[n.id,n]));
  const symbolScale=Math.max(.48,Math.min(1,scale/3.2));
  const focus=node=>{
    if(!node)return;
    select(node.id);
    setPan({x:cx-node.x,y:cy-node.y});
  };
  const button='rounded border border-[#C5A059]/30 p-2 text-[#E6C987] hover:bg-[#292a2d] disabled:opacity-40';
  return <>
    <div className="flex flex-wrap gap-2 items-center px-3 py-2 bg-[#10141b] text-xs border-b border-[#C5A059]/20">
      <select aria-label="Vai al nodo" className="min-w-0 flex-1 bg-[#181d25] text-[#eee1c5] rounded p-2 border border-[#C5A059]/30" value={selected?.id||''} onChange={e=>focus(nodes.find(n=>n.id===e.target.value))}>
        {nodes.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}
      </select>
      <button type="button" className={button} aria-pressed={local} onClick={()=>setLocal(!local)}>{local?'Mostra tutte le rotte':'Solo rotte dirette'}</button>
      <div className="flex items-center gap-1">
        <button type="button" className={button} title="Zoom Out" disabled={zoom<=.5} onClick={()=>setZoom(z=>Math.max(.5,z-.25))}><ZoomOut className="w-4 h-4"/></button>
        <span className="text-[#d6c6a2] text-center font-mono w-10">{Math.round(zoom*100)}%</span>
        <button type="button" className={button} title="Zoom In" disabled={zoom>=5} onClick={()=>setZoom(z=>Math.min(5,z+.25))}><ZoomIn className="w-4 h-4"/></button>
        <button type="button" className={button} title="Centra Mappa" onClick={()=>{setZoom(1);setPan({x:0,y:0})}}><Maximize2 className="w-4 h-4"/></button>
      </div>
    </div>
    <svg ref={chart} aria-label="Mappa delle rotte stellari" className="w-full h-[365px] sm:h-[500px] touch-none select-none cursor-grab active:cursor-grabbing"
      style={{background:'radial-gradient(ellipse at 29% 42%,#182c37 0%,transparent 55%),radial-gradient(ellipse at 84% 85%,#291d29,transparent 58%),#080e18'}}
      onPointerDown={e=>{
        if(!e.isPrimary||e.button!==0||e.target.closest('[role="button"]'))return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current={x:e.clientX,y:e.clientY,pan,id:e.pointerId};
      }}
      onPointerMove={e=>{
        const d=drag.current;
        if(d?.id===e.pointerId)setPan({x:d.pan.x+(e.clientX-d.x)/scale,y:d.pan.y+(e.clientY-d.y)/scale});
      }}
      onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null}}>
      <defs>
        <pattern id="cpz-stars" width="317" height="271" patternUnits="userSpaceOnUse">
          {Array.from({length:104},(_,i)=><circle key={i} cx={(i*137.74+i*i*3.4)%317} cy={(i*57.31+i*i*1.12)%271} r={i%17===0?1.1:.6} fill={i%4?'#dcecff':'#ffdcac'} opacity={.16+(i%7)*.09}/>)}
        </pattern>
        <pattern id="cpz-grid" width="48" height="48" x={origin[0]%48} y={origin[1]%48} patternUnits="userSpaceOnUse">
          <path d="M48 0H0V48" stroke="#9fc6dc" opacity=".14" fill="none"/>
        </pattern>
        <radialGradient id="cpz-halo"><stop stopColor="#e9b65a" stopOpacity=".35"/><stop offset="1" stopColor="#e9b65a" stopOpacity="0"/></radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#cpz-stars)"/>
      <rect width="100%" height="100%" fill="url(#cpz-grid)"/>
      {[26,42,...(tier>=2?[58]:[])].map(r=><circle key={r} cx={origin[0]} cy={origin[1]} r={r*scale} fill="none" stroke={r===42?'#cf6250':'#b89b6a'} opacity={r===42 ? .45 : .22} strokeDasharray={r===42?'9 6':'3 5'}/>)}
      {points.map(a=>a.connections.map(id=>{
        const b=byId.get(id);
        const direct=a.id===selected?.id||id===selected?.id;
        if(!b||a.id>=id||(local&&!direct))return null;
        return <line key={a.id+'-'+id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={direct?'#f4cb7c':'#9db5c6'} strokeWidth={direct?2:1.3} opacity={direct ? .94 : .57} strokeDasharray={direct?'none':'6 5'}/>;
      }))}
      {fleets.filter(f=>f.origin&&f.location===selected?.id&&byId.has(f.origin)&&byId.has(f.location)).map(f=>{
        const a=byId.get(f.origin),b=byId.get(f.location);
        return <line key={f.house} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={f.color||'#92dcd7'} strokeWidth="3" strokeDasharray="9 5" opacity=".8" pointerEvents="none"/>;
      })}
      {[...points].sort((a,b)=>Number(a.id===selected?.id)-Number(b.id===selected?.id)).map(p=>{
        const active=p.id===selected?.id, label=labels.get(p.id);
        const ctrl=controller(p);
        const docked=fleets.filter(f=>f.location===p.id);
        const count=docked.length;
        return <g key={p.id} role="button" aria-label={p.name} aria-pressed={active} tabIndex={0} className="cursor-pointer"
          onClick={()=>select(p.id)} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();focus(nodes.find(n=>n.id===p.id))}}}>
          <title>{p.name} · {ctrl.label}</title>
          <g transform={`translate(${p.x},${p.y}) scale(${symbolScale})`}>
            {active&&<circle r="50" fill="url(#cpz-halo)" pointerEvents="none"/>}
            <circle r="21" fill="#0c121c" stroke={active?'#ffdb8d':'#637283'} strokeWidth={active?2:1}/>
            {active&&<circle r="24" fill="none" stroke="#ffdb8d" strokeDasharray="9 3"/>}
            <g transform="scale(1.43)"><MapNodeIconSVG category={p.nodeCategory} color={ctrl.color==='#9CA3AF'?'#c6d4df':ctrl.color} isPreview/></g>
            {docked.some(f=>f.house===mine)&&<circle r="28" fill="none" stroke="#90ffee" strokeWidth="2"/>}
            {docked.slice(0,3).map((f,i)=><path key={f.house} transform={'translate('+(-20+i*10)+' -19)'} d="M0 -9L5 5L0 2L-5 5Z" stroke="#05080e" fill={f.color||'#92dcd7'}/>)}
            {signals.has(p.id)&&<g transform="translate(20 -19)" aria-label="Presenza rilevata"><path d="M0 -12L12 0L0 12L-12 0Z" fill="#382714" stroke="#ffd484" strokeWidth="1.5"/><text y="4" textAnchor="middle" fill="#ffdd90" fontSize="13">?</text></g>}
            {sites.includes(p.id)&&<g transform="translate(-29 2)" aria-label="Ingaggio aperto"><circle r="10" fill="#822b30"/><path d="M-5 -5L5 5M-5 5L5 -5M-5 2L-2 5M2 5L5 2" stroke="#ffdfa1" strokeWidth="1.7"/></g>}
            {count>0&&<g transform="translate(17,-16)" aria-label={count+' flotte'}>
              <circle r="10" fill="#92dcd7" stroke="#101720" strokeWidth="1.5"/>
              <text fontSize="12" fontWeight="bold" textAnchor="middle" y="4" fill="#101720">{count}</text>
            </g>}
          </g>
          {label&&<g transform={`translate(${label.x},${label.y})`}>
            <rect x={-label.w/2} y="-11" width={label.w} height="22" rx="4" fill="#0b1019" fillOpacity=".95" stroke={active?'#bf9753':'#344153'}/>
            <text textAnchor="middle" y="5" fill={active?'#ffe4a9':'#e6e9ea'} fontSize="14" fontFamily="Georgia,serif" fontWeight={active?700:500}>{label.name}</text>
          </g>}
        </g>
      })}
    </svg>
    <div className="bg-[#111823] px-3 py-2 flex flex-wrap gap-2 items-center text-xs text-[#e2c587]">
      <button type="button" onClick={()=>focus(selected)} className={button} title="Centra il nodo selezionato">Centra {selected&&mapLabel(selected.name,1)}</button>
      <span>Rotte dirette ({selected?.connections.length||0})</span>
      {selected?.connections.map(id=>{
        const n=nodes.find(x=>x.id===id);
        return n&&<button type="button" title={n.name} key={id} onClick={()=>focus(n)} className="text-[#e7e1d3] underline underline-offset-4 py-1 px-1 hover:text-white">{mapLabel(n.name,1)}</button>
      })}
    </div>
  </>;
}

export function scan180(nodes,chart,observer,full,cases=[]){
 const all=chart?.fleets||[];
 const home=observer&&nodes.find(n=>n.id===all.find(f=>f.house===observer)?.location);
 const near=new Set(home?.connections||[]);
 const signals=new Set();
 if(!full)for(const f of all)if(near.has(f.location))signals.add(f.location);
 const visible=full?all:home?all.filter(f=>f.location===home.id):[];
 const sites=full?chart?.sites||[]:observer?[...new Set(cases.filter(e=>[e.a,e.b].includes(observer)||e.plan?.team?.roster?.some(m=>m.house===observer)).map(e=>e.site))]:[];
 return {home,near,signals,visible,sites};
}
function useOculus180(data,nodes,session,observer,full,refresh,withCases){
 const [chart,set]=useState(null),[memory,remember]=useState({}),[tick,again]=useState(0);
 const key=JSON.stringify(['rw180',supabase?.supabaseUrl,session?.userId,session?.role,observer]);
 const enabled=supabase&&session?.userId&&(full||observer);
 useEffect(()=>{
  let live=true,running=false;
  set(null);
  if(!enabled)return;
  async function load(){
   if(document.hidden||running)return;
   running=true;
   try{
    const [r,eng]=await Promise.all([supabase.rpc('rw_chart170'),withCases&&!full?Promise.resolve(supabase.rpc('rw_engage',{cmd:'read',p:{},rev:data.revision})).catch(()=>null):null]);
    if(!live)return;
    if(r.error||!Array.isArray(r.data?.fleets))throw Error();
    const at=Date.now();
    const scan=scan180(nodes,r.data,observer,full,eng?.data?.cases);
    if(!full&&observer){
     let prior={},saved=true;
     try{prior=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{saved=false}
     const records=Object.fromEntries(data.dynasties.filter(d=>d.id!==observer).map(d=>{
      const f=scan.visible.find(f=>f.house===d.id);
      const old=prior[d.id];
      return [d.id,f?{site:f.location,at}:Number.isFinite(old?.at)&&nodes.some(n=>n.id===old.site)?old:null];
     }));
     try{localStorage.setItem(key,JSON.stringify(records))}catch{saved=false}
     remember({key,records,saved});
    }
    set({key,scan,at,partial:withCases&&!full&&!Array.isArray(eng?.data?.cases)});
   }catch{if(live)set({key,error:true})}finally{running=false}
  }
  load();
  const id=setInterval(load,45000);document.addEventListener('visibilitychange',load);
  return ()=>{live=false;clearInterval(id);document.removeEventListener('visibilitychange',load)};
 },[key,full,enabled,data.revision,tick,refresh,withCases,nodes]);
 const current=enabled&&chart?.key===key?chart:null;
 const scan=current?.scan||scan180(nodes,null,null,false);
 const history=Object.entries(memory.key===key&&!full?memory.records||{}:{}).filter(([id,v])=>v&&!scan.visible.some(f=>f.house===id)).sort((a,b)=>b[1].at-a[1].at);
 return {...scan,current,history,saved:memory.key!==key||memory.saved,reload:()=>again(x=>x+1)};
}
function Oculus180({intel,data,observer,full,jump,children}){
 const {home,visible,current,signals,history,saved}=intel;
 const house=id=>data.dynasties.find(d=>d.id===id)?.name;
 const link=id=><button type="button" className="text-[#efd49a] underline underline-offset-2 text-left" onClick={()=>jump(id)}>{data.nodes.find(n=>n.id===id)?.name}</button>;
 return <section className="bg-[#0d141b] border-y border-[#c5a059]/25 p-3 space-y-2 text-xs min-w-0">
 <div className="flex items-center flex-wrap gap-2">
 <h3 className="font-imperial text-[#e6c987] text-base">Oculus Imperialis</h3>
 {children}
 {(observer||full)&&<button type="button" className={btn160+' ml-auto'} onClick={intel.reload}>Aggiorna sensori</button>}
 </div>
 {!full&&!observer?<p>Assegna una dinastia per ricevere avvistamenti.</p>:!current?<p>Scansione in corso…</p>:current.error?<p role="alert">Sensori indisponibili. Aggiorna per riprovare.</p>:<>
 <p className="text-gray-400">{full?'GM · Tutte le flotte e gli ingaggi':house(observer)} · {new Date(current.at).toLocaleTimeString('it-IT')}</p>
 {current.partial&&<p>Ingaggi non sincronizzati. Ricarica la campagna.</p>}
 {!full&&<>
 <div className="grid gap-2 sm:grid-cols-2">
 <div className="bg-[#122528] rounded p-3 space-y-1">
 <h4 className="text-teal-200 font-semibold">Identificazione diretta</h4>
 {home?<>{link(home.id)}{visible.map(f=><p key={f.house}>{house(f.house)}{f.house===observer?' · propria':''}</p>)}</>:<p>Flotta senza posizione assegnata</p>}</div>
 <div className="bg-[#262116] rounded p-3 space-y-1">
 <h4 className="text-amber-200 font-semibold">◇ Presenza rilevata</h4>
 {[...signals].map(id=><div key={id}>{link(id)}</div>)}
 {!signals.size&&<p>{home?'Nessun segnale sui nodi confinanti':'Scansione non disponibile'}</p>}
 </div></div>
 <details><summary className="cursor-pointer text-[#c5cddd]">Ultime posizioni note · {history.length}</summary>
 <p className="text-gray-400 my-2">Avvistamenti passati registrati su questo browser. Le posizioni attuali restano ignote.</p>
 {history.map(([id,v])=><p className="mt-1" key={id}>{house(id)} · {link(v.site)} · {new Date(v.at).toLocaleString('it-IT')}</p>)}
 {!history.length&&<p>Nessun avvistamento precedente fuori portata.</p>}</details>
 {!saved&&<p>Memoria locale non disponibile. Lo storico potrebbe andare perso.</p>}
 </>}
 </>}
 </section>
}

function StarMapSection({ session,onEngage,data, setData, role:actualRole, selectedNodeId, setSelectedNodeId, onOpenAddNode, onDeleteNode, onSelectBattle, showToast }) {
  const nodes=useMemo(()=>normalizeRoutes(data.nodes),[data.nodes]);
  const selectedNode=nodes.find(n=>n.id===selectedNodeId)||nodes[0];
  const [preview,simulate]=useState('');
  const gm=actualRole==='admin',full=gm&&!preview;
  const mine=gm?preview:session?.dynastyId;
  const role=gm&&preview?'player':actualRole;
  const intel=useOculus180(data,nodes,session,mine,full,null,true);
  const chart170=intel.current;
  const deployed=intel.visible.map(f=>({...f,color:data.dynasties.find(d=>d.id===f.house)?.color||'#e3c587'}));
  const stationed=deployed.filter(f=>f.location===selectedNode?.id);
  const localBattle=intel.sites.includes(selectedNode?.id);
  const direct=full||intel.home?.id===selectedNode?.id;
  const nodeBattles = data.battles.filter((b) => b.nodeId === selectedNode?.id);

  const getNodeController = node=>describeControl(data,node);
  const handleExpandMap = () => {
    const nextTier = (data.mapTier || 1) + 1;
    const pool = [
      { title: 'Avamposto Bastione', catId: 'fortress_asteroid', zone: `Anello Esterno ${nextTier}`, desc: 'Bastione fortificato lungo le rotte esterne della Coronid Prohibition Zone.' },
      { title: 'Faro di Contenimento', catId: 'astropathic_relay', zone: `Anello Esterno ${nextTier}`, desc: 'Ripetitore astropatico e stazione di controllo per i convogli del settore.' },
      { title: 'Fonderia Relitto', catId: 'forge_world', zone: `Anello Esterno ${nextTier}`, desc: 'Complesso industriale e cantieri semidistrutti contesi dai tecnici del Mechanicum.' },
      { title: 'Hulk Errante', catId: 'space_hulk_minor', zone: `Anello Esterno ${nextTier}`, desc: 'Conglomerato di scafi alla deriva emerso dalle correnti del perimetro.' }
    ];

    const workingNodes = [...data.nodes];
    const createdNodes = [];
    for (let idx = 0; idx < 2; idx++) {
      const omen=idx===0 && (nextTier===2||nextTier===3);
      const preset = omen ? {
        title:nextTier===2?'Hulk "Omen Secundus"':'Hulk "Omen Tertius"',
        catId:nextTier===2?'space_hulk_colossal':'space_hulk_minor',
        zone:'Anello Esterno '+nextTier,
        desc:'Nuova anomalia cartografica rilevata dagli auspex lungo il confine espanso della Zona Proibita.'
      } : pool[(nextTier + idx) % pool.length];
      const catObj = NODE_CATEGORIES.find((c) => c.id === preset.catId) || NODE_CATEGORIES[0];
      const { x, y } = generateFreeCoordinates(workingNodes, nextTier);
      const connections = findNearestNodeIds(x, y, workingNodes, 2);
      const newNode = {
        id: `exp-t${nextTier}-${crypto.randomUUID()}-${idx}`,
        name: omen ? preset.title : `${preset.title} ${nextTier}.${idx + 1}`,
        nodeCategory: catObj.id,
        type: catObj.label,
        coords: `CPZ-E${nextTier} // ${x}.0N - ${y}.0E`,
        x,
        y,
        zone: preset.zone,
        description: preset.desc,
        connections,
        subUnits: [
          { id: `su-e${nextTier}-${crypto.randomUUID()}-${idx}-1`, name: omen?'Nucleo Centrale':'Settore Operativo Primario', controllerId: 'neutral', note: 'Non rivendicato.' },
          { id: `su-e${nextTier}-${crypto.randomUUID()}-${idx}-2`, name: omen?"Ponte d'Abbordaggio":'Perimetro Orbitale', controllerId: 'neutral', note: 'Controllo da stabilire.' }
        ]
      };
      workingNodes.push(newNode);
      createdNodes.push(newNode);
    }

    setData((prev) => {
      const linkedExisting = prev.nodes.map((n) => {
        const extraConns = createdNodes.filter((cn) => cn.connections.includes(n.id)).map((cn) => cn.id);
        return extraConns.length ? { ...n, connections: Array.from(new Set([...(n.connections || []), ...extraConns])) } : n;
      });
      return { ...prev, mapTier: nextTier, nodes: normalizeRoutes([...linkedExisting, ...createdNodes]) };
    });
    showToast(`Mappa stellare espansa all'Anello ${nextTier} (+${createdNodes.length} nodi vari).`);
  };

  // Bug 2 fix: scollega anche le battaglie dal nodo eliminato per evitare riferimenti orfani
  const handleDeleteCurrentNode = () => {
    if (role !== 'admin' || !selectedNode || data.nodes.length <= 1) return;
    if(!window.confirm('Eliminare il nodo e scollegarne le cronache?'))return;
    const targetId = selectedNode.id;
    setData((prev) => ({
      ...prev,
      nodes: prev.nodes
        .filter((n) => n.id !== targetId)
        .map((n) => ({ ...n, connections: (n.connections || []).filter((cid) => cid !== targetId) })),
      dynasties:prev.dynasties.map(d=>d.startingNodeId===targetId?{...d,startingNodeId:null}:d),
      timelineEvents:prev.timelineEvents.map(t=>t.relatedNodeId===targetId?{...t,relatedNodeId:null}:t),
      battles: (prev.battles || []).map((b) => (b.nodeId === targetId ? { ...b, nodeId: null } : b))
    }));
    onDeleteNode?.(targetId);
    showToast(`Nodo "${selectedNode.name}" rimosso dalla mappa.`, 'info');
  };

  const handleChangeSubUnitController = (subUnitId, newControllerId) => {
    if (role !== 'admin' || !selectedNode) return;
    setData((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === selectedNode.id ? { ...n, subUnits: n.subUnits.map((su) => (su.id === subUnitId ? { ...su, controllerId: newControllerId==='npc'?'neutral':newControllerId,npc:newControllerId==='npc' } : su)) } : n))
    }));
    showToast('Controllo sub-unità aggiornato.');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-8 bg-[#12151B] border border-[#C5A059]/30 rounded-lg overflow-hidden flex flex-col">
        <div className="px-4 py-3 bg-[#181C24] border-b border-[#C5A059]/25 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-imperial text-sm sm:text-base text-[#E6C987] tracking-wide">CARTA ASTRO-CARTOGRAFICA — CORONID PROHIBITION ZONE</h2>
            <p className="font-mono-imp text-[10px] text-[#9CA3AF]">CARTA 2.0.0-rc.1 · ANELLO SETTORE {data.mapTier || 1} · {data.nodes.length} NODI RILEVATI · {data.dynasties.length} DINASTIE ATTIVE</p>
          </div>
          {role === 'admin' && (
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleExpandMap} className="px-2.5 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987]">+ Espandi Mappa</button>
              <button type="button" onClick={onOpenAddNode} className="px-2.5 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Nuovo Nodo</button>
            </div>
          )}
        </div>

        {role!=='guest'&&supabase&&<Oculus180 {...{intel,data,full}} observer={mine} jump={setSelectedNodeId}>
        {gm&&<label className="min-w-0 flex-1 basis-52">Visualizza come dinastia
        <select className={field160+' w-full'} value={preview} onChange={ev=>simulate(ev.target.value)}>
        <option value="">GM · Visione completa</option>
        {data.dynasties.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>}
        {gm&&preview&&<button className={btn160} onClick={()=>simulate('')}>Torna alla vista GM</button>}
        </Oculus180>}
        <SectorChart nodes={nodes} selected={selectedNode} select={setSelectedNodeId} controller={getNodeController} tier={data.mapTier} fleets={deployed} sites={intel.sites} signals={intel.signals} mine={mine}/>

        <div className="px-4 py-3 bg-[#0F1218] border-t border-[#C5A059]/20 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-imp">
            <span className="text-[#C5A059] uppercase tracking-wider">Legenda Simboli & Controllo:</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 text-[#9CA3AF]"><span className="w-2.5 h-2.5 rounded-full bg-[#9CA3AF] inline-block" />Neutrale</span>
              <span className="inline-flex items-center gap-1 text-red-300"><span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] inline-block" />Conteso</span>
              {data.dynasties.map((d) => (
                <span key={d.id} className="inline-flex items-center gap-1 text-[#E6E0D4]"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: d.color || '#C5A059' }} />{d.name}</span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1 border-t border-[#C5A059]/10">
            {NODE_CATEGORIES.map((cat) => (
              <div key={cat.id} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#161920] border border-[#C5A059]/15 text-[10px] text-[#D1C9BA]">
                <svg viewBox="-12 -12 24 24" className="w-4 h-4 shrink-0">
                  <MapNodeIconSVG category={cat.id} color="#C5A059" isPreview />
                </svg>
                <span>{cat.short}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-4 bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-5 space-y-4">
        {selectedNode ? (
          <>
            <div className="flex items-start justify-between gap-3 border-b border-[#C5A059]/25 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-imp text-[10px] text-[#C5A059] uppercase tracking-widest">{selectedNode.zone} · {selectedNode.coords}</span>
                  <span className="font-mono-imp text-[10px] px-2 py-0.5 rounded border" style={{ borderColor: getNodeController(selectedNode).color, color: getNodeController(selectedNode).color }}>{getNodeController(selectedNode).label}</span>
                </div>
                <h3 className="font-imperial text-lg font-bold text-[#F3DFB1] mt-1">{selectedNode.name}</h3>
                <p className="text-xs text-[#9CA3AF]">{selectedNode.type}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {role === 'admin' && data.nodes.length > 1 && (
                  <button type="button" onClick={handleDeleteCurrentNode} className="p-2 rounded bg-[#101318] hover:bg-[#8A1C1C]/35 border border-[#C5A059]/25 text-[#9CA3AF] hover:text-red-200" title="Elimina nodo">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <div className="w-10 h-10 rounded bg-[#0F1115] border border-[#C5A059]/40 flex items-center justify-center">
                  <svg viewBox="-12 -12 24 24" className="w-7 h-7"><MapNodeIconSVG category={selectedNode.nodeCategory} color={getNodeController(selectedNode).color} isPreview /></svg>
                </div>
              </div>
            </div>
            {role!=='guest'&&chart170&&<div className="space-y-2 rounded border border-[#c5a059]/30 p-3 text-xs">
             <h4 className="font-imperial text-[#efd49a]">{chart170.error?'Sensori indisponibili':direct?'Flotte sul nodo · '+stationed.length:intel.signals.has(selectedNode.id)?'◇ Presenza rilevata':intel.near.has(selectedNode.id)?'Nessun segnale rilevato':'Fuori portata'}</h4>
             {chart170.error&&<p>Posizioni non disponibili. Aggiorna i sensori.</p>}
             {stationed.map(f=><div key={f.house} className="flex items-start gap-2"><svg width="15" height="18" className="shrink-0" viewBox="-7 -9 14 18"><path d="M0 -8L6 7L0 4L-6 7Z" stroke="#eee0bf" fill={f.color}/></svg><div>
              <strong>{data.dynasties.find(d=>d.id===f.house)?.name}{mine===f.house?' · La tua flotta':''}</strong>
              {f.origin&&<p className="text-gray-400">Ultima rotta da {nodes.find(n=>n.id===f.origin)?.name||f.origin}</p>}
             </div></div>)}
             {localBattle&&gm&&preview?<p>⚔ Ingaggio della dinastia · Anteprima della carta</p>:localBattle&&<button className={btn160} onClick={onEngage}>⚔ Ingaggio aperto · Vai agli ingaggi</button>}
            </div>}
            <p className="text-xs text-[#D1C9BA] leading-relaxed">{selectedNode.description}</p>
            <div className="space-y-2.5">
              <h4 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">Sub-Unità Strategiche ({selectedNode.subUnits?.length || 0})</h4>
              {role==='admin'&&selectedNode.subUnits?.length>0&&selectedNode.subUnits.every(u=>isNPC(u)||u.controllerId==='neutral')&&(
                <div className="space-y-1 text-xs">
                  <button className={btn160} onClick={()=>{
                    const mark=!selectedNode.subUnits.every(isNPC);
                    setData(prev=>({...prev,nodes:prev.nodes.map(n=>n.id===selectedNode.id?{...n,subUnits:n.subUnits.map(u=>isNPC(u)||u.controllerId==='neutral'?{...u,controllerId:'neutral',npc:mark}:u)}:n)}));
                  }}>{selectedNode.subUnits.every(isNPC)?'Rendi neutrale il nodo':'Imposta intero nodo NPC'}</button>
                  <p className="text-gray-400">La prossima flotta in arrivo conquisterà i soli settori NPC.</p>
                </div>)}
              {(selectedNode.subUnits || []).map((su) => {
                const dyn = data.dynasties.find((d) => d.id === su.controllerId);
                return (
                  <div key={su.id} className="p-3 rounded bg-[#101318] border border-[#C5A059]/20 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#E6E0D4]">{su.name}</span>
                      {role === 'admin' ? (
                        <select value={isNPC(su)?'npc':su.controllerId || 'neutral'} onChange={(e) => handleChangeSubUnitController(su.id, e.target.value)} className="max-w-[52%] bg-[#181C24] border border-[#C5A059]/40 rounded px-2 py-1 text-[11px] text-[#E6C987]">
                          <option value="neutral">Neutrale</option><option value="npc">NPC narrativo</option>
                          {data.dynasties.map((d) => (<option key={d.id} value={d.id}>{d.name}</option>))}
                        </select>
                      ) : (
                        <span className="text-[10px] font-mono-imp px-2 py-0.5 rounded border" style={{ borderColor: dyn ? `${dyn.color}88` : '#4B5563', color: dyn ? dyn.color : '#9CA3AF' }}>{dyn ? dyn.name : isNPC(su)?'NPC narrativo':'Neutrale'}</span>
                      )}
                    </div>
                    {su.note && <p className="text-[11px] text-[#9CA3AF]">{su.note}</p>}
                  </div>
                );
              })}
            </div>
            <div className="pt-2 border-t border-[#C5A059]/20 space-y-2">
              <h4 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">Battaglie Registrate ({nodeBattles.length})</h4>
              {nodeBattles.length === 0 ? <p className="text-xs text-[#6B7280] italic">Nessuno scontro ancora archiviato in questo settore.</p> : nodeBattles.map((b) => (
                <button key={b.id} type="button" onClick={() => onSelectBattle(b.id)} className="w-full text-left p-2.5 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/25 transition-colors">
                  <div className="text-xs font-semibold text-[#E6C987]">{b.title}</div>
                  <div className="text-[10px] font-mono-imp text-[#9CA3AF]">{b.date} · {b.outcome}</div>
                </button>
              ))}
            </div>
          </>
        ) : <p className="text-xs text-[#9CA3AF]">Seleziona un nodo sulla mappa.</p>}
      </div>
    </div>
  );
}

// ============================================================================
// SEZIONE 2: WIKI DINASTIE (UPLOAD STORAGE + MODIFICA DIRETTA + ELIMINA ADMIN)
// ============================================================================
const types190={peace:'Patto di non aggressione',passage:'Diritto di transito',joint:'Cooperazione militare',alliance:'Alleanza',intel:'Patto di intelligence',neutral:'Neutralità',rival:'Rivalità',war:'Guerra aperta'};
const states190={pending:'In attesa',active:'In vigore',broken:'Concluso',betrayed:'Tradito',rejected:'Rifiutato',withdrawn:'Ritirato'};
const acts190={declare:'Dichiarazione',offer:'Proposta',accept:'Ratifica',withdraw:'Ritiro',reject:'Rifiuto',break:'Rottura',betray:'Tradimento'};
const unilateral190=t=>['war','rival'].includes(t);
const Seal190=p=><SvgIcon {...p}><path d="M5 3h14v12H5zM8 7h8M8 10h5M10 17l-1 5 3-2 3 2-1-5"/><circle cx="12" cy="15" r="3"/></SvgIcon>;
function usePacts190(){
 const [list,set]=useState(null),[busy,wait]=useState(false),[message,tell]=useState('');
 const seq=useRef(0),writing=useRef(false);
 async function send(op='read',p={},silent=false){
  if(writing.current)return false;
  const n=++seq.current;
  writing.current=op!=='read';
  if(!silent){wait(true);tell('')}
  try{
   if(!supabase)throw Error('Diplomazia disponibile nella campagna online.');
   const {data,error}=await (op==='reveal'?supabase.rpc('rw_reveal111',{p}):supabase.rpc('rw_pact190',{op,p}));
   if(n!==seq.current)return false;
   if(error)throw error;
   set(data);
   tell(op==='read'?'':op==='reveal'?'Trattato e cronologia pubblicati.':op==='offer'&&unilateral190(p.type)?'Dichiarazione pubblicata.':acts190[op]+' · registrazione completata.');
   return true;
  }catch(e){
   if(n===seq.current){if(op==='read')set(null);tell(e.code==='PGRST202'?'Applica lo script SQL 1.9.0.':e.message||'Diplomazia non disponibile. Aggiorna il registro.')}
   return false;
  }finally{if(n===seq.current){wait(false);writing.current=false}}
 }
 useEffect(()=>{
  send();
  const poll=()=>{if(!document.hidden)send('read',{},true)};
  const id=setInterval(poll,45000);document.addEventListener('visibilitychange',poll);
  return ()=>{seq.current++;clearInterval(id);document.removeEventListener('visibilitychange',poll)};
 },[]);
 return {list,busy,message,send};
}
function Record190({r,data,onNavigate}){
 const name=id=>data.dynasties.find(d=>d.id===id)?.name||id;
 return <>
 <div className="flex flex-wrap gap-2 items-center">
 <strong className="font-imperial text-base text-[#efd49a]">{types190[r.type]}</strong>
 <span className={'text-xs rounded px-2 py-1 '+(r.status==='active'?'bg-teal-950 text-teal-200':r.status==='betrayed'?'bg-red-950 text-rose-200':'bg-[#252934] text-gray-200')}>{states190[r.status]}</span>
 <span className="text-xs text-[#b8bec9]">{r.scope==='secret'?'Riservato · parti e GM':r.status==='pending'?'Pubblico alla ratifica':['rejected','withdrawn'].includes(r.status)?'Proposta privata':'Pubblico'}</span>
 </div>
 <div className="flex gap-2 items-center flex-wrap">{[r.a,r.b].map((id,i)=><React.Fragment key={id}>{!!i&&<span className="text-[#c5a059]">→</span>}<button type="button" className="text-left text-[#efd9af] hover:underline max-w-full" onClick={()=>onNavigate({type:'dynasty',id})}>{name(id)}</button></React.Fragment>)}</div>
 <p className="whitespace-pre-wrap break-words">{r.terms}</p>
 <ol className="text-xs space-y-2 border-l border-[#ad9156] pl-3">{r.events.map((ev,i)=><li key={i}>
 <time className="text-gray-400">{new Date(ev.at).toLocaleString('it-IT')}</time> · <strong>{acts190[ev.action]}</strong> · {name(ev.house)}{ev.gm?' · GM':''}{ev.reason&&<p className="whitespace-pre-wrap mt-1">{ev.reason}</p>}
 </li>)}</ol>
 {r.revealedAt&&<p className="text-xs text-[#efd49a]">Rivelato dal GM · {new Date(r.revealedAt).toLocaleString('it-IT')}</p>}
 </>
}
export function arcana111(id,list){
 return (list||[]).flatMap(p=>{
  const last=p.events?.at(-1);
  if(p.scope!=='secret'||![p.a,p.b].includes(id)||last?.house!==id)return [];
  const n=p.status==='betrayed'&&last.action==='betray'?3:p.status==='broken'&&last.action==='break'?1:0;
  return n?[{id:p.id,peer:p.a===id?p.b:p.a,n,why:last.reason}]:[];
 });
}
function Secret111({id,list,data}){
 const acts=arcana111(id,list);
 if(!acts.length)return null;
 return <section className="p-3 rounded border border-purple-300/30 bg-[#221b2b] space-y-2 break-words">
 <h4 className="font-imperial text-purple-200">Arcana Imperii · Infamia riservata +{acts.reduce((sum,a)=>sum+a.n,0)}</h4>
 {acts.some(x=>x.n===3)&&<strong className="block text-[#edd193]">Traditore dei Giuramenti · titolo riservato</strong>}
 {acts.map(a=><p className="text-xs" key={a.id}>{a.n===3?'Tradimento':'Rottura'} · {data.dynasties.find(d=>d.id===a.peer)?.name} · +{a.n} · {a.why}</p>)}
 <p className="text-xs text-gray-400">Solo gli atti accessibili a questo account. Esclusi dai totali pubblici.</p>
 </section>
}
function Reveal111({r,send}){
 const [word,type]=useState('');
 return <details className="rounded border border-amber-400/40 p-3 space-y-2">
 <summary className="cursor-pointer text-amber-200">GM · Rivela trattato segreto</summary>
 <p>Diventeranno pubblici clausole, firmatari, note e motivazioni di tutta la cronologia. Anche l’Albo sarà aggiornato. Controlla il testo sopra prima di procedere.</p>
 <input className={field160} placeholder="Digita RIVELA" value={word} onChange={ev=>type(ev.target.value)}/>
 <button className={gold160} disabled={word!=='RIVELA'} onClick={()=>{if(window.confirm('Rendere pubblico l’intero trattato? La diffusione non è reversibile.'))send('reveal',{id:r.id,version:r.version,confirm:word})}}>Pubblica l’intero trattato</button>
 </details>
}

function Card190({r,data,onNavigate,gm,mine,send}){
 const [reason,write]=useState(''),[who,sign]=useState(r.a);
 const pending=r.status==='pending',unilateral=unilateral190(r.type);
 const acting=gm?who:mine;
 const choices=pending?[...(gm||mine===r.b?['accept','reject']:[]),...(gm||mine===r.a?['withdraw']:[])]:r.status==='active'&&[r.a,r.b].includes(acting)&&(!unilateral||acting===r.a)?['break',...(gm&&!unilateral?['betray']:[])]:[];
 const name=id=>data.dynasties.find(d=>d.id===id)?.name;
 function run(op){
  const house=pending?(op==='withdraw'?r.a:r.b):acting;
  if(window.confirm(acts190[op]+' · '+types190[r.type]+'\nDinastia responsabile · '+name(house)+'\n'+(r.scope==='secret'?'Riservato alle parti e al GM.':'Accordo destinato alla pubblicazione in caso di ratifica.')+'\nConfermi?'))send(op,{id:r.id,version:r.version,acting:house,reason});
 }
 return <article className={card160}>
 <Record190 {...{r,data,onNavigate}}/>
 {gm&&r.scope==='secret'&&['active','broken','betrayed'].includes(r.status)&&<Reveal111 r={r} send={send}/>}
 {choices.length>0&&<div className="border-t border-gray-700 pt-2 space-y-2">
 {!pending&&gm&&!unilateral&&<label>Dinastia responsabile<select className={field160} value={who} onChange={ev=>sign(ev.target.value)}>{[r.a,r.b].map(id=><option key={id} value={id}>{name(id)}</option>)}</select></label>}
 {pending&&gm&&<p className="text-xs text-gray-400">Accetta o rifiuta per {name(r.b)}. Ritira per {name(r.a)}.</p>}
 <input className={field160} value={reason} onChange={ev=>write(ev.target.value)} maxLength={800} placeholder={pending?'Nota facoltativa':'Motivazione obbligatoria'}/>
 <div className="flex flex-wrap gap-2">{choices.map(op=><button type="button" key={op} disabled={!pending&&!reason.trim()} className={op==='accept'?gold160:btn160} onClick={()=>run(op)}>{{accept:'Accetta',reject:'Rifiuta',withdraw:'Ritira proposta',break:unilateral?'Termina dichiarazione':'Rompi patto',betray:'Registra tradimento'}[op]}</button>)}</div>
 </div>}
 </article>
}
function Diplomacy190({data,session,onNavigate}){
 const {list,busy,message,send}=usePacts190();
 const gm=session.role==='admin',houses=data.dynasties;
 const [chosen,pick]=useState(''),[dest,choose]=useState(''),[type,kind]=useState('peace'),[secret,hide]=useState(false),[terms,write]=useState(''),[tab,show]=useState('all'),[only,filter]=useState('');
 const acting=gm?(houses.find(d=>d.id===chosen)||houses[0])?.id:session.dynastyId;
 const others=houses.filter(d=>d.id!==acting);
 const other=(others.find(d=>d.id===dest)||others[0])?.id;
 const solo=unilateral190(type);
 const rows=(list||[]).filter(r=>!only||[r.a,r.b].includes(only));
 const groups={all:rows,pending:rows.filter(r=>r.status==='pending'),active:rows.filter(r=>r.status==='active'),past:rows.filter(r=>!['pending','active'].includes(r.status))};
 const options=arr=>arr.map(d=><option key={d.id} value={d.id}>{d.name}</option>);
 async function offer(){
  if(!window.confirm((solo?'Pubblicare la dichiarazione':'Inviare la proposta')+' a '+houses.find(d=>d.id===other)?.name+'?'))return;
  if(await send('offer',{acting,other,type,terms,scope:!solo&&secret?'secret':'public'})){write('');show('all');filter('')}
 }
 return <fieldset disabled={busy} className="space-y-4 min-w-0 text-sm">
 <div className="flex items-center flex-wrap gap-3"><h2 className="font-imperial text-xl text-[#efd49a]">Pacta et Proditio</h2><button className={btn160+' ml-auto'} onClick={()=>send()}>Aggiorna diplomazia</button></div>
 {(busy||message)&&<p role="status" className="sticky top-1 z-10 bg-[#151920] text-amber-200 p-2">{busy?'Sincronizzazione…':message}</p>}
 <div className="grid gap-4 lg:grid-cols-12 items-start">
 <div className={card160+' lg:col-span-4'}>
 <h3 className={heading160}>Cancelleria dinastica</h3>
 {acting&&other?<>
 {gm?<label>Firma per<select className={field160} value={acting} onChange={ev=>{pick(ev.target.value);choose('')}}>{options(houses)}</select></label>:<House171 data={data} id={acting}/>}
 <label>Controparte<select className={field160} value={other} onChange={ev=>choose(ev.target.value)}>{options(others)}</select></label>
 <label>Relazione<select className={field160} value={type} onChange={ev=>kind(ev.target.value)}>{Object.entries(types190).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 {!solo&&<label className="flex gap-2 items-center"><input type="checkbox" checked={secret} onChange={ev=>hide(ev.target.checked)}/>Patto segreto</label>}
 <p className="text-xs text-gray-400">{solo?'Dichiarazione pubblica immediata e unilaterale.':secret?'Visibile solo alle parti e al GM, anche dopo la rottura.':'Proposta privata. Alla ratifica apparirà nelle due Wiki pubbliche.'}</p>
 <label className="block">{solo?'Motivazione':'Clausole'}<textarea rows={5} maxLength={3000} className={field160} value={terms} onChange={ev=>write(ev.target.value)}/></label>
 <button className={gold160} disabled={!terms.trim()||!list} onClick={offer}>{solo?'Pubblica dichiarazione':'Invia proposta'}</button>
 </>:<p>Servono due dinastie e una firma autorizzata.</p>}
 <p className="text-xs text-gray-400">Gli accordi hanno valore narrativo. Movimenti, sensori e ingaggi seguono le regole della campagna. Il GM può attestare un tradimento.</p>
 </div>
 <div className="min-w-0 space-y-3 lg:col-span-8">
 <select aria-label="Filtra per dinastia" className={field160} value={only} onChange={ev=>filter(ev.target.value)}><option value="">Tutte le dinastie</option>{options(houses)}</select>
 <div className="flex flex-wrap gap-2">{Object.entries({all:'Tutti',pending:'Proposte',active:'In vigore',past:'Archivio'}).map(([k,v])=><button key={k} className={tab===k?gold160:btn160} onClick={()=>show(k)}>{v} · {groups[k].length}</button>)}</div>
 {list&&!groups[tab].length&&<p className={card160}>Nessun atto visibile con questi filtri.</p>}
 {groups[tab].map(r=><Card190 key={r.version} {...{r,data,onNavigate,gm,send}} mine={session.dynastyId}/>)}
 </div></div></fieldset>
}
export function side190(b,d){
 const r=b.resolution;
 if(Array.isArray(r?.sideA)||Array.isArray(r?.sideB))return r.sideA?.includes(d.id)?'A':r.sideB?.includes(d.id)?'B':null;
 const exact=v=>typeof v==='string'&&v.split(' + ').some(s=>s.trim().toLowerCase()===d.name.trim().toLowerCase());
 return exact(b.belligerentA)?'A':exact(b.belligerentB)?'B':null;
}
const axes110={glory:'Gloria',influence:'Influenza',domain:'Dominio',infamy:'Infamia'};
const colors110={glory:'#f1cf85',influence:'#8dd8cb',domain:'#a8c9ef',infamy:'#fa9992'};
const weight110={peace:1,neutral:1,passage:1,intel:2,joint:2,alliance:3};
export function renown110(data,d,pacts,awards){
 const score={glory:0,influence:0,domain:0,infamy:0},lines=[];
 const add=(axis,value,what,link)=>{score[axis]+=value;lines.push({axis,value,what,link})};
 const name=id=>data.dynasties.find(x=>x.id===id)?.name||id;
 let wins=0,losses=0,draws=0,unrated=0,decisive=0,defense=0,cordon=0,mega=0,full=0,sectors=0,ferrum=0,treason=0;
 const defeated=new Set(),partners=new Map();
 for(const b of data.battles){
  const side=side190(b,d);
  if(!side)continue;
  const r=b.resolution,code=r?.outcomeKey,link={type:'battle',id:b.id};
  if(code==='draw'){draws++;add('glory',1,b.title+' · pareggio',link);continue}
  if(!/^(decisive|marginal)_[ab]$/.test(code)){unrated++;continue}
  if(!code.endsWith(side.toLowerCase())){losses++;continue}
  wins++;
  const major=code.startsWith('decisive');
  if(major){
   decisive++;
   if(side==='B')defense++;
   const opponents=side==='A'?r.sideB:r.sideA;
   if(Array.isArray(opponents))opponents.filter(x=>x&&x!==d.id).forEach(x=>defeated.add(x));
  }
  if((r.sideA?.length||0)+(r.sideB?.length||0)>2)mega++;
  if(b.nodeId==='cordone-gholem'||/cordone.*gholem/i.test(data.nodes.find(n=>n.id===b.nodeId)?.name||''))cordon++;
  add('glory',major?3:2,b.title+(major?' · decisiva':' · marginale'),link);
 }
 for(const n of data.nodes){
  const count=n.subUnits?.filter(u=>u.controllerId===d.id).length||0;
  if(!count)continue;
  const control=count===n.subUnits.length;
  sectors+=count;
  if(control){
   full++;
   if(n.id==='hulk-ferrum-maledictum'||/ferrum maledictum/i.test(n.name))ferrum++;
  }
  add('domain',count+(control?2:0),n.name+' · '+count+'/'+n.subUnits.length+' settori'+(control?' · controllo totale':''),{type:'node',id:n.id});
 }
 for(const p of pacts){
  if(p.scope!=='public'||![p.a,p.b].includes(d.id)||!Object.hasOwn(weight110,p.type))continue;
  const peer=p.a===d.id?p.b:p.a;
  if(p.status==='active'&&weight110[p.type]>(weight110[partners.get(peer)]||0))partners.set(peer,p.type);
  const event=p.events?.at(-1);
  if(event?.house!==d.id)continue;
  if(p.status==='betrayed'&&event.action==='betray'){treason++;add('infamy',3,'Tradimento · '+name(peer))}
  if(p.status==='broken'&&event.action==='break')add('infamy',1,'Rottura · '+name(peer));
 }
 for(const [peer,type] of partners)add('influence',weight110[type],types190[type]+' · '+name(peer),{type:'dynasty',id:peer});
 const orders=awards.filter(x=>x.house===d.id&&(!x.battle||data.battles.some(b=>b.id===x.battle)));
 for(const x of orders)if(!x.revoked)add(x.category,x.points,x.title+' · decreto GM',x.battle?{type:'battle',id:x.battle}:null);
 const loyal=d.affiliation==='Lealista';
 const catalog=[
 ['Battesimo del fuoco','Prima vittoria',wins,1,'Recuperare il vessillo del primo avversario sconfitto.'],
 ['Spezzatore di Dinastie','Dinastie diverse battute con vittoria decisiva',defeated.size,3,'Sopravvivere a una spedizione punitiva dei rivali sconfitti.'],
 ['Flagello delle Gholem-ships','Vittorie al Cordone delle Gholem-ships',cordon,2,'Estrarre il nucleo di rotta da una nave cacciatrice alla deriva.'],
 ['Conquistatore del Ferrum Maledictum','Controllo integrale attuale del Ferrum Maledictum',ferrum,1,'Tenere il ponte di comando mentre una squadra riattiva i motori del relitto.'],
 ['Custode delle Rotte Proibite','Nodi interamente controllati',full,3,'Scortare un convoglio attraverso il confine più esposto.'],
 ['Araldo della Concordia','Dinastie con un accordo pubblico in vigore',partners.size,3,'Proteggere il luogo di un conclave da un’incursione.'],
 ['Signore delle Flotte Riunite','Megabattle vinte',mega,2,'Coordinare uno sbarco su due teste di ponte.'],
 ['Traditore dei Giuramenti','Tradimenti pubblici attestati dal GM',treason,1,'Sottrarre agli antichi alleati il registro dei giuramenti.'],
 ['Ultimo Scudo di Terra','Dinastia lealista con due vittorie decisive sul lato B',loyal?defense:0,2,'Difendere il faro astropatico che conserva le coordinate per Terra.'],
 ['Fama immortale','Punti Gloria',score.glory,15,'Recuperare le spoglie di un comandante prima che cada la cittadella.']
 ].map(([title,rule,value,goal,mission])=>({title,rule,value,goal,mission,earned:value>=goal}));
 return {d,score,lines,orders,catalog,titles:catalog.filter(t=>t.earned),wins,losses,draws,unrated,decisive,full,sectors};
}
function useAwards110(){
 const [items,set]=useState(null),[busy,wait]=useState(false),[error,tell]=useState('');
 const seq=useRef(0),working=useRef(false);
 async function send(op='read',p={}){
  if(working.current)return;
  working.current=op!=='read';
  const n=++seq.current;
  if(working.current)wait(true);
  try{
   if(!supabase){set([]);return}
   const r=await supabase.rpc('rw_gloria110',{op,p});
   if(n!==seq.current)return;
   if(r.error)throw r.error;
   set(r.data);tell('');return true;
  }catch(e){if(n===seq.current){tell(e.code==='PGRST202'?'Installa lo script SQL 1.10.0.':e.message||'Errore di sincronizzazione');if(op==='read')set(null)}}
  finally{if(n===seq.current){working.current=false;wait(false)}}
 }
 useEffect(()=>{
  send();
  const refresh=()=>{if(!document.hidden)send()};
  const id=setInterval(refresh,45000);document.addEventListener('visibilitychange',refresh);
  return ()=>{seq.current++;clearInterval(id);document.removeEventListener('visibilitychange',refresh)};
 },[]);
 return {items,busy,error,send};
}
function Numbers110({row}){
 return <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{Object.entries(axes110).map(([k,label])=><div key={k} className="bg-[#0d1118] border-t-2 rounded p-2" style={{borderColor:colors110[k]}}>
 <span className="text-xs text-gray-300">{label}</span><strong className="block font-imperial text-2xl" style={{color:colors110[k]}}>{row.score[k]}</strong></div>)}</div>
}
function Titles110({row,onNavigate,gm=false,aw}){
 const [revoking,pick]=useState(''),[why,write]=useState('');
 return <>
 <Numbers110 row={row}/>
 <p className="text-xs text-gray-300">Vittorie {row.wins} · Pareggi {row.draws} · Sconfitte {row.losses} · Nodi controllati {row.full} · Settori {row.sectors}</p>
 {row.unrated>0&&<p className="text-xs text-amber-200">Scontri esclusi per esito non strutturato · {row.unrated}</p>}
 <div className="space-y-2">{row.titles.map(t=><details key={t.title} className="rounded border border-[#c5a059]/30 p-2 bg-[#241f16]">
 <summary className="cursor-pointer font-imperial text-[#efd49a]">✦ {t.title}</summary>
 <p className="mt-2 text-xs">{t.rule} · {t.value}/{t.goal}</p>
 <p className="text-xs mt-1 text-[#ebcf94]">Spunto di missione · {t.mission}</p></details>)}
 {!row.titles.length&&<p className="text-gray-400 text-xs">Nessun titolo automatico conseguito.</p>}</div>
 {row.orders.map(x=><div key={x.id} className="p-3 bg-[#10141b] space-y-2 rounded border border-gray-700">
 <strong style={{color:colors110[x.category]}}>{x.title} · {x.revoked?'Revocato':'+'+x.points+' '+axes110[x.category]}</strong>
 <p className="text-xs whitespace-pre-wrap">Decreto GM · {new Date(x.at).toLocaleDateString('it-IT')} · {x.reason}</p>
 {x.battle&&<button className="text-xs underline" onClick={()=>onNavigate({type:'battle',id:x.battle})}>Apri battaglia</button>}
 {x.revoked?<p className="text-xs">Revoca del {new Date(x.revoked).toLocaleDateString('it-IT')} · {x.revocation}</p>:gm&&<div>
 {revoking===x.id?<><input className={field160} placeholder="Motivo pubblico della revoca" maxLength={600} value={why} onChange={ev=>write(ev.target.value)}/>
 <button className={btn160} disabled={!why.trim()||aw.busy} onClick={async()=>{if(window.confirm('Revocare «'+x.title+'»?')&&await aw.send('revoke',{id:x.id,reason:why}))pick('')}}>Conferma revoca</button>
 <button className={btn160} onClick={()=>pick('')}>Annulla</button></>:<button className={btn160} onClick={()=>{pick(x.id);write('')}}>Revoca decreto</button>}</div>}
 </div>)}
 <details><summary className="cursor-pointer text-[#efd49a]">Come si formano i punteggi</summary>
 {row.lines.map(({axis,value,what,link},i)=><div className="border-t border-gray-700 py-2 text-xs" key={i}><strong style={{color:colors110[axis]}}>+{value} {axes110[axis]}</strong> · {link?<button className="text-left underline" onClick={()=>onNavigate(link)}>{what}</button>:what}</div>)}
 {!row.lines.length&&<p>Nessun punteggio registrato.</p>}</details>
 <details><summary className="cursor-pointer text-[#efd49a]">Requisiti dei titoli · {row.titles.length}/{row.catalog.length}</summary>
 {row.catalog.map(t=><div className="border-t border-gray-700 py-2 text-xs" key={t.title}><strong className={t.earned?'text-teal-200':'text-gray-200'}>{t.earned?'✦ ':''}{t.title}</strong> · {t.value}/{t.goal}<p>{t.rule}</p></div>)}</details>
 </>
}
function Wiki110({data,dynasty,list,onNavigate}){
 const aw=useAwards110();
 if(!supabase)return null;
 return <details className={card160}><summary className="cursor-pointer text-[#efd49a]">Gloria, titoli e infamie</summary>
 <Secret111 id={dynasty.id} list={list} data={data}/>
 {aw.items&&list?<Titles110 row={renown110(data,dynasty,list,aw.items)} onNavigate={onNavigate}/>:<p>{aw.error||'In attesa di diplomazia e decreti.'}</p>}</details>
}
function Edict110({data,row,aw}){
 const [category,kind]=useState('glory'),[title,label]=useState(''),[reason,write]=useState(''),[points,score]=useState(1),[battle,link]=useState('');
 const eligible=data.battles.filter(b=>[b.resolution?.sideA,b.resolution?.sideB].some(a=>Array.isArray(a)&&a.includes(row.d.id)));
 async function grant(){
  if(!window.confirm('Pubblicare «'+title+'» per '+row.d.name+'?\n+'+points+' '+axes110[category]+' · '+reason))return;
  if(await aw.send('grant',{title,category,points,battle,reason,house:row.d.id})){label('');write('');link('')}
 }
 return <details className="p-3 rounded border border-[#c5a059]/40 space-y-2">
 <summary className="cursor-pointer text-[#efd49a]">GM · Conferisci un riconoscimento</summary>
 <fieldset disabled={aw.busy} className="space-y-2 min-w-0">
 <p className="text-xs text-gray-300">Decreto pubblico per {row.d.name}. Zero punti assegna solo il titolo. Evita riferimenti ad accordi segreti.</p>
 <div className="grid grid-cols-2 gap-2">
 <label>Tipo<select className={field160} value={category} onChange={e=>kind(e.target.value)}><option value="glory">Onorificenza</option><option value="infamy">Infamia</option></select></label>
 <label>Punti<select className={field160} value={points} onChange={e=>score(+e.target.value)}>{[0,1,2,3,4,5].map(x=><option key={x}>{x}</option>)}</select></label></div>
 <input className={field160} placeholder="Titolo del decreto" maxLength={90} value={title} onChange={e=>label(e.target.value)}/>
 <select aria-label="Battaglia collegata" className={field160} value={battle} onChange={e=>link(e.target.value)}><option value="">Decreto indipendente</option>{eligible.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</select>
 {battle&&<p className="text-xs">Annullando lo scontro decade anche il decreto.</p>}
 <textarea className={field160} placeholder="Motivazione pubblica" value={reason} onChange={e=>write(e.target.value)} maxLength={600}/>
 <button disabled={!title.trim()||!reason.trim()} className={gold160} onClick={grant}>Pubblica decreto</button>
 </fieldset></details>
}
function Roll110({data,gm,onNavigate}){
 const dip=usePacts190(),aw=useAwards110();
 const [chosen,pick]=useState(''),[sort,order]=useState('name');
 const rows=useMemo(()=>!dip.list||!aw.items?[]:data.dynasties.map(d=>renown110(data,d,dip.list,aw.items)).sort((a,b)=>(sort==='name'?0:b.score[sort]-a.score[sort])||a.d.name.localeCompare(b.d.name,'it')),[data,dip.list,aw.items,sort]);
 const row=rows.find(x=>x.d.id===chosen)||rows[0];
 return <section className="space-y-4 text-sm">
 <div className="flex items-center flex-wrap gap-3"><h2 className="font-imperial text-xl text-[#efd49a]">Gloria et Infamia</h2>
 <button className={btn160+' ml-auto'} disabled={aw.busy||dip.busy} onClick={()=>{dip.send();aw.send()}}>Aggiorna albo</button></div>
 <details className={card160}><summary className="cursor-pointer text-[#efd49a]">Criteri di attribuzione e glossario</summary>
 <p>Gloria · 3 punti per vittoria decisiva, 2 per marginale, 1 per pareggio. Ogni casata dello stesso lato riceve lo stesso punteggio.</p>
 <p>Influenza · Per ogni controparte conta il patto pubblico attivo più forte. Alleanza 3, cooperazione o intelligence 2, neutralità, transito o non aggressione 1.</p>
 <p>Dominio · 1 per settore e 2 aggiuntivi per ogni nodo interamente controllato.</p>
 <p>Infamia · 1 per rottura, 3 per tradimento. Conta solo la dinastia responsabile di un patto pubblico. Guerra aperta e rivalità sono dichiarazioni e non danno punti.</p>
 <p>Decreti · Da 0 a 5 punti di Gloria o Infamia. I titoli automatici seguono i requisiti attuali. Le missioni sono spunti narrativi facoltativi. Nessun bonus militare.</p></details>
 {(aw.error||dip.message)&&<p role="alert" className="text-amber-200">{aw.error||dip.message}</p>}
 {!row?<p>{!data.dynasties.length?'Nessuna dinastia registrata.':aw.error||dip.message?'Dati incompleti. Riprova dopo l’aggiornamento.':'Lettura del registro…'}</p>:
 <div className="grid lg:grid-cols-2 gap-4 items-start">
 <div className={card160}>
 <h3 className={heading160}>Albo delle dinastie</h3>
 <label>Ordina per<select className={field160} value={sort} onChange={ev=>order(ev.target.value)}><option value="name">Nome</option>{Object.entries(axes110).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 {rows.map(x=><button type="button" aria-pressed={x===row} key={x.d.id} onClick={()=>pick(x.d.id)} className={'text-left w-full space-y-2 p-3 border rounded '+(x===row?'border-[#dfb96d] bg-[#26221b]':'border-gray-700 bg-[#10151c] hover:border-[#c5a059]')}>
 <House171 data={data} id={x.d.id}/><span className="grid grid-cols-2 sm:grid-cols-4 gap-1">{Object.entries(axes110).map(([k,v])=><span className="text-xs" key={k} style={{color:colors110[k]}}>{v} <b>{x.score[k]}</b></span>)}</span></button>)}
 </div>
 <div className={card160} key={row.d.id}><House171 id={row.d.id} data={data}/>
 <button className="underline text-[#efd49a]" onClick={()=>onNavigate({type:'dynasty',id:row.d.id})}>Apri Wiki dinastica</button>
 {gm&&<Edict110 {...{row,data,aw}}/>}
 <Secret111 id={row.d.id} list={dip.list} data={data}/>
 <Titles110 {...{row,onNavigate,gm,aw}}/>
 </div></div>}
 </section>
}

function Wiki190({dynasty,data,onNavigate}){
 const {list,busy,message,send}=usePacts190();
 const pacts=(list||[]).filter(r=>[r.a,r.b].includes(dynasty.id)&&['active','broken','betrayed'].includes(r.status));
 const battles=data.battles.filter(b=>side190(b,dynasty));
 const sites=data.nodes.filter(n=>n.subUnits?.some(u=>u.controllerId===dynasty.id));
 return <div className="space-y-2 my-4 text-sm">
 <Wiki110 {...{data,dynasty,list,onNavigate}}/>
 <details className={card160}><summary className="cursor-pointer text-[#efd49a]">Presidi territoriali · {sites.length}</summary>
 {sites.map(n=><div key={n.id}><button className="underline" onClick={()=>onNavigate({type:'node',id:n.id})}>{n.name}</button> · {n.subUnits.filter(u=>u.controllerId===dynasty.id).map(u=>u.name).join(', ')}</div>)}
 {!sites.length&&<p>Nessun presidio.</p>}</details>
 <details className={card160}><summary className="cursor-pointer text-[#efd49a]">Relazioni diplomatiche e giuramenti · {list?pacts.length:'—'}</summary>
 <button className={btn160} disabled={busy} onClick={()=>send()}>Aggiorna relazioni</button>
 {message&&<p>{message}</p>}{list&&!pacts.length&&<p>Nessun trattato o dichiarazione visibile.</p>}
 {pacts.map(r=><article key={r.id} className="border-t border-gray-700 pt-3 space-y-2"><Record190 {...{r,data,onNavigate}}/></article>)}</details>
 <details className={card160}><summary className="cursor-pointer text-[#efd49a]">Campagne e battaglie · {battles.length}</summary>
 {battles.map(b=>{
 const side=side190(b,dynasty),code=b.resolution?.outcomeKey;
 return <div key={b.id} className="border-t border-gray-700 py-2"><button className="text-[#efd49a] underline text-left" onClick={()=>onNavigate({type:'battle',id:b.id})}>{b.title}</button>
 <p className="text-xs mt-1">{b.date} · Lato {side} · {code==='draw'?'Pareggio':/^(decisive|marginal)_[ab]$/.test(code)?(code.endsWith(side.toLowerCase())?'Vittoria':'Sconfitta')+(code.startsWith('decisive')?' decisiva':' marginale'):b.outcome}</p>
 <p className="text-xs text-gray-400">{b.belligerentA} contro {b.belligerentB}</p></div>
 })}{!battles.length&&<p>Nessuna battaglia registrata.</p>}</details>
 </div>
}

function WikiSection({
  data,
  setData,
  role,
  session,
  isLoggedIn,
  selectedDynastyId,
  setSelectedDynastyId,
  allEntities,
  onNavigate,
  onOpenDynastyWizard,
  onOpenSubfactionModal,
  onOpenCharModal,
  onDeleteDynasty,
  showToast
}) {
  const dynasty = data.dynasties.find((d) => d.id === selectedDynastyId) || data.dynasties[0];
  const canEditDynasty = role === 'admin' || (role === 'player' && session?.dynastyId === dynasty?.id);
  const dynastyEntries = dynasty ? data.characters.filter((c) => c.dynastyId === dynasty.id) : [];
  const dynastyCharacters = dynastyEntries.filter((c) => (c.kind || 'character') === 'character');
  const dynastyUnits = dynastyEntries.filter((c) => c.kind === 'unit');
  const detailRef = useRef(null);

  const [isEditingWiki, setIsEditingWiki] = useState(false);
  const [editForm, setEditForm] = useState(null);

  useEffect(() => {
    setIsEditingWiki(false);
    setEditForm(null);
  }, [dynasty?.id]);

  const startEditingDynasty = () => {
    if (!dynasty) return;
    setEditForm({
      name: dynasty.name || '',
      primus: dynasty.primus || '',
      affiliation: dynasty.affiliation || 'Lealista',
      origin: dynasty.origin || '',
      flagship: dynasty.flagship || '',
      motto: dynasty.motto || '',
      heraldry: dynasty.heraldry || '',
      overview: dynasty.overview || '',
      subfactions: dynasty.subfactions.map(sf=>({...sf})),
      sections: JSON.parse(JSON.stringify(dynasty.sections || []))
    });
    setIsEditingWiki(true);
  };

  const saveDynastyEdits = (e) => {
    e.preventDefault();
    if (!dynasty || !editForm || !editForm.name.trim()) return;
    setData((prev) => ({
      ...prev,
      dynasties: prev.dynasties.map((d) =>
        d.id === dynasty.id
          ? {
              ...d,
              name: editForm.name.trim(),
              primus: editForm.primus.trim() || d.primus,
              affiliation: editForm.affiliation,
              origin: editForm.origin.trim(),
              flagship: editForm.flagship.trim(),
              motto: editForm.motto.trim(),
              heraldry: editForm.heraldry.trim(),
              overview: editForm.overview,
              subfactions: editForm.subfactions,
              sections: editForm.sections.filter((s) => s.title.trim() || s.content.trim())
            }
          : d
      )
    }));
    setIsEditingWiki(false);
    setEditForm(null);
    showToast(`Scheda Wiki di "${editForm.name.trim()}" aggiornata.`);
  };

  const handleDeleteCurrentDynasty = () => {
    if (role !== 'admin' || !dynasty) return;
    if(!window.confirm('Eliminare la dinastia, rimuovere i suoi effettivi, ritirare i suoi atti diplomatici dalle Wiki e liberare i territori?'))return;
    const targetId = dynasty.id;
    setData((prev) => ({
      ...prev,
      dynasties: prev.dynasties.filter((d) => d.id !== targetId),
      nodes:prev.nodes.map(n=>({...n,subUnits:n.subUnits.map(s=>s.controllerId===targetId?{...s,controllerId:'neutral',note:''}:s)})),
      voxDispatches:prev.voxDispatches.map(v=>v.dynastyId===targetId?{...v,dynastyId:null}:v),
      battles:prev.battles.map(b=>({...b,characterIds:b.characterIds.filter(id=>!prev.characters.some(c=>c.id===id&&c.dynastyId===targetId))})),
      characters: prev.characters.filter((c) => c.dynastyId !== targetId)
    }));
    onDeleteDynasty?.(targetId);
    showToast(`Dinastia "${dynasty.name}" rimossa dall'archivio.`, 'info');
  };

  const handleSelectDynasty = (id) => {
    setSelectedDynastyId(id);
    if (window.innerWidth < 1024 && detailRef.current) detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleUploadDynastyImage = async (field, e) => {
    const file = e.target.files?.[0];
    if (!file || !dynasty) return;
    let result; try{result=await uploadImageSmart(file, `dynasties/${dynasty.id}`);}catch(err){showToast(err.message,'error');return} const {url,storedInCloud}=result;
    setData((prev) => ({
      ...prev,
      dynasties: prev.dynasties.map((d) => (d.id === dynasty.id ? { ...d, [field]: url } : d))
    }));
    showToast(`${field === 'groupPhotoUrl' ? 'Foto di gruppo' : 'Stendardo'} aggiornato${storedInCloud ? ' su Supabase Storage' : ' (locale)'}.`);
  };

  if (!data.dynasties.length) {
    return (
      <div className="bg-[#161920] border border-[#C5A059]/30 rounded-lg p-8 text-center space-y-4">
        <HeraldryEmblemSVG emblemId="rogue_trader" color="#C5A059" className="w-14 h-14 mx-auto" />
        <h2 className="font-imperial text-xl text-[#E6C987]">Archivio Dinastie Privo di Registrazioni</h2>
        <p className="text-xs sm:text-sm text-[#9CA3AF] max-w-lg mx-auto">La campagna è stata avviata con la sola mappa base della Coronid Prohibition Zone. Registra la prima Dinastia di Rogue Trader dal Wizard!</p>
        {isLoggedIn && (role==="admin"||!session?.dynastyId) && (
          <button type="button" onClick={onOpenDynastyWizard} className="px-4 py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold inline-flex items-center gap-1.5"><Plus className="w-4 h-4" />Registra Prima Dinastia</button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">Dinastie ({data.dynasties.length})</h2>
          {isLoggedIn && (role==="admin"||!session?.dynastyId) && (<button type="button" onClick={onOpenDynastyWizard} className="px-2.5 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Nuova</button>)}
        </div>
        <div className="space-y-2 max-h-[220px] lg:max-h-none overflow-y-auto pr-1">
          {data.dynasties.map((d) => {
            const active = d.id === dynasty?.id;
            return (
              <button key={d.id} type="button" onClick={() => handleSelectDynasty(d.id)} className={`w-full text-left p-3 rounded-lg border transition-all flex items-center gap-2.5 ${active ? 'bg-[#1D212B] border-[#C5A059] shadow-md' : 'bg-[#14171E] border-[#C5A059]/20 hover:border-[#C5A059]/50'}`}>
                <HeraldryEmblemSVG emblemId={d.emblemId} color={d.color} className="w-8 h-8 shrink-0" />
                <div className="min-w-0">
                  <div className="font-imperial text-sm text-[#F3DFB1] font-semibold truncate">{d.name}</div>
                  <div className="text-[11px] text-[#9CA3AF] truncate">{d.primus}</div>
                  <span className="font-mono-imp text-[9px] uppercase text-[#C5A059]">{d.affiliation}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {dynasty && (
        <div ref={detailRef} className="lg:col-span-9 bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-7">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-8 space-y-6">
              <div className="border-b border-[#C5A059]/30 pb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono-imp text-[10px] text-[#C5A059] uppercase tracking-widest">ARCHIVIO DINASTICO · {dynasty.affiliation}</span>
                  <h2 className="font-imperial text-2xl sm:text-3xl font-bold text-[#F3DFB1] mt-1">{dynasty.name}</h2>
                  {dynasty.motto && <p className="font-imperial italic text-sm text-[#C5A059] mt-1">«{dynasty.motto}»</p>}
                </div>
                <div className="flex items-center gap-2">
                  {canEditDynasty && !isEditingWiki && (
                    <button type="button" onClick={startEditingDynasty} className="px-2.5 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987] inline-flex items-center gap-1">
                      <Edit3 className="w-3.5 h-3.5" />Modifica Wiki
                    </button>
                  )}
                  {role === 'admin' && (
                    <button type="button" onClick={handleDeleteCurrentDynasty} className="p-2 rounded bg-[#1C2028] hover:bg-[#8A1C1C]/35 border border-[#C5A059]/30 text-[#9CA3AF] hover:text-red-200" title="Elimina dinastia">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {canEditDynasty && isEditingWiki && editForm ? (
                <form onSubmit={saveDynastyEdits} className="p-4 rounded-lg bg-[#101318] border border-[#C5A059]/45 space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input required value={editForm.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} placeholder="Nome Dinastia" className="bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                    <input value={editForm.primus} onChange={(e) => setEditForm((p) => ({ ...p, primus: e.target.value }))} placeholder="Primus" className="bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                    <select value={editForm.affiliation} onChange={(e) => setEditForm((p) => ({ ...p, affiliation: e.target.value }))} className="bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"><option value="Lealista">Lealista</option><option value="Traditore">Traditore</option><option value="Neutrale">Neutrale</option></select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input value={editForm.origin} onChange={(e) => setEditForm((p) => ({ ...p, origin: e.target.value }))} placeholder="Origine" className="bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                    <input value={editForm.flagship} onChange={(e) => setEditForm((p) => ({ ...p, flagship: e.target.value }))} placeholder="Ammiraglia" className="bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                    <input value={editForm.motto} onChange={(e) => setEditForm((p) => ({ ...p, motto: e.target.value }))} placeholder="Motto" className="bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                  </div>
                  <details>
                    <summary className="cursor-pointer text-[#E6C987]">Categorie ed emblemi delle sottofazioni</summary>
                    {editForm.subfactions.map(sf=>{
                      const change=patch=>setEditForm(prev=>({...prev,subfactions:prev.subfactions.map(x=>x.id===sf.id?{...x,...patch}:x)}));
                      return <div className="grid gap-2 my-3" key={sf.id}>
                        <span>{sf.name}</span>
                        <select aria-label={'Categoria '+sf.name} className="min-w-0 p-2 bg-[#101318]" value={sf.category} onChange={e=>change({category:e.target.value})}>
                          {[...new Set([sf.category,...SUBFACTION_CATEGORIES])].map(cat=><option key={cat}>{cat}</option>)}
                        </select>
                        <select aria-label={'Emblema '+sf.name} className="min-w-0 p-2 bg-[#101318]" value={sf.emblemId} onChange={e=>change({emblemId:e.target.value})}>
                          {EMBLEM_LIBRARY.map(em=><option key={em.id} value={em.id}>{em.label}</option>)}
                        </select>
                      </div>
                    })}
                  </details>
                  <input value={editForm.heraldry} onChange={(e) => setEditForm((p) => ({ ...p, heraldry: e.target.value }))} placeholder="Descrizione araldica" className="w-full bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                  <div>
                    <label className="block text-[#C5A059] mb-1">Panoramica</label>
                    <textarea rows={3} value={editForm.overview} onChange={(e) => setEditForm((p) => ({ ...p, overview: e.target.value }))} className="w-full bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between"><span className="text-[#E6C987] font-semibold">Sezioni Wiki</span><button type="button" onClick={() => setEditForm((p) => ({ ...p, sections: [...p.sections, { title: 'Nuova Sezione', content: '' }] }))} className="text-[11px] text-[#C5A059] hover:underline">+ Aggiungi Sezione</button></div>
                    {editForm.sections.map((sec, idx) => (
                      <div key={idx} className="space-y-1 p-2 rounded bg-[#161920] border border-[#C5A059]/20">
                        <div className="flex gap-1.5">
                          <input value={sec.title} onChange={(e) => setEditForm((p) => ({ ...p, sections: p.sections.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)) }))} className="flex-1 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6C987]" />
                          <button type="button" onClick={() => setEditForm((p) => ({ ...p, sections: p.sections.filter((_, i) => i !== idx) }))} className="px-2 text-red-300">×</button>
                        </div>
                        <textarea rows={3} value={sec.content} onChange={(e) => setEditForm((p) => ({ ...p, sections: p.sections.map((x, i) => (i === idx ? { ...x, content: e.target.value } : x)) }))} className="w-full bg-[#0F1115] border border-[#C5A059]/20 rounded px-2 py-1 text-[#D1C9BA]" />
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="px-4 py-2 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold">Salva Modifiche Wiki</button>
                    <button type="button" onClick={() => { setIsEditingWiki(false); setEditForm(null); }} className="px-3 py-2 rounded bg-[#1C2028] border border-[#C5A059]/30 text-[#9CA3AF]">Annulla</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="text-sm text-[#D8D1C4] leading-relaxed"><WikiText text={dynasty.overview} entities={allEntities} onNavigate={onNavigate} /></div>
                  <Wiki190 key={JSON.stringify([session?.userId,role,session?.dynastyId,dynasty.id])} {...{dynasty,data,onNavigate}}/>
                  <Chronicle key={dynasty.id} sections={dynasty.sections||[]} entities={allEntities} onNavigate={onNavigate}/>
                </>
              )}

              <div className="space-y-2.5 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-imperial text-base text-[#E6C987]">Foto di Gruppo — Stato Maggiore</h3>
                  {canEditDynasty && (
                    <label className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987] flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{dynasty.groupPhotoUrl ? 'Sostituisci Foto' : 'Carica Foto di Gruppo'}</span>
                      <input type="file" accept="image/*" onChange={(e) => handleUploadDynastyImage('groupPhotoUrl', e)} className="hidden" />
                    </label>
                  )}
                </div>
                {dynasty.groupPhotoUrl ? <img src={dynasty.groupPhotoUrl} alt={`Stato Maggiore ${dynasty.name}`} className="w-full max-h-72 object-cover rounded-lg border border-[#C5A059]/30" /> : <p className="text-xs text-[#6B7280] italic">Nessuna foto di gruppo ancora caricata.</p>}
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A059]/20 pb-1.5">
                  <h3 className="font-imperial text-base text-[#E6C987]">Forze e Sottofazioni Aggregate ({dynasty.subfactions.length})</h3>
                  {canEditDynasty && (<button type="button" onClick={onOpenSubfactionModal} className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987] flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Aggrega Sottofazione</button>)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dynasty.subfactions.map((sf) => (
                    <div key={sf.id} className="p-3 rounded-lg bg-[#101318] border border-[#C5A059]/25 flex items-start gap-3">
                      <HeraldryEmblemSVG emblemId={sf.emblemId || suggestEmblemId(sf.category || sf.name)} color={sf.color || dynasty.color} className="w-9 h-9 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#F3DFB1]">{sf.name}</div>
                        <div className="font-mono-imp text-[10px] text-[#C5A059]">{sf.category}</div>
                        {sf.notes && <p className="text-xs text-[#9CA3AF] mt-1">{sf.notes}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A059]/20 pb-1.5">
                  <h3 className="font-imperial text-base text-[#E6C987]">Personaggi e Corte Dinastica ({dynastyCharacters.length})</h3>
                  {canEditDynasty && (<button type="button" onClick={() => onOpenCharModal('character')} className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987] flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Nuovo Personaggio</button>)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dynastyCharacters.map((c) => (
                    <button key={c.id} type="button" onClick={() => onNavigate({ type: 'character', id: c.id })} className="text-left p-3 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/20 flex items-center justify-between gap-2">
                      <div className="min-w-0"><div className="text-xs font-semibold text-[#E6C987] truncate">{c.name}</div><div className="text-[11px] text-[#9CA3AF] truncate">{c.role}</div></div>
                      <StatusBadge status={c.status} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A059]/20 pb-1.5">
                  <h3 className="font-imperial text-base text-[#E6C987]">Unità e Formazioni Nominative ({dynastyUnits.length})</h3>
                  {canEditDynasty && (<button type="button" onClick={() => onOpenCharModal('unit')} className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987] flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Nuova Unità</button>)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dynastyUnits.map((u) => (
                    <button key={u.id} type="button" onClick={() => onNavigate({ type: 'character', id: u.id })} className="text-left p-3 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/20 flex items-center justify-between gap-2">
                      <div className="min-w-0"><div className="text-xs font-semibold text-[#E6C987] truncate">{u.name}</div><div className="text-[11px] text-[#9CA3AF] truncate">{u.role}</div></div>
                      <StatusBadge status={u.status} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <aside className="xl:col-span-4">
              <div className="bg-[#101318] border border-[#C5A059]/40 rounded-lg overflow-hidden">
                <div className="bg-[#1C2028] px-4 py-2.5 border-b border-[#C5A059]/30 text-center">
                  <div className="font-imperial text-sm font-bold text-[#F3DFB1] uppercase tracking-wider">{dynasty.name}</div>
                </div>
                <div className="p-4 flex flex-col items-center text-center border-b border-[#C5A059]/20 bg-[#0B0D11]">
                  {dynasty.bannerUrl ? <img src={dynasty.bannerUrl} alt={`Stendardo ${dynasty.name}`} className="w-28 h-28 object-contain rounded border border-[#C5A059]/30 mb-2" /> : <HeraldryEmblemSVG emblemId={dynasty.emblemId} color={dynasty.color} className="w-20 h-20 mb-2" />}
                  <p className="text-[11px] text-[#9CA3AF] italic px-2">{dynasty.heraldry}</p>
                  {canEditDynasty && (
                    <label className="mt-2 px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/30 text-[11px] text-[#E6C987] cursor-pointer inline-flex items-center gap-1">
                      <Upload className="w-3 h-3" />
                      {dynasty.bannerUrl ? 'Cambia Stendardo' : 'Carica Stendardo'}
                      <input type="file" accept="image/*" onChange={(e) => handleUploadDynastyImage('bannerUrl', e)} className="hidden" />
                    </label>
                  )}
                </div>
                <dl className="divide-y divide-[#C5A059]/15 text-xs">
                  <div className="px-4 py-2.5 grid grid-cols-3 gap-2"><dt className="text-[#C5A059] font-medium">Primus</dt><dd className="col-span-2 text-[#E6E0D4]">{dynasty.primus}</dd></div>
                  <div className="px-4 py-2.5 grid grid-cols-3 gap-2"><dt className="text-[#C5A059] font-medium">Affiliazione</dt><dd className="col-span-2 text-[#E6E0D4]">{dynasty.affiliation}</dd></div>
                  <div className="px-4 py-2.5 grid grid-cols-3 gap-2"><dt className="text-[#C5A059] font-medium">Origine</dt><dd className="col-span-2 text-[#E6E0D4]">{dynasty.origin || 'Non registrata'}</dd></div>
                  <div className="px-4 py-2.5 grid grid-cols-3 gap-2"><dt className="text-[#C5A059] font-medium">Ammiraglia</dt><dd className="col-span-2 text-[#E6E0D4]">{dynasty.flagship || 'Non registrata'}</dd></div>
                </dl>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SEZIONE 3: ARCHIVIO BATTAGLIE (FILTRI + MODIFICA + ELIMINA ADMIN + STORAGE)
// ============================================================================
function BattlesSection({ session,
  data,
  setData,
  role,
  isLoggedIn,
  selectedBattleId,
  setSelectedBattleId,
  allEntities,
  onNavigate,
  onOpenBattleWizard,
  onDeleteBattle,
  showToast
}) {
  const [filterNodeId, setFilterNodeId] = useState('all');
  const [filterFactionName, setFilterFactionName] = useState('all');
  const [isEditingBattle, setIsEditingBattle] = useState(false);
  const [editBattleForm, setEditBattleForm] = useState(null);

  const filteredBattles = useMemo(() => {
    return (data.battles || []).filter((b) => {
      if (filterNodeId !== 'all' && b.nodeId !== filterNodeId) return false;
      if (filterFactionName !== 'all') {
        const hay = `${b.belligerentA || ''} ${b.belligerentB || ''} ${b.outcome || ''}`.toLowerCase();
        if (!hay.includes(filterFactionName.toLowerCase())) return false;
      }
      return true;
    });
  }, [data.battles, filterNodeId, filterFactionName]);

  const battle = filteredBattles.find((b) => b.id === selectedBattleId) || filteredBattles[0];
  const canEditBattle=role==='admin'||(isLoggedIn && (battle?.mine||!isSupabaseConfigured));
  const node = data.nodes.find((n) => n.id === battle?.nodeId);
  const taggedChars = data.characters.filter((c) => battle?.characterIds?.includes(c.id));
  const detailRef = useRef(null);

  useEffect(() => {
    setIsEditingBattle(false);
    setEditBattleForm(null);
  }, [battle?.id]);

  const handleSelectBattle = (id) => {
    setSelectedBattleId(id);
    if (window.innerWidth < 1024 && detailRef.current) detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleUploadBattlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !battle) return;
    let result; try{result=await uploadImageSmart(file, `battles/${battle.id}`, 1200, 0.82);}catch(err){showToast(err.message,'error');return} const {url,storedInCloud}=result;
    setData((prev) => ({ ...prev, battles: prev.battles.map((b) => (b.id === battle.id ? { ...b, imageUrl: url } : b)) }));
    showToast(`Pict-Capture della battaglia caricato${storedInCloud ? ' su Supabase Storage' : ' (locale)'}.`);
  };

  const handleSaveBattleEdit = (e) => {
    e.preventDefault();
    if (!battle || !editBattleForm || !editBattleForm.title.trim()) return;
    if(editBattleForm.outcome!==battle.outcome&&!window.confirm('Modifica solo il testo storico. Il GM dovrà riconciliare il controllo territoriale e gli stati. Continuare?'))return;
    setData((prev) => ({
      ...prev,
      battles: prev.battles.map((b) =>
        b.id === battle.id
          ? {
              ...b,
              title: editBattleForm.title.trim(),
              date: editBattleForm.date.trim() || b.date,
              outcome: editBattleForm.outcome.trim() || b.outcome,
              quote: editBattleForm.quote.trim(),
              summary: editBattleForm.summary
            }
          : b
      )
    }));
    setIsEditingBattle(false);
    setEditBattleForm(null);
    showToast('Cronaca di battaglia aggiornata.');
  };

  const handleDeleteCurrentBattle = () => {
    if (role !== 'admin' || !battle) return;
    if(!window.confirm('Eliminare la cronaca? Territorio e stati restano invariati. Correggili manualmente se necessario.'))return;
    const targetId = battle.id;
    setData((prev) => ({ ...prev, battles: prev.battles.filter((b) => b.id !== targetId) }));
    onDeleteBattle?.(targetId);
    showToast(`Battaglia "${battle.title}" eliminata.`, 'info');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">Archivio Battaglie ({filteredBattles.length}/{data.battles.length})</h2>
          {isLoggedIn && role==="admin" && (<button type="button" onClick={onOpenBattleWizard} className="px-3 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" />Archivio GM / Megabattle</button>)}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select value={filterNodeId} onChange={(e) => setFilterNodeId(e.target.value)} className="bg-[#14171E] border border-[#C5A059]/25 rounded px-2 py-1.5 text-xs text-[#E6E0D4]">
            <option value="all">Tutti i Nodi</option>
            {data.nodes.map((n) => (<option key={n.id} value={n.id}>{n.name}</option>))}
          </select>
          <select value={filterFactionName} onChange={(e) => setFilterFactionName(e.target.value)} className="bg-[#14171E] border border-[#C5A059]/25 rounded px-2 py-1.5 text-xs text-[#E6E0D4]">
            <option value="all">Tutte le Fazioni</option>
            {data.dynasties.map((d) => (<option key={d.id} value={d.name}>{d.name}</option>))}
          </select>
        </div>

        {!filteredBattles.length ? (
          <div className="p-5 rounded-lg bg-[#161920] border border-[#C5A059]/20 text-xs text-[#9CA3AF] italic">Nessuna battaglia corrisponde ai filtri selezionati.</div>
        ) : (
          <div className="space-y-2 max-h-[240px] lg:max-h-[560px] overflow-y-auto pr-1">
            {filteredBattles.map((b) => {
              const active = b.id === battle?.id;
              return (
                <button key={b.id} type="button" onClick={() => handleSelectBattle(b.id)} className={`w-full text-left p-3.5 rounded-lg border transition-all ${active ? 'bg-[#1D212B] border-[#C5A059]' : 'bg-[#14171E] border-[#C5A059]/20 hover:border-[#C5A059]/50'}`}>
                  <div className="font-mono-imp text-[10px] text-[#C5A059]">{b.date}</div>
                  <div className="font-imperial text-sm font-semibold text-[#F3DFB1] mt-0.5">{b.title}</div>
                  <div className="text-[11px] text-[#9CA3AF] mt-1">{b.outcome}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div ref={detailRef} className="lg:col-span-8">
        {battle ? (
          <div className="bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-7 space-y-6">
            <div className="border-b border-[#C5A059]/30 pb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="font-mono-imp text-[10px] text-[#C5A059] uppercase tracking-widest">CRONACA BELLICA · {battle.date} · {node?.name || 'Settore Sconosciuto'}{battle.subUnitName ? ` (${battle.subUnitName})` : ''}</span>
                <h2 className="font-imperial text-2xl font-bold text-[#F3DFB1] mt-1">{battle.title}</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">{battle.belligerentA} <span className="text-[#C5A059]">vs</span> {battle.belligerentB}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded bg-[#8A1C1C]/30 border border-[#8A1C1C]/60 text-xs font-mono-imp text-red-200">{battle.outcome}</span>
                {canEditBattle && !isEditingBattle && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditBattleForm({ title: battle.title, date: battle.date, outcome: battle.outcome, quote: battle.quote || '', summary: battle.summary || '' });
                      setIsEditingBattle(true);
                    }}
                    className="p-2 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/30 text-[#E6C987]"
                    title="Modifica cronaca"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
                {role === 'admin' && !battle.id.startsWith('eng-') && (
                  <button type="button" onClick={handleDeleteCurrentBattle} className="p-2 rounded bg-[#1C2028] hover:bg-[#8A1C1C]/35 border border-[#C5A059]/30 text-[#9CA3AF] hover:text-red-200" title="Elimina battaglia">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {canEditBattle && isEditingBattle && editBattleForm ? (
              <form onSubmit={handleSaveBattleEdit} className="p-4 rounded-lg bg-[#101318] border border-[#C5A059]/40 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input required value={editBattleForm.title} onChange={(e) => setEditBattleForm((p) => ({ ...p, title: e.target.value }))} className="sm:col-span-2 bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                  <input value={editBattleForm.date} onChange={(e) => setEditBattleForm((p) => ({ ...p, date: e.target.value }))} className="bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 font-mono-imp text-[#E6E0D4]" />
                </div>
                <input readOnly={role!=="admin"||!!battle.resolution?.scores} value={editBattleForm.outcome} onChange={(e) => setEditBattleForm((p) => ({ ...p, outcome: e.target.value }))} placeholder="Esito" className="w-full bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                <input value={editBattleForm.quote} onChange={(e) => setEditBattleForm((p) => ({ ...p, quote: e.target.value }))} placeholder="Citazione" className="w-full bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                <textarea rows={4} value={editBattleForm.summary} onChange={(e) => setEditBattleForm((p) => ({ ...p, summary: e.target.value }))} className="w-full bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                <div className="flex gap-2">
                  <button type="submit" className="px-4 py-2 rounded bg-[#C5A059] text-[#0F1115] font-semibold">Salva</button>
                  <button type="button" onClick={() => { setIsEditingBattle(false); setEditBattleForm(null); }} className="px-3 py-2 rounded bg-[#1C2028] border border-[#C5A059]/30 text-[#9CA3AF]">Annulla</button>
                </div>
              </form>
            ) : (
              <>
                {battle.quote && <blockquote className="p-4 rounded bg-[#101318] border-l-4 border-[#C5A059] font-imperial italic text-sm text-[#E6C987]">{battle.quote}</blockquote>}
                {battle.imageUrl ? <img src={battle.imageUrl} alt={battle.title} className="w-full max-h-80 object-cover rounded-lg border border-[#C5A059]/30" /> : canEditBattle && (
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1C2028] border border-[#C5A059]/30 text-xs text-[#E6C987] cursor-pointer"><Camera className="w-3.5 h-3.5" />Carica Pict-Capture della Battaglia<input type="file" accept="image/*" onChange={handleUploadBattlePhoto} className="hidden" /></label>
                )}
                <div className="text-sm text-[#D8D1C4] leading-relaxed"><WikiText text={battle.summary} entities={allEntities} onNavigate={onNavigate} /></div>
              </>
            )}

            {!isEditingBattle&&<Archive171 key={battle.id} battle={battle} data={data} admin={supabase&&role==='admin'}/>}
            {supabase&&role==='admin'&&!isEditingBattle&&<Revision163 key={battle.id} battle={battle} people={taggedChars} setData={setData}/>}
            {(battle.sections || []).map((s, idx) => (
              <div key={idx} className="space-y-1.5">
                <h3 className="font-imperial text-base text-[#E6C987] border-b border-[#C5A059]/20 pb-1">{s.title}</h3>
                <WikiRichBlocks content={s.content} entities={allEntities} onNavigate={onNavigate} />
              </div>
            ))}
            {taggedChars.length > 0 && (
              <div className="pt-3 border-t border-[#C5A059]/20 space-y-2">
                <h4 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">Comandanti & Unità Coinvolti</h4>
                <div className="flex flex-wrap gap-2">
                  {taggedChars.map((c) => (<button key={c.id} type="button" onClick={() => onNavigate({ type: 'character', id: c.id })} className="px-2.5 py-1 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/30 text-xs text-[#E6C987]">{c.name}</button>))}
                </div>
              </div>
            )}
          </div>
        ) : <div className="bg-[#161920] border border-[#C5A059]/20 rounded-lg p-8 text-center text-xs text-[#9CA3AF]">Registra la prima battaglia per generare la cronaca Wiki.</div>}
      </div>
    </div>
  );
}

// ============================================================================
// SEZIONE 4: PERSONAGGI & UNITÀ (IA + STORAGE + MODIFICA + ELIMINA ADMIN)
// ============================================================================
const fields111={origin:'Origine e reclutamento',rank:'Grado e incarico',command:'Comandante e catena di comando',temper:'Temperamento o dottrina',motives:'Motivazioni e giuramenti',bonds:'Legami e rivalità',deeds:'Esperienze e azioni attestate',wounds:'Ferite, perdite e conseguenze',conflicts:'Conflitti irrisolti',sources:'Fonti e riferimenti verificati'};
const volumes115={house:'Liber Dynasticus',annals:'Annales Coronidis',dead:'Liber Mortuorum'};
const paper115=`
.rwBook{box-sizing:border-box;max-width:820px;margin:auto;background:#faf6eb;color:#28231e;padding:clamp(16px,5vw,62px);font:16px/1.53 Georgia,serif;overflow-wrap:anywhere}
.rwBook *{box-sizing:border-box}
.rwBook h1,.rwBook h2,.rwBook h3,.rwBook h4{font-family:Georgia,serif;font-weight:bold;line-height:1.15;break-after:avoid}
.rwBook h1{font-size:clamp(32px,5vw,54px);color:#612126;margin:18px 0}
.rwBook h2{font-size:28px;color:#712626;border-bottom:1px solid #977234;padding-bottom:9px;margin:1.4em 0 .65em}
.rwBook h3{font-size:21px;margin:1.35em 0 .4em}
.rwBook h4{font-size:17px;margin:1em 0 .3em}
.rwBook p{margin:.5em 0 .85em;orphans:3;widows:3}
.rwBook .prose{white-space:pre-line}
.rwBook .meta{font:12px/1.5 system-ui,sans-serif;color:#654e36;letter-spacing:.025em}
.rwBook .cap{font:600 11px/1.5 system-ui,sans-serif;text-transform:uppercase;letter-spacing:.18em;color:#77552c}
.rwBook .front{text-align:center;border:4px double #9b7d4d;min-height:580px;padding:8% 5%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:12px}
.rwBook .front img{max-width:125px;max-height:138px;margin:auto}
.rwBook .front h3{margin:.3em 0;font-weight:normal}
.rwBook a{color:#792f28;text-decoration:underline;text-underline-offset:3px}
.rwBook .entry{border-top:1px solid #cbb998;padding:10px 0;clear:both;display:flow-root}
.rwBook .entry h3{margin:.35em 0}
.rwBook .photo{float:right;object-fit:contain;max-width:26%;max-height:125px;margin:0 0 8px 14px}
.rwBook .wide{max-width:100%;max-height:78mm;margin:10px auto;object-fit:contain;display:block}
.rwBook .atlas{width:100%;height:auto;max-height:98mm;background:#f2ecdc;border:1px solid #cbb998;break-inside:avoid}
.rwBook .seal{font-size:54px;color:#9c7332;line-height:1.4}
.rwBook .entry,.rwBook figure{margin:0}
.rwBook table{border-collapse:collapse;width:100%;font-size:.87em;table-layout:fixed;margin:1em 0}
.rwBook td,.rwBook th{border-bottom:1px solid #cbb998;padding:4px;text-align:left}
.rwBook th{color:#712626}.rwBook tr{break-inside:avoid}
.rwBook .index a{display:block;padding:7px 0;border-bottom:1px dotted #b9a887}
.rwBook .line{break-inside:avoid;margin:3px 0}
.rwBook .closing{border-top:3px double #967a52;margin-top:38px;padding-top:12px;text-align:center}
@media print{
 @page{size:A4;margin:17mm 17mm 19mm}
 body:has(.rwBook),body:has(.rwBook) #root,body:has(.rwBook) #root>div,body:has(.rwBook) main{background:white!important;display:block!important;max-width:none!important;margin:0!important;padding:0!important;min-height:0!important}
 body:has(.rwBook) #root>div>*:not(main),body:has(.rwBook) main>*:not(.edition115),.tools115{display:none!important}
 .rwBook{width:auto;max-width:none;padding:0;margin:0;background:white;color:#1c1713;font-size:11pt;line-height:1.42}
 .rwBook .front{min-height:240mm;break-after:page}
 .rwBook .chapter{margin-top:8mm}.rwBook .atlas{max-height:80mm}
 .rwBook .chapter>h2:first-child{margin-top:0}
 .rwBook .entry{display:block}
 .rwBook .meta{font-size:9pt}
 .rwBook .photo{max-height:30mm}
 .rwBook .entry:after{content:'';display:block;clear:both}
 .rwBook a{text-decoration:none}
}
`;
export function volume115(data,mode,id){
 const d=data.dynasties.find(x=>x.id===id)||data.dynasties[0];
 const people=data.characters.filter(c=>mode==='dead'?c.status==='Deceduto':mode==='house'?c.dynastyId===d?.id:true);
 const battles=data.battles.filter(b=>mode==='house'?d&&side190(b,d):mode==='dead'?people.some(c=>b.characterIds?.includes(c.id)):true);
 const ordered=arr=>[...arr].reverse().sort((x,y)=>String(x.date||'').localeCompare(String(y.date||''),'it',{numeric:true}));
 return {d,people,battles:ordered(battles),events:mode==='annals'?ordered(data.timelineEvents):[]};
}
function Text115({text}){
 const rich=s=>s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((w,j)=>w.startsWith('**')?<strong key={j}>{w.slice(2,-2)}</strong>:w.startsWith('*')&&w.endsWith('*')&&w.length>1?<em key={j}>{w.slice(1,-1)}</em>:w);
 return String(text||'').replace(/\r/g,'').split(/\n\s*\n/).filter(s=>s.trim()&&s.trim()!=='---').map((s,i)=>{
  const lines=s.trim().split('\n');
  if(lines.length>1&&lines.every(l=>l.trim().startsWith('|'))){
   const rows=lines.filter(l=>!/^\s*\|[\s:|-]+$/.test(l)).map(l=>l.trim().replace(/^\||\|$/g,'').split('|').map(v=>v.trim()));
   if(rows.length)return <table key={i}><thead><tr>{rows[0].map((v,j)=><th key={j}>{rich(v)}</th>)}</tr></thead><tbody>{rows.slice(1).map((r,k)=><tr key={k}>{r.map((v,j)=><td key={j}>{rich(v)}</td>)}</tr>)}</tbody></table>;
  }
  return <p key={i} className="prose">{rich(s.replace(/^(?:#+|>)\s+/gm,''))}</p>
 });
}
function Atlas115({data,house}){
 const nodes=normalizeRoutes(data.nodes),num=id=>nodes.findIndex(n=>n.id===id);
 const x=n=>32+Math.max(0,Math.min(100,n.x))*6.3,y=n=>28+Math.max(0,Math.min(100,n.y))*3.25;
 if(!nodes.length)return null;
 return <section id="rw-atlas" className="chapter"><h2>Carta delle rotte</h2>
 <p className="meta">Presidi alla data di compilazione · Coronid Prohibition Zone</p>
 <svg className="atlas" viewBox="0 0 694 381" aria-label="Rotte della zona di interdizione">
 {Array.from({length:11},(_,i)=><g key={i} stroke="#dbcfb4" strokeWidth=".6"><path d={'M'+(32+63*i)+' 12V369'}/><path d={'M16 '+(28+32.5*i)+'H678'}/></g>)}
 {nodes.flatMap((n,i)=>n.connections.filter(id=>num(id)>i).map(id=><line key={i+'-'+id} x1={x(n)} y1={y(n)} x2={x(nodes[num(id)])} y2={y(nodes[num(id)])} stroke="#987541" strokeDasharray="5 3" strokeWidth="2"/>))}
 {nodes.map((n,i)=><g key={n.id} transform={'translate('+x(n)+' '+y(n)+')'}><circle r="13" fill={house&&n.subUnits?.some(u=>u.controllerId===house.id)?'#852e24':'#2f3937'} stroke="#be9956" strokeWidth="2"/><text fill="#fff" fontSize="13" textAnchor="middle" y="4">{i+1}</text></g>)}</svg>
 {house&&<p className="meta">In rosso i nodi con presidi della dinastia.</p>}
 {nodes.map((n,i)=><p key={n.id} className="line" id={'rw-n'+i}><b>{i+1} · {n.name}</b> <span className="meta">{[...new Set((n.subUnits||[]).map(u=>data.dynasties.find(d=>d.id===u.controllerId)?.name|| (isNPC(u)?'Presidio locale':'Neutrale')))].join(' · ')}</span></p>)}</section>
}
function Book115({data,mode,id,images,profiles,foreword,paper}){
 const {d,people,battles,events}=volume115(data,mode,id);
 const house=mode==='house'?d:null,dead=mode==='dead',annals=mode==='annals';
 const name=k=>data.dynasties.find(x=>x.id===k)?.name||'Indipendente';
 const node=k=>data.nodes.findIndex(n=>n.id===k);
 const picture=(url,alt,wide=false)=>images&&url?<img className={wide?'wide':'photo'} src={url} alt={alt} referrerPolicy="no-referrer"/>:null;
 const nav=[...(!dead&&data.nodes.length?[['atlas','Carta delle rotte']]:[]),...(house?[['house','La casata e le sue origini']]:[]),...(annals?[['houses','Dinastie della spedizione'],['events','Cronologia di campagna']]:[]),['people',dead?'In memoriam':'Ordine di battaglia'],['battles','Cronache degli scontri']];
 return <article ref={paper} className="rwBook" lang="it">
 <div className="front" id="rw-start"><div className="cap">Horus Heresy · Rogue Wars</div>
 {house&&images&&house.bannerUrl?<img alt="Stendardo dinastico" src={house.bannerUrl}/>:<div className="seal">✥</div>}
 <h1>{volumes115[mode]}</h1><h3>{house?.name||(dead?'Alla memoria dei caduti':'Coronid Prohibition Zone')}</h3>
 {house?.motto&&<em>{house.motto}</em>}
 <div className="cap">Archivum Imperiale · M31</div>
 <div className="meta">Edizione del {new Date().toLocaleDateString('it-IT')}</div></div>
 <div id="rw-index" className="index"><h2>Indice</h2>{nav.map(([key,title],i)=><a key={key} href={'#rw-'+key}>{String(i+1).padStart(2,'0')} · {title}</a>)}</div>
 {foreword.trim()&&<><h3>Proemio</h3><Text115 text={foreword}/></>}
 {!dead&&<Atlas115 data={data} house={house}/>}
 {house&&<section className="chapter" id="rw-house"><h2>{house.name}</h2><p className="meta">{[house.primus,house.affiliation,house.origin,house.flagship].filter(Boolean).join(' · ')}</p>
 {picture(house.groupPhotoUrl,'Stato maggiore',true)}<Text115 text={house.overview}/>
 {wikiChapters(house.sections||[]).map((c,i)=><React.Fragment key={i}><h3>{c.title}</h3><Text115 text={c.content}/></React.Fragment>)}</section>}
 {annals&&<><section className="chapter" id="rw-houses"><h2>Dinastie della spedizione</h2>
 {data.dynasties.map(h=><div className="entry" key={h.id}>{picture(h.bannerUrl,h.name)}<h3>{h.name}</h3><p className="meta">{h.primus} · {h.affiliation}</p><Text115 text={h.overview}/></div>)}</section>
 <section className="chapter" id="rw-events"><h2>Cronologia di campagna</h2>{!events.length&&<p>Nessun evento registrato.</p>}
 {events.map(t=><div key={t.id} className="entry"><h3>{t.date} · {t.title}</h3><Text115 text={t.summary}/></div>)}</section></>}
 <section className="chapter" id="rw-people"><h2>{dead?'In memoriam':'Ordine di battaglia'}</h2>
 {!people.length&&<p>{dead?'Nessun caduto registrato.':'Nessun effettivo registrato.'}</p>}
 {people.map((c,i)=>{
 const refs=battles.map((b,j)=>b.characterIds?.includes(c.id)?<a key={b.id} href={'#rw-b'+j}> [{j+1}]</a>:null);
 const formation=data.dynasties.find(h=>h.id===c.dynastyId)?.subfactions?.find(f=>f.id===c.subfactionId);
 return <div className="entry" key={c.id} id={'rw-p'+i}>{picture(c.imageUrl,c.name)}<h3>{c.name}</h3>
 <p className="meta">{[!house&&name(c.dynastyId),formation?.name,c.role,c.status].filter(Boolean).join(' · ')}</p>
 {profiles&&<><Text115 text={c.evolution||c.bio}/>{c.honors?.map((h,j)=><div className="meta" key={j}>{[h.date,h.type,h.title].filter(Boolean).join(' · ')}</div>)}</>}
 {refs.some(Boolean)&&<div className="meta">Presenze documentate{refs}</div>}</div>})}</section>
 <section className="chapter" id="rw-battles"><h2>Cronache degli scontri</h2>
 {!battles.length&&<p>Nessuno scontro registrato per questa selezione.</p>}
 {battles.map((b,i)=><div className="entry" key={b.id} id={'rw-b'+i}>
 <h3>[{i+1}] {b.title}</h3><p className="meta">{b.date} · {!dead&&node(b.nodeId)>=0&&<a href={'#rw-n'+node(b.nodeId)}>{data.nodes[node(b.nodeId)].name} · </a>}{b.subUnitName}</p>
 <p><b>{b.belligerentA}</b> contro <b>{b.belligerentB}</b></p>
 <p className="meta">{house?fact115(b,side190(b,house)):b.outcome}</p>
 {!dead&&<>{picture(b.imageUrl,b.title,true)}<Text115 text={b.summary}/>{b.sections?.map((s,j)=><React.Fragment key={j}><h4>{s.title}</h4><Text115 text={s.content}/></React.Fragment>)}</>}
 <p className="meta">{people.map((c,j)=>b.characterIds?.includes(c.id)?<a key={j} href={'#rw-p'+j}>{c.name} · </a>:null)}</p>
 </div>)}</section>
 <div className="closing meta"><a href="#rw-index">Torna all’indice</a> · Rogue Wars · Campagna amatoriale non ufficiale</div>
 </article>
}
function Press115({data}){
 const [mode,choose]=useState(data.dynasties.length?'house':'annals'),[id,pick]=useState(data.dynasties[0]?.id||''),[images,show]=useState(true),[profiles,include]=useState(true),[texts,set]=useState({}),[error,tell]=useState('');
 const paper=useRef(null),key=JSON.stringify([mode,mode==='house'?id:'']),foreword=texts[key]||'';
 const {people,battles}=volume115(data,mode,id);
 async function print(){
  const imgs=[...paper.current.querySelectorAll('img')];
  await Promise.all(imgs.map(img=>img.decode().catch(()=>null)));
  if(imgs.some(i=>!i.naturalWidth)&&!window.confirm('Alcune immagini sono assenti. Stampare comunque?'))return;
  const title=document.title;
  try{document.title=volumes115[mode];window.print()}finally{document.title=title}
 }
 function download(){
  const html='<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+volumes115[mode]+'</title><style>'+paper115+'</style><body style="margin:0">'+paper.current.outerHTML+'</body></html>';
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=volumes115[mode].replaceAll(' ','-')+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  tell('HTML esportato. Le immagini remote richiedono la connessione.');
 }
 return <div className="edition115"><style>{paper115}</style>
 <div className={card160+' tools115 mb-4 max-w-[820px] mx-auto'}>
 <h2 className={heading160}>Remembrancer · Officina editoriale</h2>
 <div className="grid gap-3 sm:grid-cols-2"><label>Volume<select className={field160} value={mode} onChange={e=>choose(e.target.value)}>{Object.entries(volumes115).map(([k,v])=><option disabled={k==='house'&&!data.dynasties.length} value={k} key={k}>{v}</option>)}</select></label>
 {mode==='house'&&<label>Casata<select className={field160} value={id} onChange={e=>pick(e.target.value)}>{data.dynasties.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>}</div>
 <div className="flex flex-wrap gap-4"><label><input type="checkbox" checked={images} onChange={e=>show(e.target.checked)}/> Immagini</label><label><input type="checkbox" checked={profiles} onChange={e=>include(e.target.checked)}/> Biografie e onori</label></div>
 <details><summary className="cursor-pointer">Proemio facoltativo · solo per questa anteprima</summary><textarea className={field160} rows={4} value={foreword} onChange={e=>set({...texts,[key]:e.target.value})}/></details>
 <p className="text-xs text-gray-300">{people.length} schede · {battles.length} scontri · Dati pubblici della campagna. Le bozze del proemio si perdono uscendo dalla scheda.</p>
 <div className="flex flex-wrap gap-2"><button className={gold160} onClick={print}>Stampa / Salva PDF</button><button className={btn160} onClick={download}>Scarica HTML</button></div>
 {error&&<p role="status">{error}</p>}</div>
 <Book115 {...{data,mode,id,images,profiles,foreword,paper}}/>
 </div>
}

export function fact115(b,side){
 const key=b.resolution?.outcomeKey;
 if(key==='draw')return 'Pareggio';
 if(!side||!/^(decisive|marginal)_[ab]$/.test(key))return 'Esito individuale non determinabile';
 return (key.endsWith(side.toLowerCase())?'Vittoria':'Sconfitta')+(key.startsWith('decisive')?' decisiva':' marginale');
}
export function dossier111(char,d,battles,fields,voice){
 const cut=(s,n)=>String(s||'').slice(0,n);
 const formation=d?.subfactions?.find(f=>f.id===char.subfactionId);
 const report={
  soggetto:char.kind==='unit'?'unità':'personaggio',registro:voice,nome:cut(char.name,120),ruolo:cut(char.role,250),stato:char.status,
  appartenenza:{dinastia:cut(d?.name,150),affiliazione:d?.affiliation,formazione:cut(formation?.name,140),categoria:cut(formation?.category,150)},
  biografia:cut(char.bio,1600),
  memoria:Object.fromEntries(Object.entries(fields111).filter(([k])=>fields[k]?.trim()).map(([k,label])=>[label,cut(fields[k],600)])),
  onori:(char.honors||[]).slice(-8).map(h=>({titolare:cut(char.name,100),atto:cut([h.date,h.type,h.title].filter(Boolean).join(' · '),115)})),
  scontri:[]
 };
 for(const b of battles.slice(0,8)){
  const side=d&&side190(b,d);
  const event={data:cut(b.date,45),titoloArchivio:cut(b.title,100),settore:cut(b.subUnitName,90),lato:side||'ignoto',esito:fact115(b,side),
   ritirataDellaFlotta:!!(d&&b.resolution?.retreats?.[d.id]),beneficiaria:!!(d&&b.resolution?.beneficiary===d.id&&b.resolution?.outcomeKey?.endsWith('_a'))};
  if(JSON.stringify({...report,scontri:[...report.scontri,event]}).length>14300)break;
  report.scontri.push(event);
 }
 return report;
}
export function review115(text,ctx){
 const known=JSON.stringify(ctx).toLowerCase();
 const warnings=[];
 for(const m of text.matchAll(/\b(?:Domini Alpini|Croce del Vuoto|giudizio definitivo|[A-ZÀ-Ú][\p{L}’'-]+(?: d(?:el(?:la|le|lo|l’)?|i|a)| di)? [A-ZÀ-Ú][\p{L}’'-]+)\b/gu)){
  if(!known.includes(m[0].toLowerCase()))warnings.push(m[0]);
 }
 if(ctx.scontri.some(x=>x.esito.startsWith('Sconfitta'))&&/riconquist|vittori|trionf|espugn/i.test(text))warnings.push('attribuzione della vittoria');
 return [...new Set(warnings)].slice(0,8);
}

function Memory111({char,d,battles,setData,edit,entities,onNavigate}){
 const [rec,load]=useState(null),[fields,put]=useState({}),[msg,tell]=useState(''),[busy,wait]=useState(false);
 const [draft,write]=useState(null),[voice,style]=useState('Ritratto del Remembrancer'),[include,allow]=useState(false);
 const [base,setBase]=useState(''),[pending,setPending]=useState(false);
 const dirty=!!rec&&JSON.stringify(rec.fields)!==JSON.stringify(fields);
 const token=useRef(0);
 async function store(op){
  const n=++token.current;
  wait(true);tell('');
  try{
   const {data,error}=await supabase.rpc('rw_memory111',{op,p:{id:char.id,version:rec?.version||null,...(op==='save'?{fields}:{})}});
   if(n!==token.current)return;
   if(error)throw error;
   load(data);put(data.fields);tell(op==='save'?'Memoria salvata.':'');
  }catch(e){if(n===token.current)tell(e.code==='PGRST202'?'Installa lo script SQL 1.11.0.':e.message||'Memoria non disponibile.')}
  finally{if(n===token.current)wait(false)}
 }
 useEffect(()=>{if(supabase&&edit)store('read');return ()=>{token.current++}},[char.id,edit]);
 const context=dossier111(char,d,battles,include?fields:{},voice);
 const checks=draft?review115(draft,context):[];
 async function generate(){
  if(draft!==null&&!window.confirm('Sostituire la bozza in lavorazione?'))return;
  const n=++token.current;
  wait(true);tell('L’Archivista sta preparando la bozza…');
  const r=await callArchivistAI('character_evolution','Redigi un profilo individuale per la Wiki nel registro indicato. Se gli atti sono scarsi usa un testo breve e preciso. Rispetta lo stato operativo, le alleanze e le responsabilità documentate.',context);
  if(n!==token.current)return;
  wait(false);
  if(!r.isLiveAI){tell(r.error+' Nessuna modifica pubblicata.');return}
  write(r.text);setBase(char.evolution||'');tell('Bozza pronta. Controlla le attribuzioni e i dettagli riservati prima di pubblicare.');
 }
 async function publish(){
  if(!draft?.trim()||base!==(char.evolution||'')||!window.confirm('Pubblicare il profilo di '+char.name+' nella scheda visibile a tutti?'))return;
  setPending(true);
  try{
   const ok=await setData(prev=>({...prev,characters:prev.characters.map(c=>c.id===char.id?{...c,evolution:draft.trim()}:c)}));
   if(ok){write(null);tell('Profilo pubblicato.')}else tell('Salvataggio da verificare. La bozza resta disponibile.');
  }finally{setPending(false)}
 }
 return <div className={card160}>
 <h3 className={heading160}>Memento Mori · {char.kind==='unit'?'Memoria del reparto':'Memoria individuale'}</h3>
 <p className="text-xs text-gray-400">{char.status} · {battles.length} presenze in battaglia · {(char.honors||[]).length} annotazioni</p>
 {char.evolution?<div className="whitespace-pre-wrap leading-relaxed"><WikiText text={char.evolution} entities={entities} onNavigate={onNavigate}/></div>:<p className="text-xs text-gray-400">Nessun profilo evolutivo pubblicato.</p>}
 {edit&&<fieldset disabled={busy||pending} className="space-y-3 min-w-0">
 {supabase&&<details className="border border-gray-700 rounded p-3 space-y-2">
 <summary className="text-[#efd49a] cursor-pointer">Dossier riservato · dinastia e GM {dirty?'· modifiche non salvate':''}</summary>
 {rec&&<><div className="grid sm:grid-cols-2 gap-2">{Object.entries(fields111).map(([k,label])=><label key={k} className="text-xs min-w-0">{label}<textarea className={field160} rows={2} maxLength={600} value={fields[k]||''} onChange={e=>put({...fields,[k]:e.target.value})}/></label>)}</div>
 <button className={gold160} disabled={!dirty} onClick={()=>store('save')}>Salva memoria</button>
 {rec.updated&&<p className="text-xs text-gray-400">Ultimo aggiornamento · {new Date(rec.updated).toLocaleString('it-IT')}</p>}</>}
 <button className={btn160} onClick={()=>{if(!dirty||window.confirm('Scartare le modifiche locali al dossier?'))store('read')}}>Ricarica memoria</button>
 </details>}
 <details className="text-xs text-gray-300"><summary className="cursor-pointer">Riferimenti di ambientazione · M31</summary>
 <p className="my-2">XVI · <a className="underline" target="_blank" rel="noreferrer" href="https://wh40k.lexicanum.com/wiki/Luna_Wolves">Luna Wolves</a> · Horus Rising</p>
 <p>XIV · <a className="underline" target="_blank" rel="noreferrer" href="https://wh40k.lexicanum.com/wiki/Dusk_Raiders">Dusk Raiders</a> · The Flight of the Eisenstein</p>
 <p className="mt-2">Indica nel dossier gli altri riferimenti con il fatto verificato. L’Archivista non apre i link e non consulta i volumi.</p></details>
 {supabase&&<>
 <label className="block">Registro dell’Archivista II<select className={field160} value={voice} onChange={e=>style(e.target.value)}>{['Ritratto del Remembrancer','Voce enciclopedica','Narrazione romanzata','Annali militari','Necrologio'].filter(v=>v!=='Necrologio'||char.status==='Deceduto').map(v=><option key={v}>{v}</option>)}</select></label>
 {rec&&<label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={include} onChange={e=>allow(e.target.checked)}/>Includi il dossier riservato nella richiesta a Gemini. La bozza potrebbe riportarne i contenuti.</label>}
 {voice==='Narrazione romanzata'&&<p className="text-xs text-amber-200">Sono ammessi dettagli di atmosfera. Verifica prima di pubblicare.</p>}
 <p className="text-xs text-gray-400">Fonti del profilo · biografia, onori personali, presenze ed esiti. Le cronache e le bozze precedenti sono escluse. Inserisci nel dossier le azioni confermate.</p>
 <details className="text-xs"><summary className="cursor-pointer">Controlla i dati da inviare · {context.scontri.length}/{battles.length} battaglie</summary><pre className="whitespace-pre-wrap break-all">{JSON.stringify(context,null,2)}</pre></details>
 <button className={gold160} disabled={include&&dirty} onClick={generate}>Genera bozza con IA</button>
 {include&&dirty&&<p>Salva prima il dossier.</p>}</>}
 {draft===null?<button className={btn160} onClick={()=>{setBase(char.evolution||'');write(char.evolution||'')}}>Scrivi o modifica a mano</button>:<>
 <label className="block">Bozza del profilo<textarea className={field160} rows={9} value={draft} onChange={ev=>write(ev.target.value)}/></label>
 {checks.length>0&&<p role="status" className="text-amber-200 text-xs">Da verificare nelle fonti · {checks.join(' · ')}. Controllo indicativo.</p>}
 {base!==(char.evolution||'')&&<p>Il profilo è cambiato. Copia la bozza prima di ricaricare.</p>}
 <button className={gold160} disabled={!draft.trim()||base!==(char.evolution||'')} onClick={publish}>Pubblica profilo</button>
 <button className={btn160} onClick={()=>{if(window.confirm('Scartare la bozza?')){write(null);tell('')}}}>Scarta bozza</button></>}
 {(dirty||draft!==null)&&<p className="text-xs text-amber-200">Salva il dossier o copia la bozza prima di cambiare scheda.</p>}
 </fieldset>}
 {edit&&msg&&<p role="status" className="text-amber-200 text-xs">{msg}</p>}
 </div>
}

function CharactersSection({
  data,
  setData,
  role,
  session,
  selectedCharId,
  setSelectedCharId,
  allEntities,
  onNavigate,
  onSelectBattle,
  onDeleteCharacter,
  showToast
}) {
  const [filterKind, setFilterKind] = useState('all');
  const [filterDynasty, setFilterDynasty] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const honorFor=useRef(null);
  const [loadingHonor, setLoadingHonor] = useState(false);
  const [honorType, setHonorType] = useState('Onorificenza');
  const [honorTitle, setHonorTitle] = useState('');
  const [honorDate, setHonorDate] = useState('014.M31');
  const [isEditingChar, setIsEditingChar] = useState(false);
  const [editCharForm, setEditCharForm] = useState(null);
  const detailRef = useRef(null);

  const [query,setQuery]=useState('');
  const [formation,setFormation]=useState('all');
  const formations=data.dynasties.filter(d=>filterDynasty==='all'||d.id===filterDynasty)
    .flatMap(d=>d.subfactions.map(sf=>({...sf,dynasty:d.name})));
  const normalize=rosterText;
  const terms=normalize(query).trim().split(/\s+/);
  const filteredChars = data.characters.filter((c) => {
    const kind = c.kind || 'character';
    if(formation==='none'?c.subfactionId:formation!=='all'&&c.subfactionId!==formation)return false;
    const search=normalize([c.name,c.role,c.bio,formations.find(f=>f.id===c.subfactionId)?.name].join(' '));
    if(!terms.every(t=>search.includes(t)))return false;
    if (filterKind !== 'all' && kind !== filterKind) return false;
    if (filterDynasty !== 'all' && c.dynastyId !== filterDynasty) return false;
    if (filterStatus !== 'all' && c.status !== filterStatus) return false;
    return true;
  });

  const char = filteredChars.find((c) => c.id === selectedCharId) || filteredChars[0];
  const canEditChar = role === 'admin' || (role === 'player' && session?.dynastyId === char?.dynastyId);
  const charDynasty = data.dynasties.find((d) => d.id === char?.dynastyId);
  honorFor.current=char?.id;
  const charBattles = data.battles.filter((b) => b.characterIds?.includes(char?.id));

  useEffect(() => {
    setIsEditingChar(false);
    setHonorTitle('');setHonorDate('014.M31');
    setEditCharForm(null);
  }, [char?.id]);

  const handleSelectChar = (id) => {
    setSelectedCharId(id);
    if (window.innerWidth < 1024 && detailRef.current) detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleStatusChange = (newStatus) => {
    if (!char || !canEditChar) return;
    setData((prev) => ({ ...prev, characters: prev.characters.map((c) => (c.id === char.id ? { ...c, status: newStatus } : c)) }));
    showToast(`Stato di "${char.name}" aggiornato: ${newStatus}.`);
  };

  const handleSaveCharEdit = (e) => {
    e.preventDefault();
    if (!char || !editCharForm || !editCharForm.name.trim()) return;
    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id
          ? { ...c, name: editCharForm.name.trim(), role: editCharForm.role.trim() || c.role, bio: editCharForm.bio, subfactionId:editCharForm.subfactionId||null }
          : c
      )
    }));
    setIsEditingChar(false);
    setEditCharForm(null);
    showToast(`Scheda di "${editCharForm.name.trim()}" aggiornata.`);
  };

  const handleDeleteCurrentChar = () => {
    if (role !== 'admin' || !char) return;
    const targetId = char.id;
    setData((prev) => ({ ...prev, battles:prev.battles.map(b=>({...b,characterIds:b.characterIds.filter(id=>id!==targetId)})),characters: prev.characters.filter((c) => c.id !== targetId) }));
    onDeleteCharacter?.(targetId);
    showToast(`"${char.name}" rimosso dall'Ordine di Battaglia.`, 'info');
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !char || !canEditChar) return;
    let result; try{result=await uploadImageSmart(file, `characters/${char.id}`, 900, 0.82);}catch(err){showToast(err.message,'error');return} const {url,storedInCloud}=result;
    setData((prev) => ({ ...prev, characters: prev.characters.map((c) => (c.id === char.id ? { ...c, imageUrl: url } : c)) }));
    showToast(`Foto di "${char.name}" aggiornata${storedInCloud ? ' su Supabase Storage' : ' (locale)'}.`);
  };

  const handleAddHonorManual = (e) => {
    e.preventDefault();
    if (!honorTitle.trim() || !char || !canEditChar) return;
    const newHonor = { id: `hon-${crypto.randomUUID()}`, type: honorType, title: honorTitle.trim(), date: honorDate.trim() || '014.M31' };
    setData((prev) => ({ ...prev, characters: prev.characters.map((c) => (c.id === char.id ? { ...c, honors: [...(c.honors || []), newHonor] } : c)) }));
    setHonorTitle('');
    showToast(`${honorType} aggiunta alla scheda di ${char.name}.`);
  };

  const handleGenerateHonorAI = async () => {
    if (!char || !canEditChar) return;
    setLoadingHonor(true);
    const lastBattle = charBattles[0];
    const hType = honorType;
    const {text,error,isLiveAI}=await callArchivistAI('honor_title','Proponi un titolo di massimo otto parole per la categoria indicata, senza virgolette e senza inventare azioni.',{categoria:hType,nome:char.name,ruolo:char.role,dinastia:charDynasty?.name,stato:char.status,scontro:lastBattle?.title,esito:lastBattle?.outcome});
    setLoadingHonor(false);
    if(honorFor.current!==char.id)return;
    if(!isLiveAI){showToast(error,'error');return}
    setHonorTitle(text.trim());setHonorDate(lastBattle?.date||'014.M31');
    showToast('Proposta pronta. Controlla il titolo e premi Aggiungi per registrarlo.');
  };

  const handleRemoveHonor = (honorId) => {
    if (!char || !canEditChar) return;
    setData((prev) => ({ ...prev, characters: prev.characters.map((c) => (c.id === char.id ? { ...c, honors: (c.honors || []).filter((h) => h.id !== honorId) } : c)) }));
  };

  if (!data.characters.length) {
    return <div className="bg-[#161920] border border-[#C5A059]/30 rounded-lg p-8 text-center text-xs text-[#9CA3AF]">Nessun personaggio o unità ancora registrato. Crea una Dinastia nella sezione Wiki per iniziare.</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-3">
        <div className="grid grid-cols-3 gap-1.5">
          {[{ id: 'all', label: 'Tutti' }, { id: 'character', label: 'Personaggi' }, { id: 'unit', label: 'Unità' }].map((k) => (
            <button key={k.id} type="button" onClick={() => setFilterKind(k.id)} className={`py-1.5 rounded text-xs font-medium border ${filterKind === k.id ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#14171E] border-[#C5A059]/20 text-[#9CA3AF]'}`}>{k.label}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select value={filterDynasty} onChange={(e) => {setFormation("all");setFilterDynasty(e.target.value)}} className="bg-[#14171E] border border-[#C5A059]/25 rounded px-2 py-1.5 text-xs text-[#E6E0D4]">
            <option value="all">Tutte le Dinastie</option>
            {data.dynasties.map((d) => (<option key={d.id} value={d.id}>{d.name}</option>))}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="bg-[#14171E] border border-[#C5A059]/25 rounded px-2 py-1.5 text-xs text-[#E6E0D4]">
            <option value="all">Tutti gli Stati</option>
            {CHARACTER_STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}
          </select>
        </div>
        <input type="search" aria-label="Cerca in archivio" placeholder="Cerca nome, ruolo o biografia…" value={query} onChange={e=>setQuery(e.target.value)} className="w-full bg-[#101318] border border-[#C5A059]/30 rounded p-2 text-sm"/>
        <select aria-label="Filtra sottofazione" value={formation} onChange={e=>setFormation(e.target.value)} className="w-full bg-[#14171E] border border-[#C5A059]/25 rounded p-2 text-xs">
          <option value="all">Tutte le sottofazioni</option>
          <option value="none">Senza sottofazione</option>
          {formations.map(f=><option key={f.id} value={f.id}>{f.name}{filterDynasty==='all'?' · '+f.dynasty:''}</option>)}
        </select>
        <div className="flex justify-between text-xs text-[#E6C987]">
          <span aria-live="polite">{filteredChars.length} di {data.characters.length} schede</span>
          <button type="button" onClick={()=>{setFilterStatus('all');setFilterKind('all');setQuery('');setFilterDynasty('all');setFormation('all')}}>Azzera filtri</button>
        </div>
        {!filteredChars.length&&<p className="text-sm">Nessuna scheda corrisponde ai filtri.</p>}
        <div className="space-y-2 max-h-[240px] lg:max-h-[540px] overflow-y-auto pr-1">
          {filteredChars.map((c) => {
            const active = c.id === char?.id;
            return (
              <button key={c.id} type="button" onClick={() => handleSelectChar(c.id)} className={`w-full text-left p-3 rounded-lg border transition-all flex items-center justify-between gap-2 ${active ? 'bg-[#1D212B] border-[#C5A059]' : 'bg-[#14171E] border-[#C5A059]/20 hover:border-[#C5A059]/50'}`}>
                <div className="min-w-0"><div className="text-xs font-semibold text-[#F3DFB1] truncate">{c.name}</div><div className="text-[11px] text-[#9CA3AF] truncate">{c.kind === 'unit' ? 'Unità · ' : ''}{c.role}</div></div>
                <StatusBadge status={c.status} />
              </button>
            );
          })}
        </div>
      </div>

      {char && (
        <div ref={detailRef} className="lg:col-span-8 bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4 border-b border-[#C5A059]/30 pb-5">
            <div className="flex items-start gap-4 min-w-0">
              <div className="shrink-0 flex flex-col items-center gap-1.5">
                {char.imageUrl ? <img src={char.imageUrl} alt={char.name} className="w-20 h-20 rounded-lg object-cover border border-[#C5A059]/50" /> : <div className="w-20 h-20 rounded-lg bg-[#0F1115] border border-[#C5A059]/30 flex items-center justify-center"><Shield className="w-8 h-8 text-[#C5A059]/50" /></div>}
                {canEditChar && (<label className="text-[11px] text-[#C5A059] hover:text-[#F3DFB1] cursor-pointer flex items-center gap-1"><Camera className="w-3 h-3" /><span>{char.imageUrl ? 'Cambia' : 'Foto'}</span><input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" /></label>)}
              </div>
              <div className="min-w-0">
                <span className="font-mono-imp text-[10px] text-[#C5A059] uppercase tracking-widest">{char.kind === 'unit' ? 'UNITÀ NOMINATIVA' : 'PERSONAGGIO'} · {charDynasty?.name || 'Indipendente'}</span>
                <h2 className="font-imperial text-2xl font-bold text-[#F3DFB1] mt-0.5">{char.name}</h2>
                <p className="text-xs text-[#9CA3AF]">{char.role}</p>
                <p className="text-xs text-[#E6C987]">{charDynasty?.subfactions.find(f=>f.id===char.subfactionId)?.name||'Senza sottofazione'}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {canEditChar && !isEditingChar && (
                <button
                  type="button"
                  onClick={() => {
                    setEditCharForm({ subfactionId:char.subfactionId||"", name: char.name, role: char.role || '', bio: char.bio || '' });
                    setIsEditingChar(true);
                  }}
                  className="p-2 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/30 text-[#E6C987]"
                  title="Modifica scheda"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
              {role === 'admin' && (
                <button type="button" onClick={handleDeleteCurrentChar} className="p-2 rounded bg-[#101318] hover:bg-[#8A1C1C]/35 border border-[#C5A059]/30 text-[#9CA3AF] hover:text-red-200" title="Elimina voce">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="flex flex-col items-start sm:items-end gap-1">
                <span className="font-mono-imp text-[10px] uppercase text-[#9CA3AF]">Stato Operativo</span>
                {canEditChar ? (
                  <select value={CHARACTER_STATUSES.includes(char.status) ? char.status : 'In sospensione'} onChange={(e) => handleStatusChange(e.target.value)} className="bg-[#0F1115] border border-[#C5A059]/50 rounded px-3 py-1.5 text-xs font-mono-imp text-[#E6C987]">
                    <option value="Attivo">Attivo</option>
                    <option value="In sospensione">In sospensione</option>
                    <option value="Deceduto">Deceduto</option>
                  </select>
                ) : <StatusBadge status={char.status} large />}
              </div>
            </div>
          </div>

          {canEditChar && isEditingChar && editCharForm ? (
            <form onSubmit={handleSaveCharEdit} className="p-4 rounded-lg bg-[#101318] border border-[#C5A059]/40 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input required value={editCharForm.name} onChange={(e) => setEditCharForm((p) => ({ ...p, name: e.target.value }))} placeholder="Nome" className="bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                <input value={editCharForm.role} onChange={(e) => setEditCharForm((p) => ({ ...p, role: e.target.value }))} placeholder="Ruolo / Titolo" className="bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
              </div>
              <select aria-label="Assegna sottofazione" className="w-full bg-[#161920] p-2" value={editCharForm.subfactionId} onChange={e=>setEditCharForm({...editCharForm,subfactionId:e.target.value})}>
                <option value="">Senza sottofazione</option>
                {charDynasty?.subfactions.map(f=><option value={f.id} key={f.id}>{f.name}</option>)}
              </select>
              <textarea rows={3} value={editCharForm.bio} onChange={(e) => setEditCharForm((p) => ({ ...p, bio: e.target.value }))} className="w-full bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
              <div className="flex gap-2">
                <button type="submit" className="px-4 py-2 rounded bg-[#C5A059] text-[#0F1115] font-semibold">Salva</button>
                <button type="button" onClick={() => { setIsEditingChar(false); setEditCharForm(null); }} className="px-3 py-2 rounded bg-[#1C2028] border border-[#C5A059]/30 text-[#9CA3AF]">Annulla</button>
              </div>
            </form>
          ) : (
            <div className="text-sm text-[#D8D1C4] leading-relaxed"><WikiText text={char.bio} entities={allEntities} onNavigate={onNavigate} /></div>
          )}

          <div className="p-4 rounded-lg bg-[#101318] border border-[#C5A059]/25 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-imperial text-sm text-[#E6C987] flex items-center gap-1.5"><Award className="w-4 h-4 text-[#C5A059]" />Cicatrici di Guerra, Onorificenze & Rivalità</h3>
              {canEditChar && (
                <button type="button" disabled={loadingHonor} onClick={handleGenerateHonorAI} className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] disabled:opacity-50 border border-[#C5A059]/40 text-[11px] text-[#E6C987] flex items-center gap-1">
                  {loadingHonor ? <Loader2 className="w-3 h-3" /> : <Sparkles className="w-3 h-3 text-[#C5A059]" />}Genera con IA
                </button>
              )}
            </div>
            {(char.honors || []).length === 0 ? <p className="text-xs text-[#6B7280] italic">Nessuna cicatrice o onorificenza ancora registrata.</p> : (
              <div className="flex flex-wrap gap-2">
                {(char.honors || []).map((h) => (
                  <div key={h.id} className={`px-2.5 py-1.5 rounded border text-xs flex items-center gap-2 ${h.type === 'Cicatrice' ? 'bg-red-950/40 border-red-700/40 text-red-200' : h.type === 'Rivalità' ? 'bg-amber-950/40 border-amber-600/40 text-amber-200' : 'bg-[#1C2028] border-[#C5A059]/40 text-[#E6C987]'}`}>
                    <span className="font-mono-imp text-[9px] uppercase opacity-75">[{h.type}]</span><span>{h.title}</span><span className="font-mono-imp text-[10px] opacity-60">{h.date}</span>
                    {canEditChar && <button type="button" onClick={() => handleRemoveHonor(h.id)} className="opacity-60 hover:opacity-100" title="Rimuovi"><X className="w-3 h-3" /></button>}
                  </div>
                ))}
              </div>
            )}
            {canEditChar && (
              <form onSubmit={handleAddHonorManual} className="pt-2 border-t border-[#C5A059]/15 flex flex-wrap gap-2">
                <select value={honorType} onChange={(e) => setHonorType(e.target.value)} className="bg-[#161920] border border-[#C5A059]/30 rounded px-2 py-1.5 text-xs text-[#E6E0D4]">
                  <option value="Onorificenza">Onorificenza</option><option value="Cicatrice">Cicatrice</option><option value="Rivalità">Rivalità</option>
                </select>
                <input value={honorTitle} onChange={(e) => setHonorTitle(e.target.value)} placeholder="es. Sopravvissuto all'abbordaggio del Ferrum Maledictum" className="flex-1 min-w-[180px] bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-xs text-[#E6E0D4]" />
                <input value={honorDate} onChange={(e) => setHonorDate(e.target.value)} className="w-24 bg-[#161920] border border-[#C5A059]/30 rounded px-2 py-1.5 text-xs font-mono-imp text-[#E6E0D4]" />
                <button type="submit" className="px-3 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold">+ Aggiungi</button>
              </form>
            )}
          </div>

          <Memory111 key={JSON.stringify([char.id,char.dynastyId,session?.userId,role,session?.dynastyId])} char={char} d={charDynasty} battles={charBattles} edit={canEditChar} setData={setData} entities={allEntities} onNavigate={onNavigate}/>

          <div className="space-y-2">
            <h4 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">Cronologia Scontri ({charBattles.length})</h4>
            {charBattles.length === 0 ? <p className="text-xs text-[#6B7280] italic">Non ha ancora partecipato a battaglie archiviate.</p> : charBattles.map((b) => (
              <button key={b.id} type="button" onClick={() => onSelectBattle(b.id)} className="w-full text-left p-2.5 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/20 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#E6C987]">{b.title}</span><span className="font-mono-imp text-[10px] text-[#9CA3AF]">{b.date}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SEZIONE 5: CRONOLOGIA GLOBALE (IA + ELIMINA EVENTO)
// ============================================================================
function TimelineSection({ data, setData, role, isLoggedIn, allEntities, onNavigate, onSelectBattle, onDeleteEvent, showToast }) {
  const [date, setDate] = useState('014.M31');
  const [category, setCategory] = useState('Evento GM');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [relatedNodeId, setRelatedNodeId] = useState('');
  const [aiDrafting, setAiDrafting] = useState(false);

  const combinedTimeline = useMemo(() => {
    const battleEntries = data.battles.map((b) => ({
      id: `tl-battle-${b.id}`, battleId: b.id, date: b.date, category: 'Battaglia', title: b.title,
      summary: `${b.belligerentA} vs ${b.belligerentB} — ${b.outcome}. ${(b.summary||'').slice(0, 170)}...`,
      relatedNodeId: b.nodeId, author: 'Archivio Bellico'
    }));
    return [...(data.timelineEvents || []), ...battleEntries].sort((a, b) => String(b.date).localeCompare(String(a.date),'it',{numeric:true}));
  }, [data.timelineEvents, data.battles]);

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    const newEv = { id: `tl-${crypto.randomUUID()}`, date: date.trim() || '014.M31', category, title: title.trim(), summary: summary.trim(), relatedNodeId: relatedNodeId || null, author: role === 'admin' ? 'Archivista GM' : 'Cronista Giocatore' };
    setData((prev) => ({ ...prev, timelineEvents: [newEv, ...(prev.timelineEvents || [])] }));
    setTitle(''); setSummary('');
    showToast('Voce aggiunta alla Cronologia Globale.');
  };

  const handleAIDraftEvent = async () => {
    setAiDrafting(true);
    const node = data.nodes.find((n) => n.id === relatedNodeId) || data.nodes[0];
    const topic = title.trim() || `Perturbazione nel settore ${node?.name || 'Coronid Reach'}`;
    const fallback = `Secondo i registri astropatici datati ${date}, ${topic.toLowerCase()} ha alterato gli equilibri strategici nei pressi di ${node?.name || 'della Coronid Prohibition Zone'}. I comandanti presenti nel sottosettore hanno disposto l'innalzamento dello stato di allerta lungo le rotte del Cordone.`;

    const { text, isLiveAI } = await callArchivistAI(
      'timeline_event',
      `Redigi un breve resoconto storico (3-4 righe) per la cronologia della campagna su: "${topic}" (data ${date}, categoria ${category}, settore ${node?.name || 'Coronid Prohibition Zone'}).`,
      { date, category, topic, node: node?.name },
      fallback
    );
    setTitle(topic);
    setSummary(text);
    setAiDrafting(false);
    showToast(isLiveAI ? 'Bozza storica redatta da Gemini (/api/archivist).' : 'Bozza storica elaborata (fallback locale).');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {isLoggedIn && (
        <div className="lg:col-span-4 bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-5 h-fit space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-imperial text-sm text-[#E6C987]">Registra Evento Cronologico</h2>
            <button type="button" disabled={aiDrafting} onClick={handleAIDraftEvent} className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-[11px] text-[#E6C987] flex items-center gap-1">
              {aiDrafting ? <Loader2 className="w-3 h-3" /> : <Sparkles className="w-3 h-3 text-[#C5A059]" />}Redigi con IA
            </button>
          </div>
          <form onSubmit={handleAddEvent} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div><label className="block text-[#C5A059] mb-1">Data Imperiale</label><input value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 font-mono-imp text-[#E6E0D4]" /></div>
              <div><label className="block text-[#C5A059] mb-1">Categoria</label><select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"><option value="Evento GM">Evento GM</option><option value="Alleanza">Alleanza / Trattato</option><option value="Emergenza Warp">Emergenza Warp / Hulk</option><option value="Caduta Comandante">Caduta / Scomparsa</option></select></div>
            </div>
            <div><label className="block text-[#C5A059] mb-1">Nodo Collegato (opzionale)</label><select value={relatedNodeId} onChange={(e) => setRelatedNodeId(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"><option value="">— Nessun nodo specifico —</option>{data.nodes.map((n) => (<option key={n.id} value={n.id}>{n.name}</option>))}</select></div>
            <div><label className="block text-[#C5A059] mb-1">Titolo Evento *</label><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="es. Rottura del Cordone a Nord" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" /></div>
            <div><label className="block text-[#C5A059] mb-1">Resoconto Storico *</label><textarea rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Scrivi manualmente o clicca 'Redigi con IA'..." className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" /></div>
            <button type="submit" className="w-full py-2 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold">Archivia nella Cronologia</button>
          </form>
        </div>
      )}

      <div className={isLoggedIn ? 'lg:col-span-8' : 'lg:col-span-12'}>
        <div className="bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-6">
          <h2 className="font-imperial text-lg text-[#F3DFB1] mb-5 border-b border-[#C5A059]/25 pb-2">Cronologia Globale — Coronid Prohibition Zone</h2>
          <div className="relative border-l-2 border-[#C5A059]/35 ml-2 pl-5 space-y-5">
            {combinedTimeline.map((ev) => (
              <div key={ev.id} className="relative bg-[#101318] border border-[#C5A059]/20 rounded-lg p-4">
                <span className="absolute -left-[27px] top-5 w-3 h-3 rounded-full bg-[#C5A059] border-2 border-[#0D0F14]" />
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2"><span className="font-mono-imp text-xs text-[#C5A059] font-bold">{ev.date}</span><span className="px-2 py-0.5 rounded bg-[#1C2028] border border-[#C5A059]/30 font-mono-imp text-[10px] text-[#E6C987]">{ev.category}</span></div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono-imp text-[#6B7280]">{ev.author}</span>
                    {role === 'admin' && !ev.battleId && (
                      <button type="button" onClick={() => { setData((prev) => ({ ...prev, timelineEvents: prev.timelineEvents.filter((x) => x.id !== ev.id) })); onDeleteEvent?.(ev.id); showToast('Evento eliminato.', 'info'); }} className="p-1 text-[#6B7280] hover:text-red-300" title="Elimina evento"><Trash2 className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                </div>
                <h3 className="font-imperial text-base text-[#F3DFB1] font-semibold">{ev.title}</h3>
                <p className="text-xs text-[#D1C9BA] mt-1.5 leading-relaxed"><WikiText text={ev.summary} entities={allEntities} onNavigate={onNavigate} /></p>
                {ev.battleId && (<button type="button" onClick={() => onSelectBattle(ev.battleId)} className="mt-2 text-[11px] text-[#C5A059] hover:text-[#FFF3D1] underline">Apri Cronaca Completa della Battaglia →</button>)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SEZIONE 6: DISPACCI VOX & DIPLOMAZIA (IA + ELIMINA VOX)
// ============================================================================
function VoxSection({ data, setData, role, session, isLoggedIn, allEntities, onNavigate, onDeleteVox, showToast }) {
  const defaultDynasty = data.dynasties.find((d) => d.id === session?.dynastyId) || data.dynasties[0];
  const [dynastyId, setDynastyId] = useState(defaultDynasty?.id || '');
  const [channel, setChannel] = useState('Proclama Dinastico');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [aiDrafting, setAiDrafting] = useState(false);

  useEffect(() => {
    const nextDyn = data.dynasties.find((d) => d.id === session?.dynastyId) || data.dynasties[0];
    setDynastyId(nextDyn?.id || '');
  }, [session?.dynastyId, data.dynasties]);

  const handlePublishVox = (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    if(role!=='admin'&&(!session?.dynastyId || dynastyId!==session.dynastyId))return showToast('Associa prima una dinastia.','error');
    const senderDyn = data.dynasties.find((d) => d.id === dynastyId);
    const newVox = { id: `vox-${crypto.randomUUID()}`, date: '014.M31', senderName: senderDyn ? senderDyn.primus : 'Trasmissione Non Identificata', dynastyId: senderDyn?.id || null, channel, title: title.trim(), body: body.trim() };
    setData((prev) => ({ ...prev, voxDispatches: [newVox, ...(prev.voxDispatches || [])] }));
    setTitle(''); setBody('');
    showToast('Dispaccio Vox trasmesso sulla rete del settore.');
  };

  const handleAIDraftVox = async () => {
    setAiDrafting(true);
    const senderDyn = data.dynasties.find((d) => d.id === dynastyId);
    const sender = senderDyn ? `${senderDyn.primus} (${senderDyn.name})` : 'Comando di Settore';
    const subject = title.trim() || 'Dichiarazione di Sovranità sulla Rotta';
    const fallback = `++ TRASMISSIONE ASTROPATICA // CANALE: ${channel.toUpperCase()} ++\nMittente: ${sender}\n\nIn virtù delle prerogative conferite dalla nostra Warrant e della situazione critica nella Coronid Prohibition Zone, si rende noto a tutte le flotte operanti nel settore quanto segue in merito a "${subject}": ogni violazione del nostro perimetro operativo riceverà risposta immediata. Le comunicazioni diplomatiche restano aperte sui codici cifrati dell'ammiraglia ${senderDyn?.flagship || 'di settore'}.\n\n++ FINE TRASMISSIONE ++`;

    const { text, isLiveAI } = await callArchivistAI(
      'vox_dispatch',
      `Redigi una breve trasmissione astropatica in-universe (${channel}) da parte di ${sender} con oggetto "${subject}". Inizia con "++ TRASMISSIONE ASTROPATICA ++" e termina con "++ FINE TRASMISSIONE ++".`,
      { sender, channel, subject, flagship: senderDyn?.flagship },
      fallback
    );
    setTitle(subject);
    setBody(text);
    setAiDrafting(false);
    showToast(isLiveAI ? 'Dispaccio Vox redatto da Gemini (/api/archivist).' : 'Dispaccio Vox redatto (fallback locale).');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {isLoggedIn && (
        <div className="lg:col-span-4 bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-5 h-fit space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-imperial text-sm text-[#E6C987]">Trasmetti Dispaccio Vox</h2>
            <button type="button" disabled={aiDrafting} onClick={handleAIDraftVox} className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-[11px] text-[#E6C987] flex items-center gap-1">
              {aiDrafting ? <Loader2 className="w-3 h-3" /> : <Sparkles className="w-3 h-3 text-[#C5A059]" />}Redigi con IA
            </button>
          </div>
          <form onSubmit={handlePublishVox} className="space-y-3 text-xs">
            <div><label className="block text-[#C5A059] mb-1">Mittente (Dinastia)</label><select disabled={role!=="admin"} value={dynastyId} onChange={(e) => setDynastyId(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"><option value="">Segnale Anonimo / Cordone</option>{data.dynasties.map((d) => (<option key={d.id} value={d.id}>{d.name} ({d.primus})</option>))}</select></div>
            <div><label className="block text-[#C5A059] mb-1">Tipo di Trasmissione</label><select value={channel} onChange={(e) => setChannel(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"><option value="Proclama Dinastico">Proclama Dinastico</option><option value="Ultimatum">Ultimatum</option><option value="Patto Commerciale">Patto Commerciale / Alleanza</option><option value="Intercettazione Vox">Intercettazione Vox</option></select></div>
            <div><label className="block text-[#C5A059] mb-1">Oggetto *</label><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="es. Ultimatum per lo Space Hulk Ferrum Maledictum" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" /></div>
            <div><label className="block text-[#C5A059] mb-1">Testo del Messaggio *</label><textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Scrivi il dispaccio o clicca 'Redigi con IA'..." className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 font-mono-imp text-[11px] text-[#E6E0D4]" /></div>
            <button type="submit" className="w-full py-2 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold">Invia sulla Rete Astropatica</button>
          </form>
        </div>
      )}

      <div className={isLoggedIn ? 'lg:col-span-8 space-y-3' : 'lg:col-span-12 space-y-3'}>
        <h2 className="font-imperial text-lg text-[#F3DFB1]">Rete Astropatica — Dispacci & Diplomazia ({(data.voxDispatches || []).length})</h2>
        {(data.voxDispatches || []).map((v) => {
          const dyn = data.dynasties.find((d) => d.id === v.dynastyId);
          return (
            <div key={v.id} className="bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A059]/20 pb-2">
                <div className="flex items-center gap-2">
                  <HeraldryEmblemSVG emblemId={dyn?.emblemId || 'rogue_trader'} color={dyn?.color || '#C5A059'} className="w-7 h-7" />
                  <div><div className="text-xs font-semibold text-[#F3DFB1]">{v.senderName}</div><div className="font-mono-imp text-[10px] text-[#C5A059]">{v.channel} · {v.date}</div></div>
                </div>
                {role === 'admin' && (
                  <button type="button" onClick={() => { setData((prev) => ({ ...prev, voxDispatches: prev.voxDispatches.filter((x) => x.id !== v.id) })); onDeleteVox?.(v.id); showToast('Dispaccio Vox eliminato.', 'info'); }} className="p-1 text-[#6B7280] hover:text-red-300" title="Elimina dispaccio"><Trash2 className="w-3.5 h-3.5" /></button>
                )}
              </div>
              <h3 className="font-imperial text-base text-[#E6C987]">{v.title}</h3>
              <p className="font-mono-imp text-xs text-[#D1C9BA] whitespace-pre-line leading-relaxed bg-[#0E1116] p-3 rounded border border-[#C5A059]/15"><WikiText text={v.body} entities={allEntities} onNavigate={onNavigate} /></p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// MODALI: WRAPPER, LOGIN (CON RESET PASSWORD), WIZARD DINASTIA (CON ANTEPRIMA WIKI), BATTAGLIE (CONQUISTA MEGABATTLE)
// ============================================================================
function ModalWrapper({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className={`bg-[#161920] border border-[#C5A059]/50 rounded-lg shadow-2xl w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} my-4 sm:my-8 overflow-hidden`}>
        <div className="px-4 sm:px-5 py-3.5 bg-[#1C2028] border-b border-[#C5A059]/30 flex items-center justify-between gap-2">
          <h3 className="font-imperial text-sm sm:text-base text-[#E6C987] font-semibold tracking-wide truncate">{title}</h3>
          <button type="button" onClick={onClose} className="p-1 text-[#9CA3AF] hover:text-[#E6E0D4] shrink-0"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-4 sm:p-5 max-h-[82vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function LoginModal({ data, onClose, onLogin }) {
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [selectedRole, setSelectedRole] = useState('player');
  const [dynastyId, setDynastyId] = useState(data.dynasties[0]?.id || '');

  const handleSupabaseSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');
    setAuthLoading(true);
    try {
      if (authMode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin
        });
        if (error) throw error;
        setAuthInfo('Email di recupero inviata! Controlla la tua casella di posta.');
      } else if (authMode === 'login') {
        const profile = await signInWithEmail(email.trim(), password);
        if(!profile)throw new Error('Profilo assente'); onLogin(profile);
      } else {
        const { data: signUpData, error } = await supabase.auth.signUp({ email: email.trim(), password, options:{data:{display_name:displayName.trim()}} });
        if (error) throw error;
        const user = signUpData?.user;
        const activeSession = signUpData?.session;
        if (user && activeSession) {
          const profile=await getCurrentUserProfile();
          if(!profile)throw new Error('Profilo assente');
          onLogin(profile);
        } else {
          setAuthInfo('Registrazione inviata: conferma la tua email tramite il link ricevuto prima di accedere.');
        }
      }
    } catch (err) {
      setAuthError(err.message || "Errore durante l'autenticazione.");
    } finally {
      setAuthLoading(false);
    }
  };

  if (isSupabaseConfigured) {
    return (
      <ModalWrapper
        title={
          authMode === 'login'
            ? 'Accesso Archivio Tattico'
            : authMode === 'signup'
            ? 'Registrazione Nuovo Giocatore'
            : 'Recupero Password'
        }
        onClose={onClose}
      >
        <form onSubmit={handleSupabaseSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-1.5">
            <button type="button" onClick={() => { setAuthMode('login'); setAuthError(''); setAuthInfo(''); }} className={`py-2 rounded border font-semibold ${authMode === 'login' ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#101318] border-[#C5A059]/20 text-[#9CA3AF]'}`}>Accedi</button>
            <button type="button" onClick={() => { setAuthMode('signup'); setAuthError(''); setAuthInfo(''); }} className={`py-2 rounded border font-semibold ${authMode === 'signup' ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#101318] border-[#C5A059]/20 text-[#9CA3AF]'}`}>Registrati</button>
            <button type="button" onClick={() => { setAuthMode('reset'); setAuthError(''); setAuthInfo(''); }} className={`py-2 rounded border font-semibold ${authMode === 'reset' ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#101318] border-[#C5A059]/20 text-[#9CA3AF]'}`}>Reset Psw</button>
          </div>
          {authMode === 'signup' && <div><label className="block text-[#C5A059] mb-1">Nome Comandante / Giocatore</label><input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="es. Marco (Casa Voss)" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>}
          <div><label className="block text-[#C5A059] mb-1">Email *</label><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@esempio.it" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
          {authMode !== 'reset' && <div><label className="block text-[#C5A059] mb-1">Password *</label><input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimo 6 caratteri" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>}
          {authError && <div className="p-2.5 rounded bg-red-950/60 border border-red-700/50 text-red-200 text-[11px]">{authError}</div>}
          {authInfo && <div className="p-2.5 rounded bg-emerald-950/60 border border-emerald-600/50 text-emerald-200 text-[11px]">{authInfo}</div>}
          <button type="submit" disabled={authLoading} className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] disabled:opacity-50 text-[#0F1115] font-semibold flex items-center justify-center gap-2">
            {authLoading && <Loader2 className="w-4 h-4" />}
            <span>{authMode === 'login' ? 'Entra nel Portale' : authMode === 'signup' ? 'Crea Account Giocatore' : 'Invia Link Recupero'}</span>
          </button>
        </form>
      </ModalWrapper>
    );
  }

  return (
    <ModalWrapper title="Accesso Archivio Tattico (Modalità Locale)" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (selectedRole === 'admin') onLogin({ role: 'admin', label: 'Admin (GM)' }); else { const dyn = data.dynasties.find((d) => d.id === dynastyId); onLogin({ role: 'player', dynastyId: dyn?.id || null, label: dyn ? dyn.name : 'Nuovo Giocatore' }); } }} className="space-y-4 text-xs">
        <div className="p-2.5 rounded bg-amber-950/40 border border-amber-600/40 text-amber-200 text-[11px]">Supabase non configurato in questo ambiente: modalità locale attiva.</div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setSelectedRole('player')} className={`p-3 rounded-lg border text-left ${selectedRole === 'player' ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#101318] border-[#C5A059]/20 text-[#9CA3AF]'}`}><div className="font-semibold">Giocatore</div><div className="text-[11px] opacity-75">Gestisci la tua Dinastia</div></button>
          <button type="button" onClick={() => setSelectedRole('admin')} className={`p-3 rounded-lg border text-left ${selectedRole === 'admin' ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#101318] border-[#C5A059]/20 text-[#9CA3AF]'}`}><div className="font-semibold">Admin (GM)</div><div className="text-[11px] opacity-75">Controllo mappa & backup</div></button>
        </div>
        {selectedRole === 'player' && (
          <div><label className="block text-[#C5A059] mb-1">Seleziona la tua Dinastia</label><select value={dynastyId} onChange={(e) => setDynastyId(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"><option value="">Nuovo Rogue Trader</option>{data.dynasties.map((d) => (<option key={d.id} value={d.id}>{d.name} — {d.primus}</option>))}</select></div>
        )}
        <button type="submit" className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold">Entra nel Portale</button>
      </form>
    </ModalWrapper>
  );
}

// Bug 3 fix: handleFinalCreate usa direttamente gli stati già estratti/revisionati senza rieseguire il parser
function DynastyWizardModal({ data, onClose, onCreate }) {
  const [step, setStep] = useState('edit');
  const parsedText=useRef(null);
  const [reviewMode, setReviewMode] = useState('form');
  const [showPromptBox, setShowPromptBox] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);
  const [name, setName] = useState('');
  const [primus, setPrimus] = useState('');
  const [affiliation, setAffiliation] = useState('Lealista');
  const [origin, setOrigin] = useState('');
  const [flagship, setFlagship] = useState('');
  const [motto, setMotto] = useState('');
  const [color, setColor] = useState('#C5A059');
  const [emblemId, setEmblemId] = useState('rogue_trader');
  const [wikiText, setWikiText] = useState('');
  const [parsedOverview, setParsedOverview] = useState('');
  const [sfCategory, setSfCategory] = useState(SUBFACTION_CATEGORIES[0]);
  const [sfName, setSfName] = useState('');
  const [sfEmblemId, setSfEmblemId] = useState(suggestEmblemId(SUBFACTION_CATEGORIES[0]));
  const [startMode, setStartMode] = useState('from_wiki');
  const [selectedMapNodeId, setSelectedMapNodeId] = useState('');
  const [customStartNodeName, setCustomStartNodeName] = useState('');
  const [customStartNodeCategory, setCustomStartNodeCategory] = useState('fortress_asteroid');
  const [reviewSubfactions, setReviewSubfactions] = useState([]);
  const [reviewEntities, setReviewEntities] = useState([]);
  const [reviewSections, setReviewSections] = useState([]);

  const extractedWikiLocations = useMemo(() => extractLocationsFromWikiText(wikiText), [wikiText]);
  const aiRecommendedNodes = useMemo(() => data.nodes.map((n) => ({ ...n, neutralCount: (n.subUnits || []).filter((su) => su.controllerId === 'neutral').length })).filter(n=>n.neutralCount>0).sort((a, b) => b.neutralCount - a.neutralCount).slice(0, 3), [data.nodes]);

  const handleCopyPrompt=async()=>{
    try{await navigator.clipboard.writeText(FACTION_IMPORT_PROMPT);setPromptCopied(true);setTimeout(()=>setPromptCopied(false),2500)}
    catch{window.alert('Copia manualmente il testo del prompt.')}
  };

  const applyParsedToReviewState = () => {
    const parsed = parseStructuredPromptOutput(wikiText);
    if (parsed.fields?.origine && !origin) setOrigin(parsed.fields.origine);
    if (parsed.fields?.ammiraglia && !flagship) setFlagship(parsed.fields.ammiraglia);
    if (parsed.fields?.motto && !motto) setMotto(parsed.fields.motto);
    if (parsed.isStructured) {
      if (parsed.fields.nome) setName(parsed.fields.nome);
      if (parsed.fields.primus) setPrimus(parsed.fields.primus);
      if (parsed.fields.affiliazione && ['Lealista', 'Traditore', 'Neutrale'].includes(parsed.fields.affiliazione)) setAffiliation(parsed.fields.affiliazione);
      if (parsed.fields.luogopartenza) setCustomStartNodeName(parsed.fields.luogopartenza);
      setParsedOverview(parsed.fields.panoramica || '');
      setReviewSubfactions(parsed.subfactions.map((sf) => ({ ...sf, color })));
      setReviewEntities(parsed.entities);
      setReviewSections(parsed.sections);
      return {
        overview: parsed.fields.panoramica || '',
        subfactions: parsed.subfactions.map((sf) => ({ ...sf, color })),
        entities: parsed.entities,
        sections: parsed.sections
      };
    }

    const baseSf = sfName.trim()
      ? [{ id: `sf-${crypto.randomUUID()}`, name: sfName.trim(), category: sfCategory, emblemId: sfEmblemId, color, notes: 'Contingente iniziale.' }]
      : [];
    const extraSf = (parsed.subfactions || []).map((sf) => ({ ...sf, color }));
    const mergedSf = [...baseSf, ...extraSf];
    setParsedOverview('');
    setReviewSubfactions(mergedSf);
    setReviewEntities(parsed.entities || []);
    setReviewSections(parsed.sections || []);
    return {
      overview: '',
      subfactions: mergedSf,
      entities: parsed.entities || [],
      sections: parsed.sections || []
    };
  };

  const handleWikipeizzaAndReview = () => {
    if(parsedText.current!==wikiText){applyParsedToReviewState();parsedText.current=wikiText}
    setReviewMode('form');
    setStep('review');
  };

  const handleFinalCreate = (e) => {
    e.preventDefault();
    if(step!=='review' && wikiText.trim()){handleWikipeizzaAndReview();return}
    if (!name.trim() || !primus.trim())return window.alert('Inserisci Nome e Primus');
    const dynId = `dyn-${crypto.randomUUID()}`;

    const isAlreadyInReview = step === 'review';
    const fallbackParsed = !isAlreadyInReview ? applyParsedToReviewState() : null;

    const effectiveSections = isAlreadyInReview
      ? reviewSections
      : (fallbackParsed.sections.length > 0 ? fallbackParsed.sections : (wikiText.trim() ? [{ title: 'I. Cronache Dinastiche', content: wikiText.trim() }] : []));

    const effectiveSubfactions = isAlreadyInReview
      ? reviewSubfactions
      : (fallbackParsed.subfactions.length > 0 ? fallbackParsed.subfactions : (sfName.trim() ? [{ id: `sf-${crypto.randomUUID()}`, name: sfName.trim(), category: sfCategory, emblemId: sfEmblemId, color, notes: '' }] : []));

    const effectiveEntities = isAlreadyInReview ? reviewEntities : fallbackParsed.entities;
    const effectiveOverviewBase = isAlreadyInReview ? parsedOverview : fallbackParsed.overview;

    const overview =
      effectiveOverviewBase ||
      `${name.trim()} è una dinastia di Rogue Trader guidata da ${primus.trim()}, schierata sul fronte ${affiliation} nella Coronid Prohibition Zone.`;

    let nodeAction = null;
    const named=startMode==='from_wiki'&&data.nodes.find(n=>n.name.trim().toLowerCase()===(customStartNodeName.trim()||extractedWikiLocations[0]||'').toLowerCase());
    if(startMode==='ai_map_pick'||named){
      const target=named||aiRecommendedNodes.find(n=>n.id===selectedMapNodeId)||aiRecommendedNodes[0];
      if(!target?.subUnits.some(s=>s.controllerId==='neutral'))return window.alert('Nessuna sub-unità libera. Scegli un altro punto di partenza.');
      nodeAction={type:'claim_existing',nodeId:target.id,label:target.name};
    } else {
      const chosenName = startMode === 'from_wiki' ? customStartNodeName.trim() || extractedWikiLocations[0] || `Avamposto ${name.trim()}` : customStartNodeName.trim() || `Rifugio ${name.trim().split(' ').pop()}`;
      const { x, y } = generateFreeCoordinates(data.nodes, data.mapTier || 1);
      const connections = findNearestNodeIds(x, y, data.nodes, 2);
      const catObj = NODE_CATEGORIES.find((c) => c.id === customStartNodeCategory) || NODE_CATEGORIES[2];
      const newNode = {
        id: `node-${crypto.randomUUID()}`, name: chosenName, nodeCategory: catObj.id, type: catObj.label, coords: `CPZ-${Math.floor(10 + Math.random() * 89)} // ${x}.0N - ${y}.0E`, x, y,
        zone: startMode === 'from_wiki' ? 'Origine Wiki Dinastia' : 'Avamposto dinastico',
        description: `Base operativa iniziale di ${name.trim()} (${primus.trim()}).`,
        connections,
        subUnits: [
          { id: `su-${crypto.randomUUID()}-1`, name: `Fortezza / Attracco ${name.trim()}`, controllerId: dynId, note: 'Punto di partenza iniziale.' },
          { id: `su-${crypto.randomUUID()}-2`, name: 'Settore Periferico', controllerId: 'neutral', note: 'Area adiacente contendibile.' }
        ]
      };
      nodeAction = { type: 'create_node', node: newNode, label: newNode.name };
    }

    const newDynasty = {
      id: dynId,
      name: name.trim(),
      primus: primus.trim(),
      affiliation,
      origin: origin.trim() || 'Segmentum Obscurus',
      flagship: flagship.trim() || 'Incrociatore Dinastico',
      motto: motto.trim(),
      heraldry: "Stemma registrato nell'Archivio Tattico.",
      emblemId,
      color,
      bannerUrl: '',
      groupPhotoUrl: '',
      startingNodeId: nodeAction?.node?.id || nodeAction?.nodeId || null,
      overview,
      sections: effectiveSections,
      subfactions: effectiveSubfactions
    };
    const primusChar = {
      id: `char-${crypto.randomUUID()}`,
      kind: 'character',
      dynastyId: dynId,
      subfactionId: null,
      name: primus.trim(),
      role: 'Rogue Trader Primus',
      status: 'Attivo',
      imageUrl: '',
      bio: `Detentore della Warrant of Trade di ${name.trim()}.`,
      honors: [{ id: `h-init-${crypto.randomUUID()}`, type: 'Onorificenza', title: 'Ingresso nella Zona Proibita', date: '014.M31' }],
      evolution: ''
    };
    const extraChars = (effectiveEntities || []).map((ent) => ({ ...ent, dynastyId: dynId, subfactionId: null, imageUrl: '', honors: [], evolution: '' }));
    const same=c=>c.kind==='character'&&c.name.trim().toLowerCase()===primus.trim().toLowerCase();
    const imported=extraChars.find(same);
    if(imported)Object.assign(primusChar,{bio:imported.bio||primusChar.bio,status:imported.status,role:imported.role||primusChar.role});
    onCreate(newDynasty,[primusChar,...extraChars.filter(c=>!same(c))],nodeAction);
  };

  if (step === 'review') {
    const previewOverview = parsedOverview || `${name.trim() || 'Nuova Dinastia'} guidata da ${primus.trim() || 'Primus'}.`;
    return (
      <ModalWrapper title="Revisione & Conferma Dinastia (Completa)" onClose={onClose} wide>
        <form onSubmit={handleFinalCreate} className="space-y-4 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-[#C5A059]/20 pb-2">
            <p className="text-[11px] text-[#9CA3AF]">Verifica i dati o passa all'anteprima impaginata prima di creare la dinastia.</p>
            <div className="flex gap-1.5 shrink-0">
              <button type="button" onClick={() => setReviewMode('form')} className={`px-2.5 py-1 rounded border text-[11px] inline-flex items-center gap-1 ${reviewMode === 'form' ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#101318] border-[#C5A059]/20 text-[#9CA3AF]'}`}><Edit3 className="w-3 h-3" />Modifica</button>
              <button type="button" onClick={() => setReviewMode('preview')} className={`px-2.5 py-1 rounded border text-[11px] inline-flex items-center gap-1 ${reviewMode === 'preview' ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#101318] border-[#C5A059]/20 text-[#9CA3AF]'}`}><Eye className="w-3 h-3" />Anteprima Wiki</button>
            </div>
          </div>

          {reviewMode === 'preview' ? (
            <div className="p-4 rounded-lg bg-[#101318] border border-[#C5A059]/35 space-y-4">
              <div className="flex items-center gap-3 border-b border-[#C5A059]/20 pb-3">
                <HeraldryEmblemSVG emblemId={emblemId} color={color} className="w-11 h-11 shrink-0" />
                <div>
                  <div className="font-imperial text-lg font-bold text-[#F3DFB1]">{name || 'Senza Nome'}</div>
                  <div className="text-[11px] text-[#C5A059]">Primus: {primus || '—'} · {affiliation} {motto ? `· «${motto}»` : ''}</div>
                </div>
              </div>
              <p className="text-xs text-[#D8D1C4] leading-relaxed">{previewOverview}</p>
              {reviewSections.map((sec, idx) => (
                <div key={idx} className="space-y-1.5 pt-2 border-t border-[#C5A059]/15">
                  <h4 className="font-imperial text-sm text-[#E6C987]">{sec.title}</h4>
                  <WikiRichBlocks content={sec.content} entities={[]} onNavigate={() => {}} />
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome Dinastia" className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                <input required value={primus} onChange={(e) => setPrimus(e.target.value)} placeholder="Primus" className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                <select value={affiliation} onChange={(e) => setAffiliation(e.target.value)} className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"><option value="Lealista">Lealista</option><option value="Traditore">Traditore</option><option value="Neutrale">Neutrale</option></select>
              </div>
              <textarea aria-label="Panoramica" className="w-full bg-[#101318] p-2" value={parsedOverview} onChange={e=>setParsedOverview(e.target.value)}/><div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="Origine" className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                <input value={flagship} onChange={(e) => setFlagship(e.target.value)} placeholder="Nave Ammiraglia" className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                <input value={motto} onChange={(e) => setMotto(e.target.value)} placeholder="Motto" className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
                <div className="flex items-center gap-1.5">
                  <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-7 h-7 bg-transparent border-0 cursor-pointer shrink-0" />
                  <select value={emblemId} onChange={(e) => setEmblemId(e.target.value)} className="flex-1 bg-[#0F1115] border border-[#C5A059]/30 rounded px-1.5 py-1.5 text-[#E6E0D4]">{EMBLEM_LIBRARY.map((em) => (<option key={em.id} value={em.id}>{em.label}</option>))}</select>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#101318] border border-[#C5A059]/25 space-y-2">
                <div className="flex items-center justify-between"><span className="text-[#E6C987] font-semibold">Sottofazioni ({reviewSubfactions.length})</span><button type="button" onClick={() => setReviewSubfactions((p) => [...p, { id: `sf-${crypto.randomUUID()}`, name: 'Nuovo Reparto', category: SUBFACTION_CATEGORIES[0], emblemId: 'rogue_trader', color, notes: '' }])} className="text-[11px] text-[#C5A059] hover:underline">+ Aggiungi</button></div>
                {reviewSubfactions.map((sf, idx) => (
                  <div key={sf.id || idx} className="space-y-1 border-b border-[#C5A059]/10 pb-2">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center">
                      <input value={sf.name} onChange={(e) => { const val = e.target.value; const auto = autoDetectSubfactionCategory(val); setReviewSubfactions((prev) => prev.map((x, i) => (i === idx ? { ...x, name: val, category: auto || x.category, emblemId: auto ? suggestEmblemId(auto) : x.emblemId } : x))); }} className="sm:col-span-5 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6E0D4]" />
                      <select value={sf.category} onChange={(e) => { const cat = e.target.value; setReviewSubfactions((prev) => prev.map((x, i) => (i === idx ? { ...x, category: cat, emblemId: suggestEmblemId(cat) } : x))); }} className="sm:col-span-6 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6E0D4]">{SUBFACTION_CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}</select>
                      <button type="button" onClick={() => setReviewSubfactions((p) => p.filter((_, i) => i !== idx))} className="sm:col-span-1 text-red-300 text-center">×</button>
                    </div>
                    <select className="bg-[#101318]" aria-label="Emblema" value={sf.emblemId} onChange={e=>setReviewSubfactions(p=>p.map(x=>x.id===sf.id?{...x,emblemId:e.target.value}:x))}>{EMBLEM_LIBRARY.map(em=><option key={em.id} value={em.id}>{em.label}</option>)}</select><input value={sf.notes || ''} onChange={(e) => setReviewSubfactions((prev) => prev.map((x, i) => (i === idx ? { ...x, notes: e.target.value } : x)))} placeholder="Note sulla sottofazione..." className="w-full bg-[#0F1115] border border-[#C5A059]/15 rounded px-2 py-1 text-[11px] text-[#9CA3AF]" />
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-lg bg-[#101318] border border-[#C5A059]/25 space-y-2">
                <div className="flex items-center justify-between"><span className="text-[#E6C987] font-semibold">Personaggi & Unità ({reviewEntities.length})</span><button type="button" onClick={() => setReviewEntities((p) => [...p, { id: `ent-${crypto.randomUUID()}`, kind: 'character', name: 'Nuova Voce', role: 'Ufficiale', status: 'Attivo', bio: '' }])} className="text-[11px] text-[#C5A059] hover:underline">+ Aggiungi</button></div>
                {reviewEntities.map((ent, idx) => (
                  <div key={ent.id || idx} className="space-y-1 border-b border-[#C5A059]/10 pb-2">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center">
                      <input value={ent.name} onChange={(e) => setReviewEntities((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} className="sm:col-span-4 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6E0D4]" />
                      <select value={ent.kind} onChange={(e) => setReviewEntities((prev) => prev.map((x, i) => (i === idx ? { ...x, kind: e.target.value } : x)))} className="sm:col-span-3 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6E0D4]"><option value="character">Personaggio</option><option value="unit">Unità</option></select>
                      <select value={ent.status} onChange={(e) => setReviewEntities((prev) => prev.map((x, i) => (i === idx ? { ...x, status: e.target.value } : x)))} className="sm:col-span-4 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6E0D4]">{CHARACTER_STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}</select>
                      <button type="button" onClick={() => setReviewEntities((p) => p.filter((_, i) => i !== idx))} className="sm:col-span-1 text-red-300 text-center">×</button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      <input value={ent.role || ''} onChange={(e) => setReviewEntities((prev) => prev.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)))} placeholder="Ruolo / Tipo..." className="bg-[#0F1115] border border-[#C5A059]/15 rounded px-2 py-1 text-[11px] text-[#D1C9BA]" />
                      <input value={ent.bio || ''} onChange={(e) => setReviewEntities((prev) => prev.map((x, i) => (i === idx ? { ...x, bio: e.target.value } : x)))} placeholder="Breve bio..." className="bg-[#0F1115] border border-[#C5A059]/15 rounded px-2 py-1 text-[11px] text-[#9CA3AF]" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-lg bg-[#101318] border border-[#C5A059]/25 space-y-2">
                <div className="flex items-center justify-between"><span className="text-[#E6C987] font-semibold">Sezioni Wiki ({reviewSections.length})</span><button type="button" onClick={() => setReviewSections((p) => [...p, { title: 'Nuova Sezione', content: '' }])} className="text-[11px] text-[#C5A059] hover:underline">+ Aggiungi Sezione</button></div>
                {reviewSections.map((sec, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex gap-1.5">
                      <input value={sec.title} onChange={(e) => setReviewSections((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))} className="flex-1 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6C987] font-semibold" />
                      <button type="button" onClick={() => setReviewSections((p) => p.filter((_, i) => i !== idx))} className="px-2 text-red-300">×</button>
                    </div>
                    <textarea rows={2} value={sec.content} onChange={(e) => setReviewSections((prev) => prev.map((x, i) => (i === idx ? { ...x, content: e.target.value } : x)))} className="w-full bg-[#0F1115] border border-[#C5A059]/15 rounded px-2 py-1 text-[11px] text-[#D1C9BA]" />
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="flex gap-2">
            <button type="button" onClick={() => setStep('edit')} className="px-4 py-2 rounded bg-[#1C2028] border border-[#C5A059]/40 text-[#E6C987]">← Indietro</button>
            <button type="submit" className="flex-1 py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold">Conferma & Crea Dinastia</button>
          </div>
        </form>
      </ModalWrapper>
    );
  }

  return (
    <ModalWrapper title="Wizard Nuova Dinastia (Rogue Trader Primus)" onClose={onClose} wide>
      <form onSubmit={handleFinalCreate} className="space-y-4 text-xs">
        <div className="p-3 rounded-lg bg-[#101318] border border-[#C5A059]/35 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><div className="text-[#E6C987] font-semibold">Importa da IA esterna (Consigliato)</div><p className="text-[11px] text-[#9CA3AF]">Genera un prompt pronto da incollare in ChatGPT, Claude o Gemini insieme al tuo background.</p></div>
            <button type="button" onClick={() => setShowPromptBox((v) => !v)} className="px-3 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/50 text-[#E6C987] font-semibold shrink-0">{showPromptBox ? 'Nascondi Prompt' : 'Genera Prompt per Fazione'}</button>
          </div>
          {showPromptBox && (
            <div className="space-y-2 pt-2 border-t border-[#C5A059]/20">
              <textarea readOnly rows={7} value={FACTION_IMPORT_PROMPT} className="w-full bg-[#0A0C10] border border-[#C5A059]/25 rounded p-2 font-mono-imp text-[10px] text-[#D1C9BA]" />
              <button type="button" onClick={handleCopyPrompt} className="px-3 py-1.5 rounded bg-[#C5A059] text-[#0F1115] font-semibold">{promptCopied ? 'Copiato!' : 'Copia Prompt'}</button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div><label className="block text-[#C5A059] mb-1">Nome Dinastia *</label><input required value={name} onChange={(e) => setName(e.target.value)} placeholder="es. Casa Voss" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
          <div><label className="block text-[#C5A059] mb-1">Rogue Trader Primus *</label><input required value={primus} onChange={(e) => setPrimus(e.target.value)} placeholder="es. Lady Helena Voss" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
          <div><label className="block text-[#C5A059] mb-1">Affiliazione *</label><select value={affiliation} onChange={(e) => setAffiliation(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"><option value="Lealista">Lealista</option><option value="Traditore">Traditore</option><option value="Neutrale">Neutrale</option></select></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div><label className="block text-[#C5A059] mb-1">Origine</label><input value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="es. Terra, Europa" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
          <div><label className="block text-[#C5A059] mb-1">Nave Ammiraglia</label><input value={flagship} onChange={(e) => setFlagship(e.target.value)} placeholder="es. Auctoritas" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
          <div><label className="block text-[#C5A059] mb-1">Motto Dinastico</label><input value={motto} onChange={(e) => setMotto(e.target.value)} placeholder="es. Per Astra" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
          <div><label className="block text-[#C5A059] mb-1">Colore & Emblema</label><div className="flex items-center gap-2"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-8 h-8 bg-transparent border-0 cursor-pointer shrink-0" /><select value={emblemId} onChange={(e) => setEmblemId(e.target.value)} className="flex-1 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-2 text-[#E6E0D4]">{EMBLEM_LIBRARY.map((em) => (<option key={em.id} value={em.id}>{em.label}</option>))}</select></div></div>
        </div>
        <div><label className="block text-[#C5A059] mb-1">Panoramica / Testo Wiki Dinastia (o output strutturato del Prompt)</label><textarea rows={4} value={wikiText} onChange={(e) => setWikiText(e.target.value)} placeholder="Incolla qui la risposta del prompt [DINASTIA] ... oppure un testo libero..." className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
        <div className="p-3.5 rounded-lg bg-[#101318] border border-[#C5A059]/35 space-y-3">
          <div className="flex items-center gap-1.5 text-[#E6C987] font-imperial text-sm"><MapPin className="w-4 h-4 text-[#C5A059]" />Punto di Partenza sulla Mappa Stellare</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button type="button" onClick={() => setStartMode('from_wiki')} className={`p-2 rounded border text-left ${startMode === 'from_wiki' ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#161920] border-[#C5A059]/20 text-[#9CA3AF]'}`}><div className="font-semibold">A) Da Testo Wiki</div></button>
            <button type="button" onClick={() => setStartMode('ai_map_pick')} className={`p-2 rounded border text-left ${startMode === 'ai_map_pick' ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#161920] border-[#C5A059]/20 text-[#9CA3AF]'}`}><div className="font-semibold">B) Nodi con posti liberi</div></button>
            <button type="button" onClick={() => setStartMode('ai_new_node')} className={`p-2 rounded border text-left ${startMode === 'ai_new_node' ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#161920] border-[#C5A059]/20 text-[#9CA3AF]'}`}><div className="font-semibold">C) Nuovo nodo automatico</div></button>
          </div>
          {startMode === 'from_wiki' && (
            <div className="space-y-2">
              {extractedWikiLocations.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#9CA3AF]">Luoghi rilevati nel testo:</span>
                  {extractedWikiLocations.map((loc) => (
                    <button key={loc} type="button" onClick={() => setCustomStartNodeName(loc)} className="px-2 py-0.5 rounded bg-[#1C2028] border border-[#C5A059]/40 text-[11px] text-[#E6C987]">{loc}</button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><input value={customStartNodeName} onChange={(e) => setCustomStartNodeName(e.target.value)} placeholder="Nome nodo (es. Saxum Iuramenti)" className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" /><select value={customStartNodeCategory} onChange={(e) => setCustomStartNodeCategory(e.target.value)} className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]">{NODE_CATEGORIES.map((c) => (<option key={c.id} value={c.id}>{c.label}</option>))}</select></div>
            </div>
          )}
          {startMode === 'ai_map_pick' && (<div className="grid grid-cols-1 sm:grid-cols-3 gap-2">{aiRecommendedNodes.map((n) => (<button key={n.id} type="button" onClick={() => setSelectedMapNodeId(n.id)} className={`p-2 rounded border text-left ${(selectedMapNodeId||aiRecommendedNodes[0]?.id) === n.id ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]' : 'bg-[#161920] border-[#C5A059]/20 text-[#D1C9BA]'}`}><div className="font-semibold truncate">{n.name}</div><div className="text-[10px] text-[#9CA3AF]">{n.neutralCount} libere</div></button>))}</div>)}
          {startMode === 'ai_new_node' && (<div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><input value={customStartNodeName} onChange={(e) => setCustomStartNodeName(e.target.value)} placeholder="Nome nuovo avamposto..." className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" /><select value={customStartNodeCategory} onChange={(e) => setCustomStartNodeCategory(e.target.value)} className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]">{NODE_CATEGORIES.map((c) => (<option key={c.id} value={c.id}>{c.label}</option>))}</select></div>)}
        </div>
        <div className="p-3.5 rounded-lg bg-[#101318] border border-[#C5A059]/25 space-y-2">
          <div className="text-[#E6C987] font-semibold">Prima Sottofazione Aggregata (con autoselezione)</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select value={sfCategory} onChange={(e) => { setSfCategory(e.target.value); setSfEmblemId(suggestEmblemId(e.target.value)); }} className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]">{SUBFACTION_CATEGORIES.map((cat) => (<option key={cat} value={cat}>{cat}</option>))}</select>
            <input value={sfName} onChange={(e) => { const val = e.target.value; setSfName(val); const autoCat = autoDetectSubfactionCategory(val); if (autoCat) { setSfCategory(autoCat); setSfEmblemId(suggestEmblemId(autoCat)); } }} placeholder="es. Dusk Raiders" className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]" />
            <div className="flex items-center gap-2"><HeraldryEmblemSVG emblemId={sfEmblemId} color={color} className="w-8 h-8 shrink-0" /><select value={sfEmblemId} onChange={(e) => setSfEmblemId(e.target.value)} className="flex-1 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]">{EMBLEM_LIBRARY.map((em) => (<option key={em.id} value={em.id}>{em.label}</option>))}</select></div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <button type="button" onClick={handleWikipeizzaAndReview} className="flex-1 py-2.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/50 text-[#E6C987] font-semibold">Importa e revisiona →</button>
          <button type="submit" className="flex-1 py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold">{wikiText.trim()?'Revisiona prima di creare':'Crea Dinastia Subito'}</button>
        </div>
      </form>
    </ModalWrapper>
  );
}

function AddSubfactionModal({ dynasty, onClose, onAdd }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState(SUBFACTION_CATEGORIES[0]);
  const [emblemId, setEmblemId] = useState(suggestEmblemId(SUBFACTION_CATEGORIES[0]));
  const [color, setColor] = useState(dynasty?.color || '#C5A059');
  const [notes, setNotes] = useState('');
  return (
    <ModalWrapper title={`Aggrega Sottofazione — ${dynasty?.name || ''}`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; onAdd({ id: `sf-${crypto.randomUUID()}`, name: name.trim(), category, emblemId, color, notes: notes.trim() }); }} className="space-y-3 text-xs">
        <div><label className="block text-[#C5A059] mb-1">Categoria Horus Heresy</label><select value={category} onChange={(e) => { setCategory(e.target.value); const suggested = suggestEmblemId(e.target.value); setEmblemId(suggested); const found = EMBLEM_LIBRARY.find((x) => x.id === suggested); if (found) setColor(found.defaultColor); }} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]">{SUBFACTION_CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}</select></div>
        <div><label className="block text-[#C5A059] mb-1">Nome della Formazione *</label><input required value={name} onChange={(e) => { const val = e.target.value; setName(val); const autoCat = autoDetectSubfactionCategory(val); if (autoCat) { setCategory(autoCat); setEmblemId(suggestEmblemId(autoCat)); } }} placeholder="es. 418ª Coorte Solar Auxilia" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
        <div><label className="block text-[#C5A059] mb-1">Emblema Araldico</label><div className="flex items-center gap-2.5"><HeraldryEmblemSVG emblemId={emblemId} color={color} className="w-10 h-10 shrink-0" /><select value={emblemId} onChange={(e) => setEmblemId(e.target.value)} className="flex-1 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-2 text-[#E6E0D4]">{EMBLEM_LIBRARY.map((em) => (<option key={em.id} value={em.id}>{em.label}</option>))}</select><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-9 h-9 bg-transparent border-0 cursor-pointer shrink-0" /></div></div>
        <div><label className="block text-[#C5A059] mb-1">Note Narrative</label><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
        <button type="submit" className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold">Aggrega Sottofazione</button>
      </form>
    </ModalWrapper>
  );
}

function AddCharacterModal({ kind, dynasty, onClose, onAdd }) {
  const isUnit = kind === 'unit';
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [subfactionId, setSubfactionId] = useState('');
  const [status, setStatus] = useState('Attivo');
  const [bio, setBio] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    let url; try{({url}=await uploadImageSmart(file,'characters/new',900,0.82))}catch(err){window.alert(err.message);return}
    setImageUrl(url);
  };

  return (
    <ModalWrapper title={isUnit ? 'Nuova Unità Nominativa' : 'Nuovo Personaggio / Comandante'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; onAdd({ id: `${isUnit ? 'unit' : 'char'}-${crypto.randomUUID()}`, kind, dynastyId: dynasty?.id || '', subfactionId: subfactionId || null, name: name.trim(), role: roleTitle.trim() || (isUnit ? 'Unità Nominativa' : 'Ufficiale'), status, imageUrl, bio: bio.trim() || 'In servizio attivo nella Coronid Prohibition Zone.', honors: [], evolution: '' }); }} className="space-y-3 text-xs">
        <div><label className="block text-[#C5A059] mb-1">Nome *</label><input required value={name} onChange={(e) => setName(e.target.value)} placeholder={isUnit ? 'es. 31ª Compagnia Breacher' : 'es. Centurione Hadran Morn'} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div><label className="block text-[#C5A059] mb-1">Ruolo / Titolo</label><input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder={isUnit ? 'es. Fanteria Pesante' : 'es. Rogue Trader Scion'} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
          <div><label className="block text-[#C5A059] mb-1">Stato Operativo</label><select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]">{CHARACTER_STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}</select></div>
        </div>
        <div><label className="block text-[#C5A059] mb-1">Sottofazione di Appartenenza</label><select value={subfactionId} onChange={(e) => setSubfactionId(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"><option value="">Corte Dinastica / Ciurma</option>{(dynasty?.subfactions || []).map((sf) => (<option key={sf.id} value={sf.id}>{sf.name}</option>))}</select></div>
        <div><label className="block text-[#C5A059] mb-1">Foto Miniatura / Ritratto</label><input type="file" accept="image/*" onChange={handlePhoto} className="text-[11px] text-[#9CA3AF]" /></div>
        <div><label className="block text-[#C5A059] mb-1">Biografia / Tratti Distintivi</label><textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
        <button type="submit" className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold">Salva nell'Ordine di Battaglia</button>
      </form>
    </ModalWrapper>
  );
}

function BattleWizardModal({ session, data, onClose, onCreate }) {
  const factionOptions=data.dynasties.map(({id,name})=>({id,name}));




  const realDynastyIds = useMemo(() => new Set(data.dynasties.map((d) => d.id)), [data.dynasties]);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('014.M31');
  const [commanderA, setCommanderA] = useState(session?.dynastyId || factionOptions[0]?.id || '');
  const [alliesA, setAlliesA] = useState([]);
  const [commanderB, setCommanderB] = useState(factionOptions.find(f=>f.id!==commanderA)?.id || '');
  const [alliesB, setAlliesB] = useState([]);
  const [scores,score]=useState(['','','','']);const outcomeKey=verdict160(scores)?.code;

  const [notes, setNotes] = useState('');
  const [customQuote, setCustomQuote] = useState('');
  const [selectedCharIds, setSelectedCharIds] = useState([]);
  const [charStatusUpdates, setCharStatusUpdates] = useState({});
  const [battleImageUrl, setBattleImageUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const sides=[commanderA,...alliesA,commanderB,...alliesB];
  const duplicate=sides.some(x=>!x)||new Set(sides).size!==sides.length || (session?.role==='player'&&!sides.includes(session.dynastyId));
  const eligible=data.characters.filter(c=>sides.includes(c.dynastyId)&&c.status==='Attivo');
  const present=selectedCharIds.filter(id=>eligible.some(c=>c.id===id));
  const isMegabattle = alliesA.length > 0 || alliesB.length > 0;
  const availableNodes = useMemo(
    () => getContactNodesForBattle(data.nodes, [commanderA, ...alliesA], [commanderB, ...alliesB], isMegabattle, realDynastyIds),
    [data.nodes, commanderA, alliesA, commanderB, alliesB, isMegabattle, realDynastyIds]
  );

  const [nodeId, setNodeId] = useState(availableNodes[0]?.id || data.nodes[0]?.id || '');
  useEffect(() => { if (availableNodes.length > 0 && !availableNodes.some((n) => n.id === nodeId)) setNodeId(availableNodes[0].id); }, [availableNodes, nodeId]);

  const selectedNode = availableNodes.find((n) => n.id === nodeId) || availableNodes[0] || data.nodes[0];
  const [subUnitId, setSubUnitId] = useState(selectedNode?.subUnits?.[0]?.id || '');
  useEffect(() => { if (selectedNode?.subUnits?.length && !selectedNode.subUnits.some((su) => su.id === subUnitId)) setSubUnitId(selectedNode.subUnits[0].id); }, [selectedNode, subUnitId]);

  const getFactionName = (id) => factionOptions.find((f) => f.id === id)?.name || 'Forza Ignota';
  const sideALabel = [commanderA, ...alliesA].filter(Boolean).map(getFactionName).join(' + ');
  const sideBLabel = [commanderB, ...alliesB].filter(Boolean).map(getFactionName).join(' + ');

  const winningDynastyCandidates = useMemo(() => {
    const sideIds = (outcomeKey === 'decisive_a' || outcomeKey === 'marginal_a')
      ? [commanderA, ...alliesA]
      : (outcomeKey === 'decisive_b' || outcomeKey === 'marginal_b')
      ? [commanderB, ...alliesB]
      : [];
    return Array.from(new Set(sideIds)).filter((id) => realDynastyIds.has(id));
  }, [outcomeKey, commanderA, alliesA, commanderB, alliesB, realDynastyIds]);







  const outcomeOptions = [
    { key: 'decisive_a', label: `Vittoria Decisiva — ${sideALabel}` },
    { key: 'marginal_a', label: `Vittoria Marginale — ${sideALabel}` },
    { key: 'draw', label: 'Pareggio Tattico / Stallo' },
    { key: 'marginal_b', label: `Vittoria Marginale — ${sideBLabel}` },
    { key: 'decisive_b', label: `Vittoria Decisiva — ${sideBLabel}` }
  ];

  const [uploading,setUploading]=useState(false);
  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); try{const { url } = await uploadImageSmart(file, `battles/new`, 1200, 0.82);
    setBattleImageUrl(url)}catch{window.alert('Caricamento fallito')}finally{setUploading(false)}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!outcomeKey || uploading || !title.trim() || !selectedNode || duplicate || !availableNodes.some(n=>n.id===nodeId)) return;
    setIsGenerating(true);
    const subUnit = selectedNode.subUnits?.find((su) => su.id === subUnitId);
    const outcomeLabel = outcomeOptions.find((o) => o.key === outcomeKey)?.label || outcomeOptions[0].label;

    const resolvedWinnerId=winningDynastyCandidates[0]||'';





    let finalQuote = customQuote.trim();
    if (!finalQuote) {
      const res = await callArchivistAI(
        'battle_quote',
        `Scrivi una sola breve citazione d'archivio (max 25 parole) in stile Horus Heresy Black Books sulla battaglia "${title.trim()}" presso ${selectedNode.name}.`,
        { title: title.trim(), node: selectedNode.name, outcome: outcomeLabel },
        `«Le registrazioni vox di ${selectedNode.name} confermano la ferocia dello scontro tra ${sideALabel} e ${sideBLabel}.»`
      );
      finalQuote = res.text;
    }

    const newBattle = {
      id: `battle-${crypto.randomUUID()}`,
      title: title.trim(),
      date: date.trim() || '014.M31',
      nodeId: selectedNode.id,
      subUnitName: subUnit?.name || '',
      belligerentA: sideALabel,
      belligerentB: sideBLabel,
      outcome: outcomeLabel,
      characterIds: selectedCharIds.filter(id=>eligible.some(c=>c.id===id)),
      mine:true, resolution:{sideA:[commanderA,...alliesA],sideB:[commanderB,...alliesB],outcomeKey,scores,subUnitId,winner:resolvedWinnerId,previousController:subUnit?.controllerId||null,statusChanges:eligible.filter(c=>selectedCharIds.includes(c.id)&&charStatusUpdates[c.id]).map(c=>({id:c.id,before:c.status,after:charStatusUpdates[c.id]}))},
      imageUrl: battleImageUrl,
      quote: finalQuote,
      summary: notes.trim() || `Nel ${date}, presso ${selectedNode.name}${subUnit ? ` (${subUnit.name})` : ''}, ${sideALabel} ha affrontato ${sideBLabel}. Esito: ${outcomeLabel}.`,
      sections: [{ title: 'I. Svolgimento Tattico', content: notes.trim() || `Le manovre condotte presso ${selectedNode.name} hanno mutato il controllo locale.` }]
    };

    setIsGenerating(false);
    onCreate(newBattle, Object.fromEntries(Object.entries(charStatusUpdates).filter(([id])=>newBattle.characterIds.includes(id))));
  };

  return (
    <ModalWrapper title="Registro Battaglie & Megabattle · Nessun trasferimento territoriale" onClose={onClose} wide>
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2"><label className="block text-[#C5A059] mb-1">Titolo della Battaglia *</label><input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="es. Assalto allo Space Hulk Ferrum Maledictum" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
          <div><label className="block text-[#C5A059] mb-1">Data Imperiale</label><input value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 font-mono-imp text-[#E6E0D4]" /></div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded bg-[#101318] border border-[#C5A059]/25 space-y-2">
            <label className="block text-[#C5A059] font-semibold">Schieramento A (Comandante)</label>
            <select value={commanderA} onChange={(e) => setCommanderA(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]">{factionOptions.map((f) => (<option key={f.id} value={f.id}>{f.name}</option>))}</select>
            {alliesA.map((aid, idx) => (<div key={idx} className="flex gap-1.5"><select value={aid} onChange={(e) => setAlliesA((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))} className="flex-1 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6E0D4]">{factionOptions.map((f) => (<option key={f.id} value={f.id}>{f.name}</option>))}</select><button type="button" onClick={() => setAlliesA((prev) => prev.filter((_, i) => i !== idx))} className="px-2 text-red-300">×</button></div>))}
            <button type="button" onClick={() => setAlliesA((prev) => [...prev, factionOptions[0]?.id || ''])} className="text-[11px] text-[#C5A059] hover:underline">+ Alleato (Megabattle)</button>
          </div>
          <div className="p-3 rounded bg-[#101318] border border-[#C5A059]/25 space-y-2">
            <label className="block text-[#C5A059] font-semibold">Avversario — Schieramento B</label>
            <select value={commanderB} onChange={(e) => setCommanderB(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]">{factionOptions.map((f) => (<option key={f.id} value={f.id}>{f.name}</option>))}</select>
            {alliesB.map((aid, idx) => (<div key={idx} className="flex gap-1.5"><select value={aid} onChange={(e) => setAlliesB((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))} className="flex-1 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6E0D4]">{factionOptions.map((f) => (<option key={f.id} value={f.id}>{f.name}</option>))}</select><button type="button" onClick={() => setAlliesB((prev) => prev.filter((_, i) => i !== idx))} className="px-2 text-red-300">×</button></div>))}
            <button type="button" onClick={() => setAlliesB((prev) => [...prev, factionOptions[0]?.id || ''])} className="text-[11px] text-[#C5A059] hover:underline">+ Alleato (Megabattle)</button>
          </div>
        </div>

        {duplicate&&<p role="alert" className="text-red-300">Ogni fazione può comparire una sola volta. Se sei un giocatore, includi la tua dinastia.</p>}<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label className="block text-[#C5A059] mb-1">Nodo Stellare {isMegabattle ? '(Megabattle: tutti i partecipanti)' : '(Solo nodi a contatto)'}</label><select value={nodeId} onChange={(e) => setNodeId(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-2 text-[#E6E0D4]">{availableNodes.length > 0 ? availableNodes.map((n) => (<option key={n.id} value={n.id}>{n.name}</option>)) : (<option value="">Nessun nodo a contatto diretto</option>)}</select></div>
          <div><label className="block text-[#C5A059] mb-1">Sub-Unità / Subsettore Conteso</label><select value={subUnitId} onChange={(e) => setSubUnitId(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-2 text-[#E6E0D4]">{(selectedNode?.subUnits || []).map((su) => (<option key={su.id} value={su.id}>{su.name}</option>))}</select></div>
        </div>

        <Score160 s={scores} set={score}/>











        {data.characters.length > 0 && (
          <div className="space-y-2">
            <ParticipantPicker data={data} sideA={[commanderA,...alliesA]} sideB={[commanderB,...alliesB]} selected={present} onChange={ids=>{
              setSelectedCharIds(ids);
              setCharStatusUpdates(prev=>Object.fromEntries(Object.entries(prev).filter(([id])=>ids.includes(id))));
            }}/>
            {present.length > 0 && (
              <div className="p-2.5 rounded bg-[#101318] border border-[#C5A059]/25 space-y-1.5">
                <div className="text-[11px] text-[#E6C987] font-semibold">Esito Personaggi / Unità (Ferite o Caduti)</div>
                {present.map((cid) => {
                  const ch = eligible.find((x) => x.id === cid);
                  if (!ch) return null;
                  return (
                    <div key={cid} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#D1C9BA] truncate">{ch.name}</span>
                      <select
                        disabled={session?.role!=="admin"&&session?.dynastyId!==ch.dynastyId} value={charStatusUpdates[cid] || ch.status || 'Attivo'}
                        onChange={(e) => setCharStatusUpdates((prev) => ({ ...prev, [cid]: e.target.value }))}
                        className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1 text-[#E6C987]"
                      >
                        {CHARACTER_STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}
                      </select>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div><label className="block text-[#C5A059] mb-1">Riassunto / Punti Chiave della Partita</label><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Inserisci i fatti salienti della battaglia..." className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label className="block text-[#C5A059] mb-1">Citazione / Estratto (opzionale)</label><input value={customQuote} onChange={(e) => setCustomQuote(e.target.value)} placeholder="Lascia vuoto per generazione IA" className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
          <div><label className="block text-[#C5A059] mb-1">Pict-Capture (Foto Battaglia)</label><input type="file" accept="image/*" onChange={handlePhoto} className="text-[11px] text-[#9CA3AF] mt-1" /></div>
        </div>

        <button type="submit" disabled={!outcomeKey || duplicate || uploading || availableNodes.length === 0 || isGenerating} className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] disabled:opacity-40 text-[#0F1115] font-semibold flex items-center justify-center gap-2">
          {isGenerating && <Loader2 className="w-4 h-4" />}
          <span>Convalida e archivia</span>
        </button>
      </form>
    </ModalWrapper>
  );
}

function AddNodeModal({ data, onClose, onAdd }) {
  const [name, setName] = useState('');
  const [nodeCategory, setNodeCategory] = useState('space_hulk_major');
  const [zone, setZone] = useState('Interno Proibito');
  const [description, setDescription] = useState('');
  return (
    <ModalWrapper title="Aggiungi Nuovo Nodo Stellare (GM)" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; const cat = NODE_CATEGORIES.find((c) => c.id === nodeCategory) || NODE_CATEGORIES[0]; const { x, y } = generateFreeCoordinates(data.nodes, data.mapTier || 1); const connections = findNearestNodeIds(x, y, data.nodes, 2); onAdd({ id: `node-${crypto.randomUUID()}`, name: name.trim(), nodeCategory: cat.id, type: cat.label, coords: `CPZ-GM // ${x}.0N - ${y}.0E`, x, y, zone: zone.trim() || 'Interno Proibito', description: description.trim() || 'Settore recentemente cartografato nella Coronid Prohibition Zone.', connections, subUnits: [{ id: `su-${crypto.randomUUID()}-1`, name: 'Settore Primario', controllerId: 'neutral', note: 'Obiettivo strategico.' }, { id: `su-${crypto.randomUUID()}-2`, name: 'Accesso Orbitale', controllerId: 'neutral', note: 'Zona di sbarco.' }] }); }} className="space-y-3 text-xs">
        <div><label className="block text-[#C5A059] mb-1">Nome Nodo *</label><input required value={name} onChange={(e) => setName(e.target.value)} placeholder='es. Hulk "Omen of Iron"' className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
        <div><label className="block text-[#C5A059] mb-1">Tipologia Cartografica</label><select value={nodeCategory} onChange={(e) => setNodeCategory(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]">{NODE_CATEGORIES.map((c) => (<option key={c.id} value={c.id}>{c.label}</option>))}</select></div>
        <div><label className="block text-[#C5A059] mb-1">Settore / Zona</label><input value={zone} onChange={(e) => setZone(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
        <div><label className="block text-[#C5A059] mb-1">Descrizione</label><textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]" /></div>
        <button type="submit" className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold">Posiziona sulla Mappa</button>
      </form>
    </ModalWrapper>
  );
}
function normalizeRoutes(nodes){
 const links=new Map(nodes.map(n=>[n.id,new Set()]));
 for(const n of nodes)for(const id of n.connections||[])if(id!==n.id&&links.has(id)){
   links.get(id).add(n.id);links.get(n.id).add(id);
 }
 return nodes.map(n=>({...n,connections:[...links.get(n.id)]}));
}
function validateBackup(raw){
 if(!raw||!Number.isInteger(raw.schemaVersion)||raw.schemaVersion>SCHEMA_VERSION||raw.schemaVersion<1)throw Error('Versione non supportata');
 for(const k of ['nodes','characters','dynasties','timelineEvents','voxDispatches','battles']){
   if(!Array.isArray(raw[k])||raw[k].some(x=>!x||typeof x.id!=='string'||!x.id)||new Set(raw[k].map(x=>x.id)).size!==raw[k].length)throw Error('Dati non validi: '+k);
 }
 if(!raw.nodes.length||raw.nodes.some(n=>!Number.isFinite(n.x)||!Number.isFinite(n.y)||!Array.isArray(n.subUnits)||!Array.isArray(n.connections)))throw Error('Mappa non valida');
 const dyn=new Set(raw.dynasties.map(d=>d.id));
 if(raw.nodes.some(n=>n.subUnits.some(s=>s.controllerId!=='neutral'&&!dyn.has(s.controllerId)))||raw.characters.some(c=>c.dynastyId&&!dyn.has(c.dynastyId)))throw Error('Dinastia inesistente');
}
export {wikiChapters,mapLabel,parseStructuredPromptOutput,autoDetectSubfactionCategory,suggestEmblemId,getContactNodesForBattle,generateFreeCoordinates,normalizeRoutes,validateBackup,CLEAN_CAMPAIGN_DATA,DEMO_INITIAL_DATA};

function mapLabel(name,zoom){
  const place=name.split(',')[0].trim();
  if(place && place.length<=18 && name.includes(',')) return place;
  if(zoom>=1.7)return name;
  const short={'Hulk "Ferrum Maledictum"':'Ferrum','Saxum Iuramenti':'Saxum','Stazione di Quarantena IV':'Quarantena IV','Cordone Gholem-Ships':'Gholem','Margine di Numinal':'Numinal'};
  return short[name] || (name.length>14?name.slice(0,11)+'…':name);
}