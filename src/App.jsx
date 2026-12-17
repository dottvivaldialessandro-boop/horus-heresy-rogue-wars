import React, { useState, useEffect, useMemo, useRef } from 'react';

// ============================================================================
// ICONE UI INLINE SVG (ZERO DIPENDENZE ESTERNE, 100% COMPATIBILI REACT 18)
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

const Compass = (p) => (
  <SvgIcon {...p}>
    <circle cx="12" cy="12" r="10" />
    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
  </SvgIcon>
);
const BookOpen = (p) => (
  <SvgIcon {...p}>
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </SvgIcon>
);
const Swords = (p) => (
  <SvgIcon {...p}>
    <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5" />
    <line x1="13" y1="19" x2="19" y2="13" />
    <line x1="16" y1="16" x2="20" y2="20" />
    <polyline points="9.5 17.5 21 6 21 3 18 3 6.5 14.5" />
    <line x1="11" y1="19" x2="5" y2="13" />
    <line x1="8" y1="16" x2="4" y2="20" />
  </SvgIcon>
);
const Users = (p) => (
  <SvgIcon {...p}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </SvgIcon>
);
const Clock = (p) => (
  <SvgIcon {...p}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </SvgIcon>
);
const Radio = (p) => (
  <SvgIcon {...p}>
    <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" />
    <path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" />
    <circle cx="12" cy="12" r="2" />
    <path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" />
    <path d="M19.1 4.9C23 8.8 23 15.1 19.1 19" />
  </SvgIcon>
);
const Award = (p) => (
  <SvgIcon {...p}>
    <circle cx="12" cy="8" r="7" />
    <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
  </SvgIcon>
);
const Shield = (p) => (
  <SvgIcon {...p}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </SvgIcon>
);
const Plus = (p) => (
  <SvgIcon {...p}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </SvgIcon>
);
const Sparkles = (p) => (
  <SvgIcon {...p}>
    <path d="M12 3l1.9 5.8L20 10.7l-5.1 3.7 1.9 5.9L12 16.7l-4.8 3.6 1.9-5.9L4 10.7l6.1-1.9L12 3z" />
  </SvgIcon>
);
const X = (p) => (
  <SvgIcon {...p}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </SvgIcon>
);
const Upload = (p) => (
  <SvgIcon {...p}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </SvgIcon>
);
const Camera = (p) => (
  <SvgIcon {...p}>
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </SvgIcon>
);
const RotateCcw = (p) => (
  <SvgIcon {...p}>
    <polyline points="1 4 1 10 7 10" />
    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
  </SvgIcon>
);
const LogIn = (p) => (
  <SvgIcon {...p}>
    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
    <polyline points="10 17 15 12 10 7" />
    <line x1="15" y1="12" x2="3" y2="12" />
  </SvgIcon>
);
const LogOut = (p) => (
  <SvgIcon {...p}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </SvgIcon>
);
const Loader2 = ({ className = 'w-4 h-4', ...p }) => (
  <SvgIcon className={`${className} animate-spin`} {...p}>
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </SvgIcon>
);
const ZoomIn = (p) => (
  <SvgIcon {...p}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="11" y1="8" x2="11" y2="14" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </SvgIcon>
);
const ZoomOut = (p) => (
  <SvgIcon {...p}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </SvgIcon>
);
const Maximize2 = (p) => (
  <SvgIcon {...p}>
    <polyline points="15 3 21 3 21 9" />
    <polyline points="9 21 3 21 3 15" />
    <line x1="21" y1="3" x2="14" y2="10" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </SvgIcon>
);
const MapPin = (p) => (
  <SvgIcon {...p}>
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </SvgIcon>
);
const Trash2 = (p) => (
  <SvgIcon {...p}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </SvgIcon>
);

// ============================================================================
// COSTANTI, SCHEMA VERSIONING E LIBRERIA EMBLEMI ARALDICI HORUS HERESY
// ============================================================================
const SCHEMA_VERSION = 4;
const STORAGE_KEY = 'hh_rogue_wars_state_v4';

const CHARACTER_STATUSES = ['Attivo', 'In sospensione', 'Deceduto'];

const SUBFACTION_CATEGORIES = [
  "Legiones Astartes — I Dark Angels",
  "Legiones Astartes — III Emperor's Children",
  "Legiones Astartes — IV Iron Warriors",
  "Legiones Astartes — V White Scars",
  "Legiones Astartes — VI Space Wolves",
  "Legiones Astartes — VII Imperial Fists",
  "Legiones Astartes — VIII Night Lords",
  "Legiones Astartes — IX Blood Angels",
  "Legiones Astartes — X Iron Hands",
  "Legiones Astartes — XII World Eaters",
  "Legiones Astartes — XIII Ultramarines",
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
  'Altro / Forza Domestica'
];

// Prompt standard da far copiare al giocatore nella propria IA
const FACTION_IMPORT_PROMPT = `Agisci come un Archivista Imperiale e Remembrancer dell'Era dell'Eresia di Horus (31° Millennio).
Rielabora il testo di background della mia dinastia di Rogue Trader qui sotto e restituiscilo ESATTAMENTE in questo formato strutturato (senza testo aggiuntivo prima o dopo):

[DINASTIA]
Nome: ...
Primus: ...
Affiliazione: Lealista | Traditore | Neutrale
Origine: ...
Ammiraglia: ...
Motto: ...
Punto di partenza: ...

[SOTTOFAZIONI]
- Nome formazione | Categoria (es. Legiones Astartes — XIV Death Guard / Dusk Raiders, Solar Auxilia, Questoris Familia / Imperial Knights, Legiones Astartes — XVI Sons of Horus / Luna Wolves, Altro / Forza Domestica)

[PERSONAGGI]
- Nome completo | Ruolo / Titolo | Attivo | In sospensione | Deceduto

[UNITA]
- Nome unità / compagnia | Ruolo / Descrizione breve | Attivo | In sospensione | Deceduto

[WIKI]
# I. Origini e Dottrina
## Sottoparagrafo
Testo in stile enciclopedico Lexicanum / Horus Heresy Black Books...

# II. Forze e Flotta
| Vascello / Unità | Classe / Ruolo | Note |
| --- | --- | --- |
| Nome | Classe | Descrizione |

Ecco il mio testo di partenza:
[INCOLLA QUI IL TUO TESTO]`;

const EMBLEM_LIBRARY = [
  { id: 'rogue_trader', label: 'Astrolabio Rogue Trader', defaultColor: '#C5A059', keywords: ['rogue', 'casa', 'dinastia', 'domestica', 'gefolgschaft'] },
  { id: 'dusk_raiders', label: 'XIV — Dusk Raiders (Guanto/Teschio)', defaultColor: '#9CA3AF', keywords: ['dusk', 'death guard', 'xiv'] },
  { id: 'luna_wolves', label: 'XVI — Luna Wolves (Lupo e Falce Lunare)', defaultColor: '#E5E7EB', keywords: ['luna', 'wolves', 'xvi'] },
  { id: 'sons_of_horus', label: 'XVI — Sons of Horus (Occhio di Horus)', defaultColor: '#3B7A6C', keywords: ['sons of horus', 'horus'] },
  { id: 'alpha_legion', label: 'XX — Alpha Legion (Idra / Catena)', defaultColor: '#2E8B99', keywords: ['alpha', 'xx', 'harrowing'] },
  { id: 'dark_angels', label: 'I — Dark Angels (Spada Alata)', defaultColor: '#991B1B', keywords: ['dark angels'] },
  { id: 'emperors_children', label: "III — Emperor's Children (Ala Palatina)", defaultColor: '#9333EA', keywords: ['emperor', 'children', 'iii'] },
  { id: 'iron_warriors', label: 'IV — Iron Warriors (Maschera di Ferro)', defaultColor: '#94A3B8', keywords: ['iron warriors', 'iv'] },
  { id: 'white_scars', label: 'V — White Scars (Folgore)', defaultColor: '#DC2626', keywords: ['white scars'] },
  { id: 'space_wolves', label: 'VI — Space Wolves (Lupo di Fenris)', defaultColor: '#64748B', keywords: ['space wolves'] },
  { id: 'imperial_fists', label: 'VII — Imperial Fists (Pugno Corazzato)', defaultColor: '#EAB308', keywords: ['imperial fists', 'vii'] },
  { id: 'night_lords', label: 'VIII — Night Lords (Teschio Alato)', defaultColor: '#3B82F6', keywords: ['night lords', 'viii'] },
  { id: 'blood_angels', label: 'IX — Blood Angels (Goccia Alata)', defaultColor: '#B91C1C', keywords: ['blood angels', 'ix'] },
  { id: 'iron_hands', label: 'X — Iron Hands (Mano di Ferro)', defaultColor: '#CBD5E1', keywords: ['iron hands'] },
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

function suggestEmblemId(categoryOrName = '') {
  const lower = String(categoryOrName).toLowerCase();
  for (const emb of EMBLEM_LIBRARY) {
    if (emb.keywords.some((k) => lower.includes(k))) return emb.id;
  }
  return 'rogue_trader';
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
            <line
              key={deg}
              x1="16"
              y1="6.5"
              x2="16"
              y2="10"
              transform={`rotate(${deg} 16 16)`}
            />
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
// UTILITY IMMAGINI E MIGRAZIONE SICURA DELLO SCHEMA
// ============================================================================
function compressImageFile(file, maxSize = 1080, quality = 0.8) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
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
      img.onerror = () => resolve(String(ev.target.result));
      img.src = String(ev.target.result);
    };
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// MAPPA BASE PULITA (SENZA FAZIONI — PRONTA PER IL LANCIO DELLA CAMPAGNA)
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

// ============================================================================
// DATI DEMO PRECARICATI (CASA WALDENSTEIN + CORONID PROHIBITION ZONE)
// ============================================================================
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
        "Impegnato costantemente a dimostrare la fedeltà dei propri guerrieri davanti a un Imperium diffidente, Acastor conduce gli assalti più rischiosi della flotta."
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
      bio: "Principale formazione di linea dei Dusk Raiders di Agathon, guidata dal Centurione Hadran Morn. Specializzata in difesa ostinata e avanzata sotto fuoco pesante.",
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
            subUnits: n.subUnits.map((su, idx) =>
              idx === 0 ? { ...su, controllerId: 'waldenstein' } : su
            )
          }
        : n.id === 'cordone-gholem'
        ? {
            ...n,
            subUnits: n.subUnits.map((su, idx) =>
              idx === 0 ? { ...su, controllerId: 'jhuttlander' } : su
            )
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
      body: "A tutti i comandanti fedeli al Trono nel Coronid Reach: la Casa Waldenstein garantisce asilo logistico e riparazioni presso Saxum Iuramenti e Vespera Tertia a ogni formazione lealista provvista di ruolini verificabili. Qualsiasi vascello battente insegne del Traditore sarà trattato come ostile."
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
          emblemId: d.emblemId || 'rogue_trader',
          bannerUrl: d.bannerUrl || '',
          groupPhotoUrl: d.groupPhotoUrl || '',
          subfactions: Array.isArray(d.subfactions)
            ? d.subfactions.map((sf) => ({
                emblemId: sf.emblemId || suggestEmblemId(sf.category || sf.name),
                color: sf.color || '#C5A059',
                ...sf
              }))
            : [],
          ...d
        }))
      : [],
    characters: Array.isArray(saved.characters)
      ? saved.characters.map((c) => ({
          kind: c.kind || 'character',
          imageUrl: c.imageUrl || '',
          honors: Array.isArray(c.honors) ? c.honors : [],
          ...c
        }))
      : [],
    nodes: Array.isArray(saved.nodes) ? saved.nodes : CLEAN_BASE_NODES,
    battles: Array.isArray(saved.battles)
      ? saved.battles.map((b) => ({ imageUrl: '', ...b }))
      : [],
    timelineEvents: Array.isArray(saved.timelineEvents) ? saved.timelineEvents : [],
    voxDispatches: Array.isArray(saved.voxDispatches) ? saved.voxDispatches : []
  };
}

// ============================================================================
// MOTORE IA ARCHIVISTA & PARSER WIKI (SOTTOPARAGRAFI, TABELLE FLOTTE, ENTITÀ)
// ============================================================================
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
  const spread = mapTier === 1 ? 100 : mapTier === 2 ? 128 : 156;
  const minX = 50 - spread * 0.42;
  const maxX = 50 + spread * 0.42;
  const minY = 50 - spread * 0.4;
  const maxY = 50 + spread * 0.4;

  for (let attempt = 0; attempt < 30; attempt++) {
    const x = Math.round(minX + Math.random() * (maxX - minX));
    const y = Math.round(minY + Math.random() * (maxY - minY));
    const tooClose = existingNodes.some((n) => Math.hypot(n.x - x, n.y - y) < 16);
    if (!tooClose) return { x, y };
  }
  return { x: Math.round(20 + Math.random() * 60), y: Math.round(20 + Math.random() * 60) };
}

function findNearestNodeIds(x, y, existingNodes, count = 2) {
  return [...existingNodes]
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
    .slice(0, count)
    .map((n) => n.id);
}

// Suddivide il testo grezzo in sezioni romane preservando ## / ###
function buildWikiSectionsFromText(rawText = '') {
  const clean = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!clean) return [];

  const lines = clean.split('\n').map((l) => l.trim());
  const sections = [];
  let currentRoman = null;
  let currentBuffer = [];

  const flushBuffer = () => {
    const joined = currentBuffer.join('\n').trim();
    currentBuffer = [];
    if (!joined) return;
    if (currentRoman) {
      currentRoman.content = currentRoman.content
        ? `${currentRoman.content}\n\n${joined}`
        : joined;
    } else {
      currentRoman = {
        title: 'I. Cronache Dinastiche',
        content: joined
      };
      sections.push(currentRoman);
    }
  };

  for (const line of lines) {
    if (!line || line === '---') {
      currentBuffer.push('');
      continue;
    }

    const h1Match = line.match(/^#\s+(.+)$/);
    const romanMatch = line.match(
      /^#+\s*(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX)\.\s*(.+)$/i
    );
    if (h1Match && !romanMatch) {
      flushBuffer();
      currentRoman = {
        title: h1Match[1].trim(),
        content: ''
      };
      sections.push(currentRoman);
      continue;
    }

    if (romanMatch) {
      flushBuffer();
      currentRoman = {
        title: `${romanMatch[1].toUpperCase()}. ${romanMatch[2].trim()}`,
        content: ''
      };
      sections.push(currentRoman);
      continue;
    }

    const h2Match = line.match(/^##\s+(.+)$/);
    if (h2Match) {
      currentBuffer.push(`[SUBH2] ${h2Match[1].trim()}`);
      continue;
    }

    const h3Match = line.match(/^###\s+(.+)$/);
    if (h3Match) {
      currentBuffer.push(`[SUBH3] ${h3Match[1].trim()}`);
      continue;
    }

    currentBuffer.push(line);
  }

  flushBuffer();
  return sections;
}

// Parser prioritario per il formato generato dal Prompt Ufficiale ([DINASTIA], [SOTTOFAZIONI], [PERSONAGGI], [UNITA], [WIKI])
function parseStructuredPromptOutput(rawText = '', defaultColor = '#C5A059') {
  const text = String(rawText || '').replace(/\r\n/g, '\n');
  if (!/\[(DINASTIA|SOTTOFAZIONI|PERSONAGGI|UNITA|WIKI)\]/i.test(text)) {
    return null;
  }

  const getBlock = (tag) => {
    const regex = new RegExp(`\\[${tag}\\]\\s*([\\s\\S]*?)(?=\\n\\[(?:DINASTIA|SOTTOFAZIONI|PERSONAGGI|UNITA|WIKI)\\]|$)`, 'i');
    const match = text.match(regex);
    return match ? match[1].trim() : '';
  };

  const dinBlock = getBlock('DINASTIA');
  const getDinField = (label) => {
    const m = dinBlock.match(new RegExp(`^${label}\\s*:\\s*(.+)$`, 'im'));
    return m ? m[1].trim() : '';
  };

  const extractedName = getDinField('Nome');
  const extractedPrimus = getDinField('Primus');
  const extractedAffiliation = getDinField('Affiliazione');
  const extractedOrigin = getDinField('Origine');
  const extractedFlagship = getDinField('Ammiraglia');
  const extractedMotto = getDinField('Motto');
  const extractedStart = getDinField('Punto di partenza');

  const subfactions = getBlock('SOTTOFAZIONI')
    .split('\n')
    .map((l) => l.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean)
    .map((line, idx) => {
      const [name = '', category = 'Altro / Forza Domestica'] = line.split('|').map((s) => s.trim());
      const embId = suggestEmblemId(`${category} ${name}`);
      const embObj = EMBLEM_LIBRARY.find((e) => e.id === embId);
      return {
        id: `sf-p-${Date.now()}-${idx}`,
        name,
        category,
        emblemId: embId,
        color: embObj?.defaultColor || defaultColor,
        notes: `Contingente aggregato (${category}).`
      };
    });

  const parseEntities = (blockText, kind) =>
    blockText
      .split('\n')
      .map((l) => l.replace(/^[-*]\s*/, '').trim())
      .filter(Boolean)
      .map((line, idx) => {
        const [name = '', role = kind === 'unit' ? 'Unità Nominativa' : 'Comandante', statusRaw = 'Attivo'] = line
          .split('|')
          .map((s) => s.trim());
        const status = CHARACTER_STATUSES.includes(statusRaw) ? statusRaw : 'Attivo';
        return {
          id: `ent-p-${kind}-${Date.now()}-${idx}`,
          kind,
          name,
          role,
          status
        };
      });

  const entities = [
    ...parseEntities(getBlock('PERSONAGGI'), 'character'),
    ...parseEntities(getBlock('UNITA'), 'unit')
  ];

  const wikiBody = getBlock('WIKI') || text;
  const sections = buildWikiSectionsFromText(wikiBody);

  return {
    extractedName,
    extractedPrimus,
    extractedAffiliation,
    extractedOrigin,
    extractedFlagship,
    extractedMotto,
    extractedStart,
    subfactions,
    entities,
    sections
  };
}

// Estrae campi dinastici, sottofazioni, personaggi e unità dal testo senza voci arbitrarie
function extractFieldsAndEntitiesFromWikiText(rawText = '', defaultColor = '#C5A059') {
  const structured = parseStructuredPromptOutput(rawText, defaultColor);
  if (structured) return structured;

  const text = String(rawText || '');
  const lower = text.toLowerCase();

  const dynMatch = text.match(
    /\b(Casa\s+[A-Z][A-Za-zÀ-ÿ'-]+|Flotta\s+[A-Z][A-Za-zÀ-ÿ'-]+(?:\s+[A-Z][A-Za-zÀ-ÿ'-]+)?)\b/
  );
  const extractedName = dynMatch ? dynMatch[1].trim() : '';

  const primusMatch = text.match(
    /(?:Primus|detentore[^:]*):\s*([A-Z][A-Za-zÀ-ÿ'-]+(?:\s+[A-Z][A-Za-zÀ-ÿ'-]+){1,3})/i
  );
  const extractedPrimus = primusMatch ? primusMatch[1].trim() : '';

  const mottoMatch = text.match(/Motto[^:]*:\s*\*?([^*\n—]+)/i);
  const extractedMotto = mottoMatch ? mottoMatch[1].trim() : '';

  const flagshipMatch = text.match(
    /(?:ammiraglia|sede dinastica)[^:]*:\s*(?:Incrociatore[^\n—]*?\*([^*]+)\*|\*([^*]+)\*|([^\n—]+))/i
  );
  const extractedFlagship = flagshipMatch
    ? (flagshipMatch[1] || flagshipMatch[2] || flagshipMatch[3] || '').replace(/\*\*/g, '').trim()
    : '';

  const originMatch = text.match(/Origine[^:]*:\s*([^\n>—*]+)/i);
  const extractedOrigin = originMatch ? originMatch[1].trim() : '';

  const subfactions = [];
  const seenSf = new Set();
  const addSubfaction = (name, category) => {
    const key = `${name.toLowerCase()}|${category.toLowerCase()}`;
    if (seenSf.has(key)) return;
    seenSf.add(key);
    const embId = suggestEmblemId(`${category} ${name}`);
    const embObj = EMBLEM_LIBRARY.find((e) => e.id === embId);
    subfactions.push({
      id: `sf-${Date.now()}-${subfactions.length + 1}`,
      name,
      category,
      emblemId: embId,
      color: embObj?.defaultColor || defaultColor,
      notes: `Contingente citato nella cronaca dinastica (${category}).`
    });
  };

  if (lower.includes('dusk raiders')) {
    addSubfaction('Dusk Raiders (XIV Legione)', 'Legiones Astartes — XIV Death Guard / Dusk Raiders');
  }
  if (lower.includes('luna wolves')) {
    addSubfaction('Luna Wolves (XVI Legione)', 'Legiones Astartes — XVI Sons of Horus / Luna Wolves');
  } else if (lower.includes('sons of horus')) {
    addSubfaction('Sons of Horus (XVI Legione)', 'Legiones Astartes — XVI Sons of Horus / Luna Wolves');
  }
  if (lower.includes('solar auxilia') || lower.includes('418ª coorte') || lower.includes('custodes portae')) {
    addSubfaction('418ª Coorte Solar Auxilia', 'Solar Auxilia');
  }
  if (lower.includes('compagnia della soglia') || lower.includes('cavalieri mendicanti')) {
    addSubfaction('Compagnia della Soglia', 'Questoris Familia / Imperial Knights');
  }
  if (lower.includes('harrowing orphion') || lower.includes('xx legione')) {
    addSubfaction('Harrowing Orphion (XX Legione)', 'Legiones Astartes — XX Alpha Legion');
  }
  if (lower.includes('gefolgschaft')) {
    addSubfaction('Gefolgschaft Dinastica', 'Altro / Forza Domestica');
  }

  const entities = [];
  const seenEnt = new Set();
  const pushEntity = (name, role, kind = 'character', status = 'Attivo') => {
    const cleanName = name.replace(/\*\*/g, '').trim();
    if (!cleanName || cleanName.length < 3) return;
    const key = cleanName.toLowerCase();
    if (seenEnt.has(key)) return;
    seenEnt.add(key);
    entities.push({
      id: `ent-${Date.now()}-${entities.length + 1}`,
      kind,
      name: cleanName,
      role: role.replace(/\*\*/g, '').trim() || (kind === 'unit' ? 'Formazione Nominativa' : 'Comandante'),
      status
    });
  };

  const tableRows = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('|') && l.endsWith('|') && !l.includes('---'));

  for (const row of tableRows) {
    const cols = row
      .slice(1, -1)
      .split('|')
      .map((c) => c.trim());
    if (cols.length >= 2) {
      const col0 = cols[0].toLowerCase();
      if (col0 === 'nome' || col0 === 'formazione') continue;
      const stRaw = (cols[2] || 'Attivo').toLowerCase();
      const status =
        stRaw.includes('dispers') || stRaw.includes('sconosciut') || stRaw.includes('sospension')
          ? 'In sospensione'
          : stRaw.includes('deced')
          ? 'Deceduto'
          : 'Attivo';
      pushEntity(cols[0], cols[1], 'character', status);
    }
  }

  const knownCharacters = [
    ['Frederick von Waldenstein', 'Fondatore e Rogue Trader Primus', 'In sospensione'],
    ['Alexander von Waldenstein', 'Rogue Trader Primus', 'Attivo'],
    ['Mikhail von Waldenstein', 'Legate Marshal della 418ª Coorte', 'Attivo'],
    ['Tanja Mur-han', 'Rogue Trader Scion (Seconda in comando)', 'Attivo'],
    ['Vanja von Waldenstein', 'Rogue Trader Scion (Terza in comando)', 'Attivo'],
    ['Leibniz von Waldenstein', 'Membro del Culto della Morte', 'Attivo'],
    ['Hieronymus-Theta-9', 'Magos del Mechanicum', 'Attivo'],
    ['Edran Veyr', 'Pretore dei Dusk Raiders', 'Attivo'],
    ['Tiber Acastor', 'Pretore dei Luna Wolves', 'Attivo'],
    ['Myron Aletes', 'Pretore della Harrowing Orphion', 'In sospensione'],
    ['Iunia Varro', 'Legate Marshal della 418ª Coorte', 'In sospensione'],
    ['Aldren Valcor', 'Lord Scion della Compagnia della Soglia', 'Attivo'],
    ['Elianor Saye', 'Comandante Nautica', 'Attivo'],
    ['Sabina Holt', 'Comandante Nautica', 'Attivo'],
    ['Livia Soran', 'Comandante Nautica', 'Attivo']
  ];

  for (const [cName, cRole, cStatus] of knownCharacters) {
    if (text.includes(cName)) {
      pushEntity(cName, cRole, 'character', cStatus);
    }
  }

  const titleRegex =
    /\b(?:pretore|centurione|capitano(?:\s+di\s+vascello)?|comandante|magos|legate\s+marshal|lord\s+scion|scion)\s+([A-Z][A-Za-zÀ-ÿ'-]+(?:\s+[A-Z][A-Za-zÀ-ÿ'-]+){0,2})/gi;
  let tMatch;
  while ((tMatch = titleRegex.exec(text)) !== null) {
    const candidate = tMatch[1].trim();
    if (candidate.length > 3) {
      pushEntity(candidate, tMatch[0].split(/\s+/)[0], 'character', 'Attivo');
    }
  }

  const unitMatches =
    text.match(/\b(\d+ª\s+Compagnia[^\n,.]*|418ª\s+Coorte[^\n,.]*|Harrowing\s+Orphion|Compagnia\s+della\s+Soglia)\b/gi) || [];
  for (const u of unitMatches) {
    pushEntity(u, 'Formazione Nominativa', 'unit', 'Attivo');
  }

  return {
    extractedName,
    extractedPrimus,
    extractedMotto,
    extractedFlagship,
    extractedOrigin,
    subfactions,
    entities
  };
}

// ============================================================================
// COMPONENTE CROSS-LINKING WIKI + BLOCCHI STRUTTURATI (SOTTOPARAGRAFI & TABELLE)
// ============================================================================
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
    return {
      regex: new RegExp(`(${escaped.join('|')})`, 'gi'),
      entityMap: map
    };
  }, [entities]);

  if (!safeText) return null;
  if (!regex) return <span>{safeText}</span>;

  const parts = safeText.split(regex);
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
}

function WikiRichBlocks({ content, allEntities, onNavigate }) {
  const blocks = useMemo(() => {
    const raw = String(content || '');
    const lines = raw.split('\n');
    const out = [];
    let i = 0;

    const shipClassRegex =
      /^(incrociatore\s+(?:pesante|leggero|d'assalto)|fregata|grande\s+trasporto|trasporto|nave\s+(?:deposito|officina|ospedale)|vascello\s+ausiliario)/i;

    while (i < lines.length) {
      const line = lines[i].trim();
      if (!line) {
        i++;
        continue;
      }

      if (line.startsWith('[SUBH2] ')) {
        out.push({ type: 'subh2', text: line.replace('[SUBH2] ', '').trim() });
        i++;
        continue;
      }

      if (line.startsWith('[SUBH3] ')) {
        out.push({ type: 'subh3', text: line.replace('[SUBH3] ', '').trim() });
        i++;
        continue;
      }

      if (line.startsWith('|') && line.endsWith('|')) {
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
          const rLine = lines[i].trim();
          if (!rLine.includes('---')) {
            rows.push(
              rLine
                .slice(1, -1)
                .split('|')
                .map((c) => c.replace(/\*\*/g, '').trim())
            );
          }
          i++;
        }
        if (rows.length) {
          out.push({ type: 'table', headers: rows[0], rows: rows.slice(1) });
        }
        continue;
      }

      const next1 = lines[i + 1]?.trim() || '';
      const next2 = lines[i + 2]?.trim() || '';
      if (
        line.length <= 45 &&
        !line.endsWith('.') &&
        shipClassRegex.test(next1) &&
        next2.length > 0
      ) {
        const fleetRows = [];
        while (i < lines.length) {
          const shipName = lines[i]?.trim() || '';
          const shipRole = lines[i + 1]?.trim() || '';
          if (!shipName || !shipClassRegex.test(shipRole)) break;
          i += 2;
          const descParts = [];
          while (i < lines.length && lines[i].trim() !== '') {
            const cand = lines[i].trim();
            const candNext = lines[i + 1]?.trim() || '';
            if (cand.length <= 45 && !cand.endsWith('.') && shipClassRegex.test(candNext)) {
              break;
            }
            descParts.push(cand);
            i++;
          }
          fleetRows.push([shipName.replace(/\*\*/g, ''), shipRole, descParts.join(' ')]);
          while (i < lines.length && lines[i].trim() === '') i++;
        }
        if (fleetRows.length >= 2) {
          out.push({
            type: 'table',
            headers: ['Vascello / Unità', 'Classe / Ruolo', 'Note & Impiego'],
            rows: fleetRows
          });
          continue;
        }
      }

      out.push({ type: 'paragraph', text: line.replace(/\*\*/g, '') });
      i++;
    }

    return out;
  }, [content]);

  return (
    <div className="space-y-3">
      {blocks.map((blk, idx) => {
        if (blk.type === 'subh2') {
          return (
            <h4
              key={idx}
              className="font-imperial text-base font-semibold text-[#F3DFB1] pt-2 border-b border-[#C5A059]/15 pb-1"
            >
              {blk.text}
            </h4>
          );
        }
        if (blk.type === 'subh3') {
          return (
            <h5 key={idx} className="font-mono-imp text-xs uppercase tracking-wider text-[#C5A059] pt-1">
              {blk.text}
            </h5>
          );
        }
        if (blk.type === 'table') {
          return (
            <div key={idx} className="overflow-x-auto rounded-lg border border-[#C5A059]/30 bg-[#101318]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#1C2028] border-b border-[#C5A059]/30 text-[#E6C987] font-imperial">
                    {blk.headers.map((h, hIdx) => (
                      <th key={hIdx} className="px-3 py-2 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C5A059]/15">
                  {blk.rows.map((r, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#171B22]">
                      {r.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-3 py-2 align-top ${
                            cIdx === 0 ? 'font-semibold text-[#F3DFB1]' : 'text-[#D1C9BA]'
                          }`}
                        >
                          <WikiText text={cell} entities={allEntities} onNavigate={onNavigate} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return (
          <p key={idx} className="text-sm text-[#D1C9BA] leading-relaxed">
            <WikiText text={blk.text} entities={allEntities} onNavigate={onNavigate} />
          </p>
        );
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
    <span
      className={`inline-flex items-center rounded border font-mono-imp uppercase tracking-wider ${styles} ${
        large ? 'px-2.5 py-1 text-xs' : 'px-1.5 py-0.5 text-[10px]'
      }`}
    >
      {status || 'Attivo'}
    </span>
  );
}

// ============================================================================
// APP PRINCIPALE
// ============================================================================
export default function App() {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return migrateCampaignData(JSON.parse(saved));
    } catch {
      // Fallback
    }
    return DEMO_INITIAL_DATA;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Gestione silenziosa in caso di quota localStorage piena
    }
  }, [data]);

  const [session, setSession] = useState({ role: 'admin', label: 'Admin (GM)' });
  const role = session?.role || 'guest';
  const isLoggedIn = role === 'admin' || role === 'player';

  const [activeTab, setActiveTab] = useState('map');
  const [selectedNodeId, setSelectedNodeId] = useState(() => data.nodes[0]?.id || '');
  const [selectedDynastyId, setSelectedDynastyId] = useState(() => data.dynasties[0]?.id || '');
  const [selectedBattleId, setSelectedBattleId] = useState(() => data.battles[0]?.id || '');
  const [selectedCharId, setSelectedCharId] = useState(() => data.characters[0]?.id || '');

  // Modali
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showDynastyWizard, setShowDynastyWizard] = useState(false);
  const [showSubfactionModal, setShowSubfactionModal] = useState(false);
  const [charModalKind, setCharModalKind] = useState(null);
  const [showBattleWizard, setShowBattleWizard] = useState(false);
  const [showAddNodeModal, setShowAddNodeModal] = useState(false);

  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3800);
  };

  useEffect(() => {
    if (data.nodes.length && !data.nodes.some((n) => n.id === selectedNodeId)) {
      setSelectedNodeId(data.nodes[0].id);
    }
    if (data.dynasties.length && !data.dynasties.some((d) => d.id === selectedDynastyId)) {
      setSelectedDynastyId(data.dynasties[0].id);
    } else if (!data.dynasties.length && selectedDynastyId) {
      setSelectedDynastyId('');
    }
    if (data.battles.length && !data.battles.some((b) => b.id === selectedBattleId)) {
      setSelectedBattleId(data.battles[0].id);
    } else if (!data.battles.length && selectedBattleId) {
      setSelectedBattleId('');
    }
    if (data.characters.length && !data.characters.some((c) => c.id === selectedCharId)) {
      setSelectedCharId(data.characters[0].id);
    } else if (!data.characters.length && selectedCharId) {
      setSelectedCharId('');
    }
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
    if (entity.type === 'dynasty') {
      setSelectedDynastyId(entity.id);
      setActiveTab('wiki');
    } else if (entity.type === 'character') {
      setSelectedCharId(entity.id);
      setActiveTab('characters');
    } else if (entity.type === 'node') {
      setSelectedNodeId(entity.id);
      setActiveTab('map');
    } else if (entity.type === 'battle') {
      setSelectedBattleId(entity.id);
      setActiveTab('battles');
    }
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
      showToast('Backup JSON completo della campagna esportato.');
    } catch {
      showToast('Impossibile esportare il backup.', 'error');
    }
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setData(migrateCampaignData(parsed));
        showToast('Backup importato e migrato con successo.');
      } catch {
        showToast('File di backup JSON non valido.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora
    }
    setData(DEMO_INITIAL_DATA);
    setShowResetModal(false);
    showToast('Archivio ripristinato alla demo Casa Waldenstein.', 'info');
  };

  const handleLaunchCleanCampaign = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora
    }
    setData(CLEAN_CAMPAIGN_DATA);
    setShowResetModal(false);
    showToast('Campagna avviata in modalità pulita: mappa pronta per le iscrizioni.', 'info');
  };

  const navItems = [
    { id: 'map', label: 'Mappa', fullLabel: 'Mappa Stellare', icon: Compass },
    { id: 'wiki', label: 'Wiki', fullLabel: 'Wiki Dinastie', icon: BookOpen },
    { id: 'battles', label: 'Battaglie', fullLabel: 'Cronache & Battaglie', icon: Swords },
    { id: 'characters', label: 'OdB', fullLabel: 'Personaggi & Unità', icon: Users },
    { id: 'timeline', label: 'Cronologia', fullLabel: 'Cronologia', icon: Clock },
    { id: 'vox', label: 'Vox', fullLabel: 'Dispacci Vox', icon: Radio }
  ];

  return (
    <div className="min-h-screen bg-[#0D0F14] text-[#E6E0D4] flex flex-col selection:bg-[#C5A059]/30">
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

      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-[70] max-w-sm px-4 py-3 rounded-lg border shadow-2xl text-xs font-medium backdrop-blur-md ${
            toast.type === 'error'
              ? 'bg-[#2A1215]/95 border-[#8A1C1C] text-red-200'
              : toast.type === 'info'
              ? 'bg-[#161B24]/95 border-[#C5A059]/60 text-[#E6C987]'
              : 'bg-[#13221C]/95 border-emerald-500/50 text-emerald-200'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#12151B]/95 backdrop-blur-md border-b border-[#C5A059]/30">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#1A1E27] border border-[#C5A059]/60 flex items-center justify-center shrink-0 shadow-inner">
              <HeraldryEmblemSVG emblemId="rogue_trader" color="#C5A059" className="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <h1 className="font-imperial text-sm sm:text-lg font-bold tracking-wider text-[#E6C987] truncate">
                HORUS HERESY: ROGUE WARS
              </h1>
              <p className="font-mono-imp text-[9px] sm:text-[11px] text-[#9CA3AF] uppercase tracking-widest truncate">
                Una campagna narrativa di Horus Heresy · Coronid Prohibition Zone
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {role === 'admin' && (
              <div className="hidden md:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="px-2.5 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/30 text-[11px] font-mono-imp text-[#E6C987] transition-colors"
                >
                  Backup
                </button>
                <label className="px-2.5 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/30 text-[11px] font-mono-imp text-[#9CA3AF] hover:text-[#E6E0D4] cursor-pointer transition-colors">
                  Importa
                  <input type="file" accept="application/json" onChange={handleImportBackup} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => setShowResetModal(true)}
                  className="p-1.5 rounded bg-[#1C2028] hover:bg-[#8A1C1C]/30 border border-[#C5A059]/30 text-[#C5A059] transition-colors"
                  title="Gestione Lancio Campagna / Reset"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            )}

            {isLoggedIn ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowLoginModal(true)}
                  className="px-2.5 py-1.5 rounded bg-[#1C2028] border border-[#C5A059]/40 text-[11px] font-mono-imp text-[#E6C987] max-w-[130px] sm:max-w-[200px] truncate"
                  title="Cambia profilo / ruolo"
                >
                  {role === 'admin' ? 'GM Admin' : session.label}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSession(null);
                    showToast('Modalità Visitatore Pubblico (sola lettura).', 'info');
                  }}
                  className="p-2 rounded bg-[#1C2028] hover:bg-[#8A1C1C]/30 border border-[#C5A059]/30 text-[#9CA3AF] hover:text-[#E6E0D4]"
                  title="Esci (Modalità Esterna)"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="px-3 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Accedi</span>
              </button>
            )}
          </div>
        </div>

        <div className="border-t border-[#C5A059]/15 bg-[#0F1218]">
          <div className="max-w-7xl mx-auto px-2 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar py-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded text-xs font-medium whitespace-nowrap transition-all shrink-0 ${
                    active
                      ? 'bg-[#C5A059]/20 text-[#F3DFB1] border border-[#C5A059]/60 shadow-sm'
                      : 'text-[#9CA3AF] hover:text-[#E6E0D4] hover:bg-[#1A1E27] border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">{item.label}</span>
                  <span className="hidden sm:inline">{item.fullLabel}</span>
                </button>
              );
            })}
            {role === 'admin' && (
              <button
                type="button"
                onClick={() => setShowResetModal(true)}
                className="md:hidden ml-auto px-2.5 py-2 rounded text-[11px] font-mono-imp text-[#C5A059] bg-[#1C2028] border border-[#C5A059]/30 shrink-0"
              >
                GM Tools
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {activeTab === 'map' && (
          <StarMapSection
            data={data}
            setData={setData}
            role={role}
            selectedNodeId={selectedNodeId}
            setSelectedNodeId={setSelectedNodeId}
            onOpenAddNode={() => setShowAddNodeModal(true)}
            onSelectBattle={(id) => {
              setSelectedBattleId(id);
              setActiveTab('battles');
            }}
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
          <BattlesSection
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
            isLoggedIn={isLoggedIn}
            selectedCharId={selectedCharId}
            setSelectedCharId={setSelectedCharId}
            allEntities={allEntities}
            onNavigate={handleCrossLinkNavigate}
            onSelectBattle={(id) => {
              setSelectedBattleId(id);
              setActiveTab('battles');
            }}
            showToast={showToast}
          />
        )}

        {activeTab === 'timeline' && (
          <TimelineSection
            data={data}
            setData={setData}
            role={role}
            isLoggedIn={isLoggedIn}
            allEntities={allEntities}
            onNavigate={handleCrossLinkNavigate}
            onSelectBattle={(id) => {
              setSelectedBattleId(id);
              setActiveTab('battles');
            }}
            showToast={showToast}
          />
        )}

        {activeTab === 'vox' && (
          <VoxSection
            data={data}
            setData={setData}
            role={role}
            session={session}
            isLoggedIn={isLoggedIn}
            allEntities={allEntities}
            onNavigate={handleCrossLinkNavigate}
            showToast={showToast}
          />
        )}
      </main>

      <footer className="border-t border-[#C5A059]/20 bg-[#0A0C10] py-4 px-4 text-center">
        <div className="max-w-5xl mx-auto space-y-1">
          <p className="font-imperial text-xs text-[#C5A059] tracking-wider">
            HORUS HERESY: ROGUE WARS — Campagna Narrativa Amatoriale di Gruppo (Coronid Prohibition Zone)
          </p>
          <p className="text-[11px] text-[#6B7280] leading-relaxed">
            Disclaimer: Questo portale è un progetto fan-made non ufficiale e senza scopo di lucro dedicato al gioco da tavolo Warhammer: The Horus Heresy. Tutti i marchi, nomi, fazioni, ambientazioni e proprietà intellettuali ufficiali appartengono a Games Workshop Limited.
          </p>
        </div>
      </footer>

      {showLoginModal && (
        <LoginModal
          data={data}
          onClose={() => setShowLoginModal(false)}
          onLogin={(newSession) => {
            setSession(newSession);
            setShowLoginModal(false);
            showToast(`Accesso effettuato come ${newSession.label}.`);
          }}
        />
      )}

      {showResetModal && (
        <ModalWrapper title="Strumenti GM — Stato Campagna & Backup" onClose={() => setShowResetModal(false)}>
          <div className="space-y-4 text-xs text-[#D1C9BA]">
            <p>
              Scegli se avviare la campagna in <strong>Modalità Lancio Pulita</strong> (solo la mappa base della Coronid Prohibition Zone senza fazioni, pronta per le iscrizioni progressive dei giocatori) oppure ripristinare i dati demo di <strong>Casa Waldenstein</strong>.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleLaunchCleanCampaign}
                className="p-3 rounded-lg bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/50 text-left space-y-1"
              >
                <div className="font-imperial text-sm text-[#E6C987] font-semibold">Avvia Campagna Pulita</div>
                <p className="text-[11px] text-[#9CA3AF]">
                  Mappa base senza fazioni: i nodi si popoleranno automaticamente tramite i Wizard dei giocatori.
                </p>
              </button>
              <button
                type="button"
                onClick={handleResetDemo}
                className="p-3 rounded-lg bg-[#1C2028] hover:bg-[#8A1C1C]/30 border border-[#8A1C1C]/50 text-left space-y-1"
              >
                <div className="font-imperial text-sm text-red-200 font-semibold">Ripristina Demo Waldenstein</div>
                <p className="text-[11px] text-[#9CA3AF]">
                  Ricarica Casa Waldenstein, Flotta Jhuttlander e la battaglia di esempio.
                </p>
              </button>
            </div>
            <div className="pt-3 border-t border-[#C5A059]/20 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="px-3 py-2 rounded bg-[#C5A059] text-[#0F1115] font-semibold"
              >
                Esporta Backup JSON
              </button>
              <label className="px-3 py-2 rounded bg-[#1C2028] border border-[#C5A059]/40 text-[#E6C987] cursor-pointer">
                Importa Backup JSON
                <input type="file" accept="application/json" onChange={handleImportBackup} className="hidden" />
              </label>
            </div>
          </div>
        </ModalWrapper>
      )}

      {showDynastyWizard && (
        <DynastyWizardModal
          data={data}
          onClose={() => setShowDynastyWizard(false)}
          showToast={showToast}
          onCreate={(newDynasty, extractedChars, nodeAction) => {
            setData((prev) => {
              let updatedNodes = [...prev.nodes];
              if (nodeAction?.type === 'create_node' && nodeAction.node) {
                const newNode = nodeAction.node;
                updatedNodes = updatedNodes.map((n) =>
                  newNode.connections.includes(n.id)
                    ? { ...n, connections: Array.from(new Set([...n.connections, newNode.id])) }
                    : n
                );
                updatedNodes.push(newNode);
              } else if (nodeAction?.type === 'claim_existing' && nodeAction.nodeId) {
                updatedNodes = updatedNodes.map((n) => {
                  if (n.id !== nodeAction.nodeId) return n;
                  const nextSubUnits = n.subUnits.map((su, idx) =>
                    idx === 0 && su.controllerId === 'neutral'
                      ? { ...su, controllerId: newDynasty.id, note: `Testa di ponte iniziale di ${newDynasty.name}.` }
                      : su
                  );
                  return { ...n, subUnits: nextSubUnits };
                });
              }

              const launchEvent = {
                id: `tl-dyn-${Date.now()}`,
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
        <AddSubfactionModal
          dynasty={data.dynasties.find((d) => d.id === selectedDynastyId)}
          onClose={() => setShowSubfactionModal(false)}
          onAdd={(newSf) => {
            setData((prev) => ({
              ...prev,
              dynasties: prev.dynasties.map((d) =>
                d.id === selectedDynastyId ? { ...d, subfactions: [...d.subfactions, newSf] } : d
              )
            }));
            setShowSubfactionModal(false);
            showToast(`Sottofazione "${newSf.name}" aggregata.`);
          }}
        />
      )}

      {charModalKind && selectedDynastyId && (
        <AddCharacterModal
          kind={charModalKind}
          dynasty={data.dynasties.find((d) => d.id === selectedDynastyId)}
          onClose={() => setCharModalKind(null)}
          onAdd={(newChar) => {
            setData((prev) => ({ ...prev, characters: [...prev.characters, newChar] }));
            setSelectedCharId(newChar.id);
            setCharModalKind(null);
            showToast(
              `${charModalKind === 'unit' ? 'Unità' : 'Personaggio'} "${newChar.name}" aggiunto all'Ordine di Battaglia.`
            );
          }}
        />
      )}

      {showBattleWizard && (
        <BattleWizardModal
          data={data}
          onClose={() => setShowBattleWizard(false)}
          onCreate={(newBattle, statusUpdates) => {
            setData((prev) => ({
              ...prev,
              battles: [newBattle, ...prev.battles],
              characters: prev.characters.map((c) =>
                statusUpdates[c.id] ? { ...c, status: statusUpdates[c.id] } : c
              )
            }));
            setSelectedBattleId(newBattle.id);
            setActiveTab('battles');
            setShowBattleWizard(false);
            showToast(`Cronaca Wiki "${newBattle.title}" archiviata!`);
          }}
        />
      )}

      {showAddNodeModal && (
        <AddNodeModal
          data={data}
          onClose={() => setShowAddNodeModal(false)}
          onAdd={(newNode) => {
            setData((prev) => ({
              ...prev,
              nodes: [
                ...prev.nodes.map((n) =>
                  newNode.connections.includes(n.id)
                    ? { ...n, connections: Array.from(new Set([...n.connections, newNode.id])) }
                    : n
                ),
                newNode
              ]
            }));
            setSelectedNodeId(newNode.id);
            setShowAddNodeModal(false);
            showToast(`Nodo "${newNode.name}" aggiunto alla Mappa Stellare.`);
          }}
        />
      )}
    </div>
  );
}

// ============================================================================
// SEZIONE 1: MAPPA STELLARE INTERATTIVA (ESPANDIBILE + LEGGENDA + SPACE HULK)
// ============================================================================
function MapNodeIconSVG({ category, color, isPreview = false }) {
  const s = isPreview ? 1 : 0.36;
  const sw = isPreview ? 1.8 : 2.1;
  return (
    <g transform={`scale(${s})`} stroke={color} strokeWidth={sw} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {category === 'space_hulk_minor' && (
        <>
          <polygon points="-6,-3 1,-6 6,-1 4,5 -4,4" fill="#12151B" />
          <line x1="-3" y1="-1" x2="3" y2="2" />
          <circle cx="-1" cy="1" r="1.2" fill={color} />
        </>
      )}
      {category === 'space_hulk_major' && (
        <>
          <polygon points="-8,-4 -1,-8 7,-5 9,2 3,8 -6,6 -9,1" fill="#12151B" />
          <polygon points="-4,-2 2,-4 5,1 -1,4" fill={color} opacity="0.35" />
          <line x1="-7" y1="0" x2="7" y2="-1" />
          <line x1="0" y1="-7" x2="2" y2="7" />
        </>
      )}
      {category === 'space_hulk_colossal' && (
        <>
          <circle cx="0" cy="0" r="10.8" strokeDasharray="2.5 2" opacity="0.65" />
          <polygon points="-9,-5 -3,-9 5,-8 10,-2 8,6 1,9 -7,7 -10,1" fill="#12151B" />
          <polygon points="-5,-3 3,-5 6,2 -2,5 -6,1" fill={color} opacity="0.45" />
          <line x1="-8" y1="-1" x2="8" y2="2" />
          <line x1="-2" y1="-8" x2="3" y2="8" />
          <circle cx="0" cy="0" r="2" fill={color} />
        </>
      )}
      {category === 'forge_world' && (
        <>
          <circle cx="0" cy="0" r="7.5" fill="#12151B" strokeDasharray="3 1.5" />
          <circle cx="0" cy="0" r="3.2" fill={color} opacity="0.45" />
        </>
      )}
      {category === 'fortress_asteroid' && (
        <>
          <polygon points="0,-9 8,-4 8,4 0,9 -8,4 -8,-4" fill="#12151B" />
          <polygon points="0,-4 4,0 0,4 -4,0" fill={color} />
        </>
      )}
      {category === 'quarantine_station' && (
        <>
          <rect x="-6.5" y="-6.5" width="13" height="13" fill="#12151B" />
          <line x1="-9" y1="0" x2="9" y2="0" />
          <line x1="0" y1="-9" x2="0" y2="9" />
        </>
      )}
      {category === 'warp_anomaly' && (
        <>
          <path d="M-7,0 C-4,-8 4,-8 7,0 C4,8 -4,8 -7,0 Z" fill="#12151B" strokeDasharray="2 1.5" />
          <circle cx="0" cy="0" r="2.5" fill={color} />
        </>
      )}
      {category === 'astropathic_relay' && (
        <>
          <polygon points="0,-9 3,-2 9,0 3,2 0,9 -3,2 -9,0 -3,-2" fill="#12151B" />
          <circle cx="0" cy="0" r="2" fill={color} />
        </>
      )}
      {![
        'space_hulk_minor',
        'space_hulk_major',
        'space_hulk_colossal',
        'forge_world',
        'fortress_asteroid',
        'quarantine_station',
        'warp_anomaly',
        'astropathic_relay'
      ].includes(category) && (
        <>
          <circle cx="0" cy="0" r="7.5" fill="#12151B" />
          <ellipse cx="0" cy="0" rx="10" ry="3.2" opacity="0.65" />
        </>
      )}
    </g>
  );
}

function StarMapSection({
  data,
  setData,
  role,
  selectedNodeId,
  setSelectedNodeId,
  onOpenAddNode,
  onSelectBattle,
  showToast
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const selectedNode = data.nodes.find((n) => n.id === selectedNodeId) || data.nodes[0];
  const nodeBattles = data.battles.filter((b) => b.nodeId === selectedNode?.id);

  const getNodeController = (node) => {
    const counts = {};
    (node.subUnits || []).forEach((su) => {
      if (su.controllerId && su.controllerId !== 'neutral') {
        counts[su.controllerId] = (counts[su.controllerId] || 0) + 1;
      }
    });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return { label: 'Neutrale', color: '#9CA3AF', contested: false };
    if (entries.length > 1 && entries[0][1] === entries[1][1]) {
      return { label: 'Conteso', color: '#DC2626', contested: true };
    }
    const dyn = data.dynasties.find((d) => d.id === entries[0][0]);
    return {
      label: dyn?.name || 'Controllato',
      color: dyn?.color || '#C5A059',
      contested: entries.length > 1
    };
  };

  const handleExpandMap = () => {
    const nextTier = (data.mapTier || 1) + 1;
    const balancedPool = [
      {
        name: `Kaelen-Aethel ${nextTier === 2 ? 'Prime' : 'Minor'}`,
        nodeCategory: 'imperial_world',
        type: 'Mondo Imperiale / Osservatorio',
        zone: `Anello Esterno ${nextTier}`,
        description: 'Mondo fortificato lungo i corridoi di rifornimento dei Coronid Deeps con antiche postazioni auspex.'
      },
      {
        name: `Forgia Korvax-${nextTier}09`,
        nodeCategory: 'forge_world',
        type: 'Mondo Forgia (Mechanicum)',
        zone: `Anello Esterno ${nextTier}`,
        description: 'Fonderie e bacini automatizzati del Mechanicum attivi nonostante le interferenze della Zona Proibita.'
      },
      {
        name: `Bastione Draken-${nextTier}`,
        nodeCategory: 'fortress_asteroid',
        type: 'Asteroide-Fortezza (Star Fort)',
        zone: `Anello Esterno ${nextTier}`,
        description: 'Asteroide corazzato armato con batterie macro-cannone e torri di guardia orbitale.'
      },
      {
        name: `Stazione Vespera-Nord ${nextTier}`,
        nodeCategory: 'quarantine_station',
        type: 'Stazione di Quarantena / Orbitale',
        zone: `Anello Esterno ${nextTier}`,
        description: 'Avamposto di controllo del perimetro con banchine di attracco parzialmente intatte.'
      },
      {
        name: `Faro Astropatico Caelum-${nextTier}`,
        nodeCategory: 'astropathic_relay',
        type: 'Faro Astropatico / Rotta',
        zone: `Anello Esterno ${nextTier}`,
        description: 'Stazione ripetitrice lungo una rotta alternativa verso il Dominio di Agathon.'
      },
      {
        name: `Hulk "Omen ${nextTier === 2 ? 'Secundus' : 'Tertius'}"`,
        nodeCategory: nextTier === 2 ? 'space_hulk_colossal' : 'space_hulk_minor',
        type: nextTier === 2 ? 'Space Hulk — Classe Colossale' : 'Space Hulk — Classe Minore',
        zone: `Anello Esterno ${nextTier}`,
        description: 'Conglomerato di scafi derivanti dal Warp, ricco di reliquie, arsenali sigillati e minacce Zone Mortalis.'
      }
    ];

    const newNodes = [];
    const workingNodes = [...data.nodes];

    for (let i = 0; i < 3; i++) {
      const template = balancedPool[(nextTier + i) % balancedPool.length];
      const { x, y } = generateFreeCoordinates(workingNodes, nextTier);
      const connections = findNearestNodeIds(x, y, workingNodes, 2);
      const created = {
        id: `exp-${nextTier}-${i}-${Date.now()}`,
        name: template.name,
        nodeCategory: template.nodeCategory,
        type: template.type,
        coords: `CPZ-E${nextTier} // ${x}.4N - ${y}.8E`,
        x,
        y,
        zone: template.zone,
        description: template.description,
        connections,
        subUnits: [
          { id: `su-e-${Date.now()}-${i}-1`, name: 'Settore Principale', controllerId: 'neutral', note: 'Obiettivo strategico.' },
          { id: `su-e-${Date.now()}-${i}-2`, name: 'Avamposto Periferico', controllerId: 'neutral', note: 'Area contendibile.' }
        ]
      };
      newNodes.push(created);
      workingNodes.push(created);
    }

    setData((prev) => ({
      ...prev,
      mapTier: nextTier,
      nodes: [
        ...prev.nodes.map((existing) => {
          const linked = newNodes.filter((nn) => nn.connections.includes(existing.id)).map((nn) => nn.id);
          return linked.length
            ? { ...existing, connections: Array.from(new Set([...existing.connections, ...linked])) }
            : existing;
        }),
        ...newNodes
      ]
    }));
    showToast(`Mappa stellare espansa all'Anello ${nextTier} con 3 nuovi nodi bilanciati.`);
  };

  const handleChangeSubUnitController = (subUnitId, newControllerId) => {
    if (role !== 'admin' || !selectedNode) return;
    setData((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === selectedNode.id
          ? {
              ...n,
              subUnits: n.subUnits.map((su) =>
                su.id === subUnitId ? { ...su, controllerId: newControllerId } : su
              )
            }
          : n
      )
    }));
    showToast('Controllo sub-unità aggiornato.');
  };

  const baseSpan = data.mapTier === 1 ? 100 : data.mapTier === 2 ? 130 : 160;
  const vbW = baseSpan / zoom;
  const vbH = baseSpan / zoom;
  const vbX = 50 - vbW / 2 - pan.x;
  const vbY = 50 - vbH / 2 - pan.y;

  const handlePointerDown = (e) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };
  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const dx = ((e.clientX - dragStart.current.x) / 4) / zoom;
    const dy = ((e.clientY - dragStart.current.y) / 4) / zoom;
    setPan({ x: dragStart.current.panX + dx, y: dragStart.current.panY + dy });
  };
  const handlePointerUp = () => setIsDragging(false);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-8 bg-[#12151B] border border-[#C5A059]/30 rounded-lg overflow-hidden flex flex-col">
        <div className="px-4 py-3 bg-[#181C24] border-b border-[#C5A059]/25 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-imperial text-sm sm:text-base text-[#E6C987] tracking-wide">
              CARTA ASTRO-CARTOGRAFICA — CORONID PROHIBITION ZONE
            </h2>
            <p className="font-mono-imp text-[10px] text-[#9CA3AF]">
              ANELLO SETTORE {data.mapTier || 1} · {data.nodes.length} NODI RILEVATI · {data.dynasties.length} DINASTIE ATTIVE
            </p>
          </div>
          {role === 'admin' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExpandMap}
                className="px-2.5 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987]"
              >
                + Espandi Mappa
              </button>
              <button
                type="button"
                onClick={onOpenAddNode}
                className="px-2.5 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Nuovo Nodo
              </button>
            </div>
          )}
        </div>

        <div className="sm:hidden p-2.5 bg-[#0F1218] border-b border-[#C5A059]/20 flex items-center gap-2">
          <span className="font-mono-imp text-[10px] text-[#C5A059] uppercase shrink-0">Nodo:</span>
          <select
            value={selectedNode?.id || ''}
            onChange={(e) => setSelectedNodeId(e.target.value)}
            className="flex-1 bg-[#161920] border border-[#C5A059]/30 rounded px-2 py-1.5 text-xs text-[#E6E0D4]"
          >
            {data.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} ({n.type})
              </option>
            ))}
          </select>
        </div>

        <div
          className={`relative flex-1 min-h-[340px] sm:min-h-[520px] cogitator-grid select-none overflow-hidden ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <div className="absolute top-3 right-3 z-10 flex flex-col gap-1 bg-[#12151B]/90 border border-[#C5A059]/35 rounded p-1 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.25).toFixed(2))))}
              className="p-1.5 text-[#E6C987] hover:bg-[#1C2028] rounded"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.25).toFixed(2))))}
              className="p-1.5 text-[#E6C987] hover:bg-[#1C2028] rounded"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="p-1.5 text-[#9CA3AF] hover:text-[#E6C987] hover:bg-[#1C2028] rounded"
              title="Centra Mappa"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          <svg
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-[340px] sm:h-[520px] touch-none"
          >
            <circle cx="50" cy="50" r="26" fill="none" stroke="#C5A059" strokeOpacity="0.16" strokeWidth="0.3" />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="#8A1C1C"
              strokeOpacity="0.45"
              strokeWidth="0.45"
              strokeDasharray="2 1.5"
            />
            {data.mapTier >= 2 && (
              <circle
                cx="50"
                cy="50"
                r="58"
                fill="none"
                stroke="#C5A059"
                strokeOpacity="0.22"
                strokeWidth="0.35"
                strokeDasharray="1.5 2"
              />
            )}

            {data.nodes.map((node) =>
              (node.connections || []).map((targetId) => {
                const target = data.nodes.find((n) => n.id === targetId);
                if (!target || node.id > target.id) return null;
                return (
                  <line
                    key={`${node.id}-${target.id}`}
                    x1={node.x}
                    y1={node.y}
                    x2={target.x}
                    y2={target.y}
                    stroke="#C5A059"
                    strokeOpacity="0.35"
                    strokeWidth="0.4"
                    strokeDasharray="1.4 1.2"
                  />
                );
              })
            )}

            {data.nodes.map((node) => {
              const ctrl = getNodeController(node);
              const isSelected = node.id === selectedNode?.id;
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNodeId(node.id);
                  }}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      cx="0"
                      cy="0"
                      r="5.6"
                      fill="none"
                      stroke="#E6C987"
                      strokeWidth="0.5"
                      strokeDasharray="1.5 1"
                    />
                  )}
                  <MapNodeIconSVG category={node.nodeCategory} color={ctrl.color} />
                  <text
                    y="6.8"
                    textAnchor="middle"
                    fill={isSelected ? '#FFF3D1' : '#D1C9BA'}
                    fontSize="2.7"
                    fontWeight={isSelected ? '700' : '500'}
                    style={{ fontFamily: 'Georgia, serif', pointerEvents: 'none' }}
                  >
                    {node.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="px-3.5 py-2.5 bg-[#0F1218] border-t border-[#C5A059]/20">
          <div className="font-mono-imp text-[10px] uppercase tracking-widest text-[#C5A059] mb-1.5">
            Legenda Tipologie Cartografiche
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 text-[11px] text-[#D1C9BA]">
            {NODE_CATEGORIES.map((cat) => (
              <div key={cat.id} className="flex items-center gap-1.5 min-w-0">
                <svg viewBox="-12 -12 24 24" className="w-5 h-5 shrink-0">
                  <MapNodeIconSVG category={cat.id} color="#C5A059" isPreview />
                </svg>
                <span className="truncate">{cat.short}</span>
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
                <span className="font-mono-imp text-[10px] text-[#C5A059] uppercase tracking-widest">
                  {selectedNode.zone} · {selectedNode.coords}
                </span>
                <h3 className="font-imperial text-lg font-bold text-[#F3DFB1] mt-0.5">{selectedNode.name}</h3>
                <p className="text-xs text-[#9CA3AF]">{selectedNode.type}</p>
              </div>
              <div className="w-10 h-10 rounded bg-[#0F1115] border border-[#C5A059]/40 flex items-center justify-center shrink-0">
                <svg viewBox="-12 -12 24 24" className="w-7 h-7">
                  <MapNodeIconSVG
                    category={selectedNode.nodeCategory}
                    color={getNodeController(selectedNode).color}
                    isPreview
                  />
                </svg>
              </div>
            </div>

            <p className="text-xs text-[#D1C9BA] leading-relaxed">{selectedNode.description}</p>

            <div className="space-y-2.5">
              <h4 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">
                Sub-Unità Strategiche ({selectedNode.subUnits?.length || 0})
              </h4>
              {(selectedNode.subUnits || []).map((su) => {
                const dyn = data.dynasties.find((d) => d.id === su.controllerId);
                return (
                  <div
                    key={su.id}
                    className="p-3 rounded bg-[#101318] border border-[#C5A059]/20 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#E6E0D4]">{su.name}</span>
                      {role === 'admin' ? (
                        <select
                          value={su.controllerId || 'neutral'}
                          onChange={(e) => handleChangeSubUnitController(su.id, e.target.value)}
                          className="bg-[#181C24] border border-[#C5A059]/40 rounded px-2 py-1 text-[11px] text-[#E6C987]"
                        >
                          <option value="neutral">Neutrale</option>
                          {data.dynasties.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className="text-[10px] font-mono-imp px-2 py-0.5 rounded border"
                          style={{
                            borderColor: dyn ? `${dyn.color}88` : '#4B5563',
                            color: dyn ? dyn.color : '#9CA3AF'
                          }}
                        >
                          {dyn ? dyn.name : 'Neutrale'}
                        </span>
                      )}
                    </div>
                    {su.note && <p className="text-[11px] text-[#9CA3AF]">{su.note}</p>}
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#C5A059]/20 space-y-2">
              <h4 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">
                Battaglie Registrate ({nodeBattles.length})
              </h4>
              {nodeBattles.length === 0 ? (
                <p className="text-xs text-[#6B7280] italic">Nessuno scontro ancora archiviato in questo settore.</p>
              ) : (
                nodeBattles.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBattle(b.id)}
                    className="w-full text-left p-2.5 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/25 transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#E6C987]">{b.title}</div>
                    <div className="text-[10px] font-mono-imp text-[#9CA3AF]">
                      {b.date} · {b.outcome}
                    </div>
                  </button>
                ))
              )}
            </div>
          </>
        ) : (
          <p className="text-xs text-[#9CA3AF]">Seleziona un nodo sulla mappa.</p>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SEZIONE 2: WIKI DINASTIE & SOTTOFAZIONI (CON EMBLEMI ARALDICI)
// ============================================================================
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
  showToast
}) {
  const dynasty = data.dynasties.find((d) => d.id === selectedDynastyId) || data.dynasties[0];
  const canEditDynasty =
    role === 'admin' || (role === 'player' && session?.dynastyId === dynasty?.id);
  const dynastyEntries = dynasty ? data.characters.filter((c) => c.dynastyId === dynasty.id) : [];
  const dynastyCharacters = dynastyEntries.filter((c) => (c.kind || 'character') === 'character');
  const dynastyUnits = dynastyEntries.filter((c) => c.kind === 'unit');
  const detailRef = useRef(null);

  const handleSelectDynasty = (id) => {
    setSelectedDynastyId(id);
    if (window.innerWidth < 1024 && detailRef.current) {
      detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleUploadDynastyImage = async (field, e) => {
    const file = e.target.files?.[0];
    if (!file || !dynasty) return;
    const dataUrl = await compressImageFile(file, 1080, 0.82);
    setData((prev) => ({
      ...prev,
      dynasties: prev.dynasties.map((d) => (d.id === dynasty.id ? { ...d, [field]: dataUrl } : d))
    }));
    showToast(
      field === 'groupPhotoUrl' ? 'Foto di gruppo dei comandanti aggiornata.' : 'Stendardo aggiornato.'
    );
  };

  if (!data.dynasties.length) {
    return (
      <div className="bg-[#161920] border border-[#C5A059]/30 rounded-lg p-8 text-center space-y-4">
        <HeraldryEmblemSVG emblemId="rogue_trader" color="#C5A059" className="w-14 h-14 mx-auto" />
        <h2 className="font-imperial text-xl text-[#E6C987]">Archivio Dinastie Privo di Registrazioni</h2>
        <p className="text-xs sm:text-sm text-[#9CA3AF] max-w-lg mx-auto">
          La campagna è stata avviata con la sola mappa base della Coronid Prohibition Zone. Registra la prima Dinastia di Rogue Trader: il Wizard estrarrà i luoghi dalla tua Wiki e li posizionerà automaticamente sulla mappa!
        </p>
        {isLoggedIn && (
          <button
            type="button"
            onClick={onOpenDynastyWizard}
            className="px-4 py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Registra Prima Dinastia (Wizard IA)
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">
            Dinastie ({data.dynasties.length})
          </h2>
          {isLoggedIn && (
            <button
              type="button"
              onClick={onOpenDynastyWizard}
              className="px-2.5 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Nuova
            </button>
          )}
        </div>

        <div className="space-y-2 max-h-[220px] lg:max-h-none overflow-y-auto pr-1">
          {data.dynasties.map((d) => {
            const active = d.id === dynasty?.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => handleSelectDynasty(d.id)}
                className={`w-full text-left p-3 rounded-lg border transition-all flex items-center gap-2.5 ${
                  active
                    ? 'bg-[#1D212B] border-[#C5A059] shadow-md'
                    : 'bg-[#14171E] border-[#C5A059]/20 hover:border-[#C5A059]/50'
                }`}
              >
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
              <div className="border-b border-[#C5A059]/30 pb-4">
                <span className="font-mono-imp text-[10px] text-[#C5A059] uppercase tracking-widest">
                  ARCHIVIO DINASTICO · {dynasty.affiliation}
                </span>
                <h2 className="font-imperial text-2xl sm:text-3xl font-bold text-[#F3DFB1] mt-1">
                  {dynasty.name}
                </h2>
                {dynasty.motto && (
                  <p className="font-imperial italic text-sm text-[#C5A059] mt-1">«{dynasty.motto}»</p>
                )}
              </div>

              <div className="text-sm text-[#D8D1C4] leading-relaxed">
                <WikiText text={dynasty.overview} entities={allEntities} onNavigate={onNavigate} />
              </div>

              {(dynasty.sections || []).map((sec, idx) => (
                <div key={idx} className="space-y-2.5">
                  <h3 className="font-imperial text-lg text-[#E6C987] border-b border-[#C5A059]/20 pb-1">
                    {sec.title}
                  </h3>
                  <WikiRichBlocks content={sec.content} allEntities={allEntities} onNavigate={onNavigate} />
                </div>
              ))}

              <div className="space-y-2.5 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-imperial text-base text-[#E6C987]">Foto di Gruppo — Stato Maggiore</h3>
                  {canEditDynasty && (
                    <label className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987] flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{dynasty.groupPhotoUrl ? 'Sostituisci Foto' : 'Carica Foto di Gruppo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadDynastyImage('groupPhotoUrl', e)}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                {dynasty.groupPhotoUrl ? (
                  <img
                    src={dynasty.groupPhotoUrl}
                    alt={`Stato Maggiore ${dynasty.name}`}
                    className="w-full max-h-72 object-cover rounded-lg border border-[#C5A059]/30"
                  />
                ) : (
                  <p className="text-xs text-[#6B7280] italic">Nessuna foto di gruppo ancora caricata.</p>
                )}
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A059]/20 pb-1.5">
                  <h3 className="font-imperial text-base text-[#E6C987]">
                    Forze e Sottofazioni Aggregate ({dynasty.subfactions.length})
                  </h3>
                  {canEditDynasty && (
                    <button
                      type="button"
                      onClick={onOpenSubfactionModal}
                      className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987] flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Aggrega Sottofazione
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dynasty.subfactions.map((sf) => (
                    <div
                      key={sf.id}
                      className="p-3 rounded-lg bg-[#101318] border border-[#C5A059]/25 flex items-start gap-3"
                    >
                      <HeraldryEmblemSVG
                        emblemId={sf.emblemId || suggestEmblemId(sf.category || sf.name)}
                        color={sf.color || dynasty.color}
                        className="w-9 h-9 shrink-0 mt-0.5"
                      />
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
                  <h3 className="font-imperial text-base text-[#E6C987]">
                    Personaggi e Corte Dinastica ({dynastyCharacters.length})
                  </h3>
                  {canEditDynasty && (
                    <button
                      type="button"
                      onClick={() => onOpenCharModal('character')}
                      className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987] flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Nuovo Personaggio
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dynastyCharacters.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onNavigate({ type: 'character', id: c.id })}
                      className="text-left p-3 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/20 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#E6C987] truncate">{c.name}</div>
                        <div className="text-[11px] text-[#9CA3AF] truncate">{c.role}</div>
                      </div>
                      <StatusBadge status={c.status} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A059]/20 pb-1.5">
                  <h3 className="font-imperial text-base text-[#E6C987]">
                    Unità e Formazioni Nominative ({dynastyUnits.length})
                  </h3>
                  {canEditDynasty && (
                    <button
                      type="button"
                      onClick={() => onOpenCharModal('unit')}
                      className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-xs text-[#E6C987] flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Nuova Unità
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dynastyUnits.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onNavigate({ type: 'character', id: u.id })}
                      className="text-left p-3 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/20 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#E6C987] truncate">{u.name}</div>
                        <div className="text-[11px] text-[#9CA3AF] truncate">{u.role}</div>
                      </div>
                      <StatusBadge status={u.status} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <aside className="xl:col-span-4">
              <div className="bg-[#101318] border border-[#C5A059]/40 rounded-lg overflow-hidden">
                <div className="bg-[#1C2028] px-4 py-2.5 border-b border-[#C5A059]/30 text-center">
                  <div className="font-imperial text-sm font-bold text-[#F3DFB1] uppercase tracking-wider">
                    {dynasty.name}
                  </div>
                </div>

                <div className="p-4 flex flex-col items-center text-center border-b border-[#C5A059]/20 bg-[#0B0D11]">
                  {dynasty.bannerUrl ? (
                    <img
                      src={dynasty.bannerUrl}
                      alt={`Stendardo ${dynasty.name}`}
                      className="w-28 h-28 object-contain rounded border border-[#C5A059]/30 mb-2"
                    />
                  ) : (
                    <HeraldryEmblemSVG
                      emblemId={dynasty.emblemId}
                      color={dynasty.color}
                      className="w-20 h-20 mb-2"
                    />
                  )}
                  <p className="text-[11px] text-[#9CA3AF] italic px-2">{dynasty.heraldry}</p>
                  {canEditDynasty && (
                    <label className="mt-2 px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/30 text-[11px] text-[#E6C987] cursor-pointer inline-flex items-center gap-1">
                      <Upload className="w-3 h-3" />
                      {dynasty.bannerUrl ? 'Cambia Stendardo' : 'Carica Stendardo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadDynastyImage('bannerUrl', e)}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                <dl className="divide-y divide-[#C5A059]/15 text-xs">
                  <div className="px-4 py-2.5 grid grid-cols-3 gap-2">
                    <dt className="text-[#C5A059] font-medium">Primus</dt>
                    <dd className="col-span-2 text-[#E6E0D4]">{dynasty.primus}</dd>
                  </div>
                  <div className="px-4 py-2.5 grid grid-cols-3 gap-2">
                    <dt className="text-[#C5A059] font-medium">Affiliazione</dt>
                    <dd className="col-span-2 text-[#E6E0D4]">{dynasty.affiliation}</dd>
                  </div>
                  <div className="px-4 py-2.5 grid grid-cols-3 gap-2">
                    <dt className="text-[#C5A059] font-medium">Origine</dt>
                    <dd className="col-span-2 text-[#E6E0D4]">{dynasty.origin || 'Non registrata'}</dd>
                  </div>
                  <div className="px-4 py-2.5 grid grid-cols-3 gap-2">
                    <dt className="text-[#C5A059] font-medium">Ammiraglia</dt>
                    <dd className="col-span-2 text-[#E6E0D4]">{dynasty.flagship || 'Non registrata'}</dd>
                  </div>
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
// SEZIONE 3: ARCHIVIO BATTAGLIE & CRONACHE WIKI IA
// ============================================================================
function BattlesSection({
  data,
  setData,
  isLoggedIn,
  selectedBattleId,
  setSelectedBattleId,
  allEntities,
  onNavigate,
  onOpenBattleWizard,
  showToast
}) {
  const battle = data.battles.find((b) => b.id === selectedBattleId) || data.battles[0];
  const node = data.nodes.find((n) => n.id === battle?.nodeId);
  const taggedChars = data.characters.filter((c) => battle?.characterIds?.includes(c.id));
  const detailRef = useRef(null);

  const handleSelectBattle = (id) => {
    setSelectedBattleId(id);
    if (window.innerWidth < 1024 && detailRef.current) {
      detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleUploadBattlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !battle) return;
    const dataUrl = await compressImageFile(file, 1200, 0.82);
    setData((prev) => ({
      ...prev,
      battles: prev.battles.map((b) => (b.id === battle.id ? { ...b, imageUrl: dataUrl } : b))
    }));
    showToast('Pict-Capture della battaglia caricato.');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">
            Archivio Battaglie ({data.battles.length})
          </h2>
          {isLoggedIn && (
            <button
              type="button"
              onClick={onOpenBattleWizard}
              className="px-3 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Nuova Battaglia
            </button>
          )}
        </div>

        {!data.battles.length ? (
          <div className="p-5 rounded-lg bg-[#161920] border border-[#C5A059]/20 text-xs text-[#9CA3AF] italic">
            Nessuna battaglia ancora registrata nella campagna.
          </div>
        ) : (
          <div className="space-y-2 max-h-[240px] lg:max-h-[600px] overflow-y-auto pr-1">
            {data.battles.map((b) => {
              const active = b.id === battle?.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSelectBattle(b.id)}
                  className={`w-full text-left p-3.5 rounded-lg border transition-all ${
                    active
                      ? 'bg-[#1D212B] border-[#C5A059]'
                      : 'bg-[#14171E] border-[#C5A059]/20 hover:border-[#C5A059]/50'
                  }`}
                >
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
                <span className="font-mono-imp text-[10px] text-[#C5A059] uppercase tracking-widest">
                  CRONACA BELLICA · {battle.date} · {node?.name || 'Settore Sconosciuto'}
                </span>
                <h2 className="font-imperial text-2xl font-bold text-[#F3DFB1] mt-1">{battle.title}</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  {battle.belligerentA} <span className="text-[#C5A059]">vs</span> {battle.belligerentB}
                </p>
              </div>
              <span className="px-3 py-1 rounded bg-[#8A1C1C]/30 border border-[#8A1C1C]/60 text-xs font-mono-imp text-red-200">
                {battle.outcome}
              </span>
            </div>

            {battle.quote && (
              <blockquote className="p-4 rounded bg-[#101318] border-l-4 border-[#C5A059] font-imperial italic text-sm text-[#E6C987]">
                {battle.quote}
              </blockquote>
            )}

            {battle.imageUrl ? (
              <img
                src={battle.imageUrl}
                alt={battle.title}
                className="w-full max-h-80 object-cover rounded-lg border border-[#C5A059]/30"
              />
            ) : (
              isLoggedIn && (
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1C2028] border border-[#C5A059]/30 text-xs text-[#E6C987] cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  Carica Pict-Capture della Battaglia
                  <input type="file" accept="image/*" onChange={handleUploadBattlePhoto} className="hidden" />
                </label>
              )
            )}

            <div className="text-sm text-[#D8D1C4] leading-relaxed">
              <WikiText text={battle.summary} entities={allEntities} onNavigate={onNavigate} />
            </div>

            {(battle.sections || []).map((s, idx) => (
              <div key={idx} className="space-y-1.5">
                <h3 className="font-imperial text-base text-[#E6C987] border-b border-[#C5A059]/20 pb-1">
                  {s.title}
                </h3>
                <p className="text-sm text-[#D1C9BA] leading-relaxed">
                  <WikiText text={s.content} entities={allEntities} onNavigate={onNavigate} />
                </p>
              </div>
            ))}

            {taggedChars.length > 0 && (
              <div className="pt-3 border-t border-[#C5A059]/20 space-y-2">
                <h4 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">
                  Comandanti & Unità Coinvolti
                </h4>
                <div className="flex flex-wrap gap-2">
                  {taggedChars.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onNavigate({ type: 'character', id: c.id })}
                      className="px-2.5 py-1 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/30 text-xs text-[#E6C987]"
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[#161920] border border-[#C5A059]/20 rounded-lg p-8 text-center text-xs text-[#9CA3AF]">
            Registra la prima battaglia per generare la cronaca Wiki.
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SEZIONE 4: PERSONAGGI & UNITÀ (CON CICATRICI DI GUERRA / ONORIFICENZE)
// ============================================================================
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
  showToast
}) {
  const [filterKind, setFilterKind] = useState('all');
  const [filterDynasty, setFilterDynasty] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loadingEvo, setLoadingEvo] = useState(false);

  const [honorType, setHonorType] = useState('Onorificenza');
  const [honorTitle, setHonorTitle] = useState('');
  const [honorDate, setHonorDate] = useState('014.M31');

  const detailRef = useRef(null);

  const filteredChars = data.characters.filter((c) => {
    const kind = c.kind || 'character';
    if (filterKind !== 'all' && kind !== filterKind) return false;
    if (filterDynasty !== 'all' && c.dynastyId !== filterDynasty) return false;
    if (filterStatus !== 'all' && c.status !== filterStatus) return false;
    return true;
  });

  const char =
    data.characters.find((c) => c.id === selectedCharId) || filteredChars[0] || data.characters[0];
  const canEditChar =
    role === 'admin' || (role === 'player' && session?.dynastyId === char?.dynastyId);
  const charDynasty = data.dynasties.find((d) => d.id === char?.dynastyId);
  const charBattles = data.battles.filter((b) => b.characterIds?.includes(char?.id));

  const handleSelectChar = (id) => {
    setSelectedCharId(id);
    if (window.innerWidth < 1024 && detailRef.current) {
      detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleStatusChange = (newStatus) => {
    if (!char || !canEditChar) return;
    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === char.id ? { ...c, status: newStatus } : c))
    }));
    showToast(`Stato di "${char.name}" aggiornato: ${newStatus}.`);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !char || !canEditChar) return;
    const dataUrl = await compressImageFile(file, 900, 0.82);
    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === char.id ? { ...c, imageUrl: dataUrl } : c))
    }));
    showToast(`Foto di "${char.name}" aggiornata.`);
  };

  const handleAddHonorManual = (e) => {
    e.preventDefault();
    if (!honorTitle.trim() || !char || !canEditChar) return;
    const newHonor = {
      id: `hon-${Date.now()}`,
      type: honorType,
      title: honorTitle.trim(),
      date: honorDate.trim() || '014.M31'
    };
    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id ? { ...c, honors: [...(c.honors || []), newHonor] } : c
      )
    }));
    setHonorTitle('');
    showToast(`${honorType} aggiunta alla scheda di ${char.name}.`);
  };

  const handleGenerateHonorAI = () => {
    if (!char || !canEditChar) return;
    const lastBattle = charBattles[0];
    const generated = lastBattle
      ? {
          id: `hon-ai-${Date.now()}`,
          type: char.status === 'In sospensione' ? 'Cicatrice' : 'Onorificenza',
          title:
            char.status === 'In sospensione'
              ? `Ferite di Guerra riportate presso ${lastBattle.title}`
              : `Veterano della ${lastBattle.title}`,
          date: lastBattle.date || '014.M31'
        }
      : {
          id: `hon-ai-${Date.now()}`,
          type: 'Onorificenza',
          title: `Traversata del Cordone Proibito (${charDynasty?.name || 'Coronid Reach'})`,
          date: '014.M31'
        };

    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id ? { ...c, honors: [...(c.honors || []), generated] } : c
      )
    }));
    showToast('Archivista IA: onorificenza/cicatrice generata e registrata.');
  };

  const handleRemoveHonor = (honorId) => {
    if (!char || !canEditChar) return;
    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id ? { ...c, honors: (c.honors || []).filter((h) => h.id !== honorId) } : c
      )
    }));
  };

  const handleGenerateEvolution = () => {
    if (!char) return;
    setLoadingEvo(true);
    setTimeout(() => {
      const battleList = charBattles.map((b) => b.title).join(', ');
      const honorsText = (char.honors || []).map((h) => h.title).join('; ');
      const evo =
        charBattles.length > 0
          ? `Nel corso della campagna nella Coronid Prohibition Zone, ${char.name} (${char.role}) ha preso parte a ${charBattles.length} scontri documentati (${battleList}). ${
              honorsText ? `Segnato da: ${honorsText}. ` : ''
            }Attualmente registrato negli archivi come "${char.status}", rappresenta un punto di riferimento narrativo per ${charDynasty?.name || 'la propria fazione'}.`
          : `${char.name} (${char.role}) è schierato nei ranghi di ${charDynasty?.name || 'una dinastia attiva'} con stato "${char.status}". ${
              honorsText ? `Onorificenze note: ${honorsText}. ` : ''
            }In attesa dei primi rapporti bellici ufficiali dalla Zona Proibita.`;

      setData((prev) => ({
        ...prev,
        characters: prev.characters.map((c) => (c.id === char.id ? { ...c, evolution: evo } : c))
      }));
      setLoadingEvo(false);
      showToast("Profilo evolutivo aggiornato dall'Archivista IA.");
    }, 450);
  };

  if (!data.characters.length) {
    return (
      <div className="bg-[#161920] border border-[#C5A059]/30 rounded-lg p-8 text-center text-xs text-[#9CA3AF]">
        Nessun personaggio o unità ancora registrato. Crea una Dinastia nella sezione Wiki per iniziare.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-3">
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'all', label: 'Tutti' },
            { id: 'character', label: 'Personaggi' },
            { id: 'unit', label: 'Unità' }
          ].map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setFilterKind(k.id)}
              className={`py-1.5 rounded text-xs font-medium border ${
                filterKind === k.id
                  ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]'
                  : 'bg-[#14171E] border-[#C5A059]/20 text-[#9CA3AF]'
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={filterDynasty}
            onChange={(e) => setFilterDynasty(e.target.value)}
            className="bg-[#14171E] border border-[#C5A059]/25 rounded px-2 py-1.5 text-xs text-[#E6E0D4]"
          >
            <option value="all">Tutte le Dinastie</option>
            {data.dynasties.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-[#14171E] border border-[#C5A059]/25 rounded px-2 py-1.5 text-xs text-[#E6E0D4]"
          >
            <option value="all">Tutti gli Stati</option>
            {CHARACTER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2 max-h-[240px] lg:max-h-[540px] overflow-y-auto pr-1">
          {filteredChars.map((c) => {
            const active = c.id === char?.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectChar(c.id)}
                className={`w-full text-left p-3 rounded-lg border transition-all flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#1D212B] border-[#C5A059]'
                    : 'bg-[#14171E] border-[#C5A059]/20 hover:border-[#C5A059]/50'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#F3DFB1] truncate">{c.name}</div>
                  <div className="text-[11px] text-[#9CA3AF] truncate">
                    {c.kind === 'unit' ? 'Unità · ' : ''}
                    {c.role}
                  </div>
                </div>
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
                {char.imageUrl ? (
                  <img
                    src={char.imageUrl}
                    alt={char.name}
                    className="w-20 h-20 rounded-lg object-cover border border-[#C5A059]/50"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-lg bg-[#0F1115] border border-[#C5A059]/30 flex items-center justify-center">
                    <Shield className="w-8 h-8 text-[#C5A059]/50" />
                  </div>
                )}
                {canEditChar && (
                  <label className="text-[11px] text-[#C5A059] hover:text-[#F3DFB1] cursor-pointer flex items-center gap-1">
                    <Camera className="w-3 h-3" />
                    <span>{char.imageUrl ? 'Cambia' : 'Foto'}</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                )}
              </div>

              <div className="min-w-0">
                <span className="font-mono-imp text-[10px] text-[#C5A059] uppercase tracking-widest">
                  {char.kind === 'unit' ? 'UNITÀ NOMINATIVA' : 'PERSONAGGIO'} · {charDynasty?.name || 'Indipendente'}
                </span>
                <h2 className="font-imperial text-2xl font-bold text-[#F3DFB1] mt-0.5">{char.name}</h2>
                <p className="text-xs text-[#9CA3AF]">{char.role}</p>
              </div>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
              <span className="font-mono-imp text-[10px] uppercase text-[#9CA3AF]">Stato Operativo</span>
              {canEditChar ? (
                <select
                  value={CHARACTER_STATUSES.includes(char.status) ? char.status : 'In sospensione'}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="bg-[#0F1115] border border-[#C5A059]/50 rounded px-3 py-1.5 text-xs font-mono-imp text-[#E6C987]"
                >
                  <option value="Attivo">Attivo</option>
                  <option value="In sospensione">In sospensione</option>
                  <option value="Deceduto">Deceduto</option>
                </select>
              ) : (
                <StatusBadge status={char.status} large />
              )}
            </div>
          </div>

          <div className="text-sm text-[#D8D1C4] leading-relaxed">
            <WikiText text={char.bio} entities={allEntities} onNavigate={onNavigate} />
          </div>

          <div className="p-4 rounded-lg bg-[#101318] border border-[#C5A059]/25 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-imperial text-sm text-[#E6C987] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#C5A059]" />
                Cicatrici di Guerra, Onorificenze & Rivalità
              </h3>
              {canEditChar && (
                <button
                  type="button"
                  onClick={handleGenerateHonorAI}
                  className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-[11px] text-[#E6C987] flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-[#C5A059]" />
                  Genera con IA
                </button>
              )}
            </div>

            {(char.honors || []).length === 0 ? (
              <p className="text-xs text-[#6B7280] italic">Nessuna cicatrice o onorificenza ancora registrata.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(char.honors || []).map((h) => (
                  <div
                    key={h.id}
                    className={`px-2.5 py-1.5 rounded border text-xs flex items-center gap-2 ${
                      h.type === 'Cicatrice'
                        ? 'bg-red-950/40 border-red-700/40 text-red-200'
                        : h.type === 'Rivalità'
                        ? 'bg-amber-950/40 border-amber-600/40 text-amber-200'
                        : 'bg-[#1C2028] border-[#C5A059]/40 text-[#E6C987]'
                    }`}
                  >
                    <span className="font-mono-imp text-[9px] uppercase opacity-75">[{h.type}]</span>
                    <span>{h.title}</span>
                    <span className="font-mono-imp text-[10px] opacity-60">{h.date}</span>
                    {canEditChar && (
                      <button
                        type="button"
                        onClick={() => handleRemoveHonor(h.id)}
                        className="opacity-60 hover:opacity-100"
                        title="Rimuovi"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {canEditChar && (
              <form onSubmit={handleAddHonorManual} className="pt-2 border-t border-[#C5A059]/15 flex flex-wrap gap-2">
                <select
                  value={honorType}
                  onChange={(e) => setHonorType(e.target.value)}
                  className="bg-[#161920] border border-[#C5A059]/30 rounded px-2 py-1.5 text-xs text-[#E6E0D4]"
                >
                  <option value="Onorificenza">Onorificenza</option>
                  <option value="Cicatrice">Cicatrice</option>
                  <option value="Rivalità">Rivalità</option>
                </select>
                <input
                  value={honorTitle}
                  onChange={(e) => setHonorTitle(e.target.value)}
                  placeholder="es. Sopravvissuto all'abbordaggio del Ferrum Maledictum"
                  className="flex-1 min-w-[180px] bg-[#161920] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-xs text-[#E6E0D4]"
                />
                <input
                  value={honorDate}
                  onChange={(e) => setHonorDate(e.target.value)}
                  className="w-24 bg-[#161920] border border-[#C5A059]/30 rounded px-2 py-1.5 text-xs font-mono-imp text-[#E6E0D4]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold"
                >
                  + Aggiungi
                </button>
              </form>
            )}
          </div>

          <div className="p-4 rounded-lg bg-[#101318] border border-[#C5A059]/30 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-imperial text-sm text-[#E6C987]">Evoluzione nella Campagna (Archivista IA)</h3>
              {canEditChar && (
                <button
                  type="button"
                  disabled={loadingEvo}
                  onClick={handleGenerateEvolution}
                  className="px-3 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] disabled:opacity-50 text-[#0F1115] text-xs font-semibold flex items-center gap-1.5"
                >
                  {loadingEvo ? <Loader2 className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Aggiorna con IA
                </button>
              )}
            </div>
            <p className="text-xs text-[#D1C9BA] leading-relaxed">
              {char.evolution || 'Nessuna sintesi evolutiva generata finora.'}
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-imperial text-xs uppercase tracking-widest text-[#C5A059]">
              Cronologia Scontri ({charBattles.length})
            </h4>
            {charBattles.length === 0 ? (
              <p className="text-xs text-[#6B7280] italic">Non ha ancora partecipato a battaglie archiviate.</p>
            ) : (
              charBattles.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBattle(b.id)}
                  className="w-full text-left p-2.5 rounded bg-[#101318] hover:bg-[#1C2028] border border-[#C5A059]/20 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium text-[#E6C987]">{b.title}</span>
                  <span className="font-mono-imp text-[10px] text-[#9CA3AF]">{b.date}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SEZIONE 5: CRONOLOGIA GLOBALE DELLA CAMPAGNA (MANUALE + IA)
// ============================================================================
function TimelineSection({
  data,
  setData,
  role,
  isLoggedIn,
  allEntities,
  onNavigate,
  onSelectBattle,
  showToast
}) {
  const [date, setDate] = useState('014.M31');
  const [category, setCategory] = useState('Evento GM');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [relatedNodeId, setRelatedNodeId] = useState('');
  const [aiDrafting, setAiDrafting] = useState(false);

  const combinedTimeline = useMemo(() => {
    const battleEntries = data.battles.map((b) => ({
      id: `tl-battle-${b.id}`,
      battleId: b.id,
      date: b.date,
      category: 'Battaglia',
      title: b.title,
      summary: `${b.belligerentA} vs ${b.belligerentB} — ${b.outcome}. ${b.summary.slice(0, 170)}...`,
      relatedNodeId: b.nodeId,
      author: 'Archivio Bellico'
    }));
    return [...(data.timelineEvents || []), ...battleEntries].sort((a, b) =>
      String(b.date).localeCompare(String(a.date))
    );
  }, [data.timelineEvents, data.battles]);

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    const newEv = {
      id: `tl-${Date.now()}`,
      date: date.trim() || '014.M31',
      category,
      title: title.trim(),
      summary: summary.trim(),
      relatedNodeId: relatedNodeId || null,
      author: role === 'admin' ? 'Archivista GM' : 'Cronista Giocatore'
    };
    setData((prev) => ({ ...prev, timelineEvents: [newEv, ...(prev.timelineEvents || [])] }));
    setTitle('');
    setSummary('');
    showToast('Voce aggiunta alla Cronologia Globale.');
  };

  const handleAIDraftEvent = () => {
    setAiDrafting(true);
    setTimeout(() => {
      const node = data.nodes.find((n) => n.id === relatedNodeId) || data.nodes[0];
      const topic = title.trim() || `Perturbazione nel settore ${node?.name || 'Coronid Reach'}`;
      setTitle(topic);
      setSummary(
        `Secondo i registri astropatici datati ${date}, ${topic.toLowerCase()} ha alterato gli equilibri strategici nei pressi di ${
          node?.name || 'della Coronid Prohibition Zone'
        }. I comandanti presenti nel sottosettore hanno disposto l'innalzamento dello stato di allerta lungo le rotte del Cordone.`
      );
      setAiDrafting(false);
      showToast("Bozza storica elaborata dall'Archivista IA.");
    }, 400);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {isLoggedIn && (
        <div className="lg:col-span-4 bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-5 h-fit space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-imperial text-sm text-[#E6C987]">Registra Evento Cronologico</h2>
            <button
              type="button"
              disabled={aiDrafting}
              onClick={handleAIDraftEvent}
              className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-[11px] text-[#E6C987] flex items-center gap-1"
            >
              {aiDrafting ? <Loader2 className="w-3 h-3" /> : <Sparkles className="w-3 h-3 text-[#C5A059]" />}
              Redigi con IA
            </button>
          </div>
          <form onSubmit={handleAddEvent} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[#C5A059] mb-1">Data Imperiale</label>
                <input
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 font-mono-imp text-[#E6E0D4]"
                />
              </div>
              <div>
                <label className="block text-[#C5A059] mb-1">Categoria</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
                >
                  <option value="Evento GM">Evento GM</option>
                  <option value="Alleanza">Alleanza / Trattato</option>
                  <option value="Emergenza Warp">Emergenza Warp / Hulk</option>
                  <option value="Caduta Comandante">Caduta / Scomparsa</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[#C5A059] mb-1">Nodo Collegato (opzionale)</label>
              <select
                value={relatedNodeId}
                onChange={(e) => setRelatedNodeId(e.target.value)}
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
              >
                <option value="">— Nessun nodo specifico —</option>
                {data.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[#C5A059] mb-1">Titolo Evento *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="es. Rottura del Cordone a Nord"
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"
              />
            </div>

            <div>
              <label className="block text-[#C5A059] mb-1">Resoconto Storico *</label>
              <textarea
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Scrivi manualmente o inserisci il titolo e clicca 'Redigi con IA'..."
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold"
            >
              Archivia nella Cronologia
            </button>
          </form>
        </div>
      )}

      <div className={isLoggedIn ? 'lg:col-span-8' : 'lg:col-span-12'}>
        <div className="bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-6">
          <h2 className="font-imperial text-lg text-[#F3DFB1] mb-5 border-b border-[#C5A059]/25 pb-2">
            Cronologia Globale — Coronid Prohibition Zone
          </h2>
          <div className="relative border-l-2 border-[#C5A059]/35 ml-2 pl-5 space-y-5">
            {combinedTimeline.map((ev) => (
              <div key={ev.id} className="relative bg-[#101318] border border-[#C5A059]/20 rounded-lg p-4">
                <span className="absolute -left-[27px] top-5 w-3 h-3 rounded-full bg-[#C5A059] border-2 border-[#0D0F14]" />
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-imp text-xs text-[#C5A059] font-bold">{ev.date}</span>
                    <span className="px-2 py-0.5 rounded bg-[#1C2028] border border-[#C5A059]/30 font-mono-imp text-[10px] text-[#E6C987]">
                      {ev.category}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono-imp text-[#6B7280]">{ev.author}</span>
                </div>
                <h3 className="font-imperial text-base text-[#F3DFB1] font-semibold">{ev.title}</h3>
                <p className="text-xs text-[#D1C9BA] mt-1.5 leading-relaxed">
                  <WikiText text={ev.summary} entities={allEntities} onNavigate={onNavigate} />
                </p>
                {ev.battleId && (
                  <button
                    type="button"
                    onClick={() => onSelectBattle(ev.battleId)}
                    className="mt-2 text-[11px] text-[#C5A059] hover:text-[#FFF3D1] underline"
                  >
                    Apri Cronaca Completa della Battaglia →
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SEZIONE 6: BACHECA DISPACCI VOX & DIPLOMAZIA (MANUALE + IA)
// ============================================================================
function VoxSection({ data, setData, role, session, isLoggedIn, allEntities, onNavigate, showToast }) {
  const defaultDynasty =
    data.dynasties.find((d) => d.id === session?.dynastyId) || data.dynasties[0];
  const [dynastyId, setDynastyId] = useState(defaultDynasty?.id || '');
  const [channel, setChannel] = useState('Proclama Dinastico');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [aiDrafting, setAiDrafting] = useState(false);

  const handlePublishVox = (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const senderDyn = data.dynasties.find((d) => d.id === dynastyId);
    const newVox = {
      id: `vox-${Date.now()}`,
      date: '014.M31',
      senderName: senderDyn ? senderDyn.primus : 'Trasmissione Non Identificata',
      dynastyId: senderDyn?.id || null,
      channel,
      title: title.trim(),
      body: body.trim()
    };
    setData((prev) => ({ ...prev, voxDispatches: [newVox, ...(prev.voxDispatches || [])] }));
    setTitle('');
    setBody('');
    showToast('Dispaccio Vox trasmesso sulla rete del settore.');
  };

  const handleAIDraftVox = () => {
    setAiDrafting(true);
    setTimeout(() => {
      const senderDyn = data.dynasties.find((d) => d.id === dynastyId);
      const sender = senderDyn ? `${senderDyn.primus} (${senderDyn.name})` : 'Comando di Settore';
      const subject = title.trim() || 'Dichiarazione di Sovranità sulla Rotta';
      setTitle(subject);
      setBody(
        `++ TRASMISSIONE ASTROPATICA // CANALE: ${channel.toUpperCase()} ++\nMittente: ${sender}\n\nIn virtù delle prerogative conferite dalla nostra Warrant e della situazione critica nella Coronid Prohibition Zone, si rende noto a tutte le flotte operanti nel settore quanto segue in merito a "${subject}": ogni violazione del nostro perimetro operativo riceverà risposta immediata. Le comunicazioni diplomatiche restano aperte sui codici cifrati dell'ammiraglia ${
          senderDyn?.flagship || 'di settore'
        }.\n\n++ FINE TRASMISSIONE ++`
      );
      setAiDrafting(false);
      showToast("Dispaccio Vox redatto dall'Archivista IA in stile in-universe.");
    }, 400);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {isLoggedIn && (
        <div className="lg:col-span-4 bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-5 h-fit space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-imperial text-sm text-[#E6C987]">Trasmetti Dispaccio Vox</h2>
            <button
              type="button"
              disabled={aiDrafting}
              onClick={handleAIDraftVox}
              className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-[11px] text-[#E6C987] flex items-center gap-1"
            >
              {aiDrafting ? <Loader2 className="w-3 h-3" /> : <Sparkles className="w-3 h-3 text-[#C5A059]" />}
              Redigi con IA
            </button>
          </div>
          <form onSubmit={handlePublishVox} className="space-y-3 text-xs">
            <div>
              <label className="block text-[#C5A059] mb-1">Mittente (Dinastia)</label>
              <select
                value={dynastyId}
                onChange={(e) => setDynastyId(e.target.value)}
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
              >
                <option value="">Segnale Anonimo / Cordone</option>
                {data.dynasties.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.primus})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#C5A059] mb-1">Tipo di Trasmissione</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
              >
                <option value="Proclama Dinastico">Proclama Dinastico</option>
                <option value="Ultimatum">Ultimatum</option>
                <option value="Patto Commerciale">Patto Commerciale / Alleanza</option>
                <option value="Intercettazione Vox">Intercettazione Vox</option>
              </select>
            </div>
            <div>
              <label className="block text-[#C5A059] mb-1">Oggetto *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder='es. Ultimatum per lo Space Hulk Ferrum Maledictum'
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"
              />
            </div>
            <div>
              <label className="block text-[#C5A059] mb-1">Testo del Messaggio *</label>
              <textarea
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Scrivi il dispaccio o clicca 'Redigi con IA'..."
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 font-mono-imp text-[11px] text-[#E6E0D4]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold"
            >
              Invia sulla Rete Astropatica
            </button>
          </form>
        </div>
      )}

      <div className={isLoggedIn ? 'lg:col-span-8 space-y-3' : 'lg:col-span-12 space-y-3'}>
        <h2 className="font-imperial text-lg text-[#F3DFB1]">
          Rete Astropatica — Dispacci & Diplomazia ({(data.voxDispatches || []).length})
        </h2>
        {(data.voxDispatches || []).map((v) => {
          const dyn = data.dynasties.find((d) => d.id === v.dynastyId);
          return (
            <div
              key={v.id}
              className="bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-5 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A059]/20 pb-2">
                <div className="flex items-center gap-2">
                  <HeraldryEmblemSVG
                    emblemId={dyn?.emblemId || 'rogue_trader'}
                    color={dyn?.color || '#C5A059'}
                    className="w-7 h-7"
                  />
                  <div>
                    <div className="text-xs font-semibold text-[#F3DFB1]">{v.senderName}</div>
                    <div className="font-mono-imp text-[10px] text-[#C5A059]">
                      {v.channel} · {v.date}
                    </div>
                  </div>
                </div>
                {role === 'admin' && (
                  <button
                    type="button"
                    onClick={() =>
                      setData((prev) => ({
                        ...prev,
                        voxDispatches: prev.voxDispatches.filter((x) => x.id !== v.id)
                      }))
                    }
                    className="p-1 text-[#6B7280] hover:text-red-300"
                    title="Elimina dispaccio"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <h3 className="font-imperial text-base text-[#E6C987]">{v.title}</h3>
              <p className="font-mono-imp text-xs text-[#D1C9BA] whitespace-pre-line leading-relaxed bg-[#0E1116] p-3 rounded border border-[#C5A059]/15">
                <WikiText text={v.body} entities={allEntities} onNavigate={onNavigate} />
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// MODALI: WRAPPER, LOGIN, WIZARD DINASTIA (CON GENERA PROMPT + CONFERMA)
// ============================================================================
function ModalWrapper({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div
        className={`bg-[#161920] border border-[#C5A059]/50 rounded-lg shadow-2xl w-full ${
          wide ? 'max-w-3xl' : 'max-w-lg'
        } my-4 sm:my-8 overflow-hidden`}
      >
        <div className="px-4 sm:px-5 py-3.5 bg-[#1C2028] border-b border-[#C5A059]/30 flex items-center justify-between gap-2">
          <h3 className="font-imperial text-sm sm:text-base text-[#E6C987] font-semibold tracking-wide truncate">
            {title}
          </h3>
          <button type="button" onClick={onClose} className="p-1 text-[#9CA3AF] hover:text-[#E6E0D4] shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-5 max-h-[82vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function LoginModal({ data, onClose, onLogin }) {
  const [selectedRole, setSelectedRole] = useState('player');
  const [dynastyId, setDynastyId] = useState(data.dynasties[0]?.id || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedRole === 'admin') {
      onLogin({ role: 'admin', label: 'Admin (GM)' });
    } else {
      const dyn = data.dynasties.find((d) => d.id === dynastyId);
      onLogin({
        role: 'player',
        dynastyId: dyn?.id || null,
        label: dyn ? dyn.name : 'Nuovo Giocatore'
      });
    }
  };

  return (
    <ModalWrapper title="Accesso Archivio Tattico" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSelectedRole('player')}
            className={`p-3 rounded-lg border text-left ${
              selectedRole === 'player'
                ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]'
                : 'bg-[#101318] border-[#C5A059]/20 text-[#9CA3AF]'
            }`}
          >
            <div className="font-semibold">Giocatore</div>
            <div className="text-[11px] opacity-75">Gestisci la tua Dinastia, OdB, Battaglie e Vox</div>
          </button>
          <button
            type="button"
            onClick={() => setSelectedRole('admin')}
            className={`p-3 rounded-lg border text-left ${
              selectedRole === 'admin'
                ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]'
                : 'bg-[#101318] border-[#C5A059]/20 text-[#9CA3AF]'
            }`}
          >
            <div className="font-semibold">Admin (GM)</div>
            <div className="text-[11px] opacity-75">Controllo mappa, nodi, eventi e backup</div>
          </button>
        </div>

        {selectedRole === 'player' && (
          <div>
            <label className="block text-[#C5A059] mb-1">Seleziona la tua Dinastia</label>
            <select
              value={dynastyId}
              onChange={(e) => setDynastyId(e.target.value)}
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
            >
              <option value="">Nuovo Rogue Trader (iscriviti dal Wizard)</option>
              {data.dynasties.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} — {d.primus}
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          type="submit"
          className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold"
        >
          Entra nel Portale
        </button>
      </form>
    </ModalWrapper>
  );
}

function DynastyWizardModal({ data, onClose, onCreate, showToast }) {
  const [step, setStep] = useState('edit'); // 'edit' | 'review'
  const [showPromptBox, setShowPromptBox] = useState(false);

  const [name, setName] = useState('');
  const [primus, setPrimus] = useState('');
  const [affiliation, setAffiliation] = useState('Lealista');
  const [origin, setOrigin] = useState('');
  const [flagship, setFlagship] = useState('');
  const [motto, setMotto] = useState('');
  const [color, setColor] = useState('#C5A059');
  const [emblemId, setEmblemId] = useState('rogue_trader');
  const [wikiText, setWikiText] = useState('');

  const [sfCategory, setSfCategory] = useState('');
  const [sfName, setSfName] = useState('');
  const [sfEmblemId, setSfEmblemId] = useState('rogue_trader');

  const [startMode, setStartMode] = useState('from_wiki');
  const [selectedMapNodeId, setSelectedMapNodeId] = useState(data.nodes[0]?.id || '');
  const [customStartNodeName, setCustomStartNodeName] = useState('');
  const [customStartNodeCategory, setCustomStartNodeCategory] = useState('fortress_asteroid');

  const [reviewSections, setReviewSections] = useState([]);
  const [reviewSubfactions, setReviewSubfactions] = useState([]);
  const [reviewEntities, setReviewEntities] = useState([]);

  const extractedWikiLocations = useMemo(() => extractLocationsFromWikiText(wikiText), [wikiText]);

  const aiRecommendedNodes = useMemo(() => {
    const scored = data.nodes.map((n) => {
      const neutralCount = (n.subUnits || []).filter((su) => su.controllerId === 'neutral').length;
      return { ...n, neutralCount };
    });
    return scored.sort((a, b) => b.neutralCount - a.neutralCount).slice(0, 3);
  }, [data.nodes]);

  const handleCopyPrompt = async () => {
    const textToCopy = wikiText.trim()
      ? FACTION_IMPORT_PROMPT.replace('[INCOLLA QUI IL TUO TESTO]', wikiText.trim())
      : FACTION_IMPORT_PROMPT;
    try {
      await navigator.clipboard.writeText(textToCopy);
      if (showToast) showToast('Prompt copiato negli appunti! Incollalo nella tua IA.');
    } catch {
      setShowPromptBox(true);
    }
  };

  const handleWikifyAndReview = () => {
    const result = extractFieldsAndEntitiesFromWikiText(wikiText, color);
    const {
      extractedName,
      extractedPrimus,
      extractedAffiliation,
      extractedMotto,
      extractedFlagship,
      extractedOrigin,
      extractedStart,
      subfactions,
      entities
    } = result;

    if (!name.trim() && extractedName) setName(extractedName);
    if (!primus.trim() && extractedPrimus) setPrimus(extractedPrimus);
    if (extractedAffiliation && ['Lealista', 'Traditore', 'Neutrale'].includes(extractedAffiliation)) {
      setAffiliation(extractedAffiliation);
    }
    if (!motto.trim() && extractedMotto) setMotto(extractedMotto);
    if (!flagship.trim() && extractedFlagship) setFlagship(extractedFlagship);
    if (!origin.trim() && extractedOrigin) setOrigin(extractedOrigin);

    const sections = result.sections || buildWikiSectionsFromText(wikiText);

    if (sfName.trim()) {
      subfactions.unshift({
        id: `sf-manual-${Date.now()}`,
        name: sfName.trim(),
        category: sfCategory || 'Altro / Forza Domestica',
        emblemId: sfEmblemId || 'rogue_trader',
        color,
        notes: `Contingente iniziale aggregato a ${name.trim() || extractedName || 'la Dinastia'}.`
      });
    }

    if (!customStartNodeName.trim()) {
      if (extractedStart) setCustomStartNodeName(extractedStart);
      else if (extractedWikiLocations.length > 0) setCustomStartNodeName(extractedWikiLocations[0]);
    }

    setReviewSections(sections);
    setReviewSubfactions(subfactions);
    setReviewEntities(entities);
    setStep('review');
  };

  const finalizeCreation = (e) => {
    if (e) e.preventDefault();
    const finalName = name.trim() || 'Dinastia Senza Nome';
    const finalPrimus = primus.trim() || 'Rogue Trader Primus';
    const dynId = `dyn-${Date.now()}`;

    const paragraphs = wikiText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter((p) => p && !p.startsWith('#') && !p.startsWith('|') && !p.startsWith('[') && p !== '---');

    const overview =
      paragraphs[0] ||
      `${finalName} è una dinastia di Rogue Trader guidata da ${finalPrimus}, schierata sul fronte ${affiliation} nella Coronid Prohibition Zone.`;

    const sectionsToSave =
      reviewSections.length > 0
        ? reviewSections
        : paragraphs.length > 1
        ? [{ title: 'I. Cronache e Background Dinastico', content: paragraphs.slice(1).join('\n\n') }]
        : [];

    const subfactionsToSave =
      reviewSubfactions.length > 0
        ? reviewSubfactions
        : sfName.trim()
        ? [
            {
              id: `sf-${Date.now()}`,
              name: sfName.trim(),
              category: sfCategory || 'Altro / Forza Domestica',
              emblemId: sfEmblemId || 'rogue_trader',
              color,
              notes: `Contingente iniziale aggregato a ${finalName}.`
            }
          ]
        : [];

    let nodeAction = null;
    if (startMode === 'ai_map_pick' && selectedMapNodeId) {
      const targetNode = data.nodes.find((n) => n.id === selectedMapNodeId);
      nodeAction = { type: 'claim_existing', nodeId: selectedMapNodeId, label: targetNode?.name };
    } else {
      const chosenName =
        startMode === 'from_wiki'
          ? customStartNodeName.trim() || extractedWikiLocations[0] || `Avamposto ${finalName}`
          : customStartNodeName.trim() || `Rifugio ${finalName.split(' ').pop()}`;

      const { x, y } = generateFreeCoordinates(data.nodes, data.mapTier || 1);
      const connections = findNearestNodeIds(x, y, data.nodes, 2);
      const catObj =
        NODE_CATEGORIES.find((c) => c.id === customStartNodeCategory) || NODE_CATEGORIES[2];

      const newNode = {
        id: `node-${Date.now()}`,
        name: chosenName,
        nodeCategory: catObj.id,
        type: catObj.label,
        coords: `CPZ-${Math.floor(10 + Math.random() * 89)} // ${x}.0N - ${y}.0E`,
        x,
        y,
        zone: startMode === 'from_wiki' ? 'Origine Wiki Dinastia' : 'Generato da IA',
        description: `Base operativa iniziale di ${finalName} (${finalPrimus}), integrata automaticamente nella carta della Coronid Prohibition Zone.`,
        connections,
        subUnits: [
          {
            id: `su-${Date.now()}-1`,
            name: `Fortezza / Attracco ${finalName}`,
            controllerId: dynId,
            note: 'Punto di partenza iniziale della dinastia.'
          },
          {
            id: `su-${Date.now()}-2`,
            name: 'Settore Periferico',
            controllerId: 'neutral',
            note: 'Area adiacente contendibile.'
          }
        ]
      };
      nodeAction = { type: 'create_node', node: newNode, label: newNode.name };
    }

    const newDynasty = {
      id: dynId,
      name: finalName,
      primus: finalPrimus,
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
      sections: sectionsToSave,
      subfactions: subfactionsToSave
    };

    const mappedEntities = reviewEntities.map((ent, idx) => ({
      id: `${ent.kind === 'unit' ? 'unit' : 'char'}-${Date.now()}-${idx}`,
      kind: ent.kind || 'character',
      dynastyId: dynId,
      subfactionId: null,
      name: ent.name,
      role: ent.role || (ent.kind === 'unit' ? 'Unità Nominativa' : 'Comandante'),
      status: ent.status || 'Attivo',
      imageUrl: '',
      bio: `Registrato dalla cronaca di ${finalName}.`,
      honors: [],
      evolution: ''
    }));

    const hasPrimus = mappedEntities.some(
      (c) => c.name.toLowerCase() === finalPrimus.toLowerCase()
    );
    const allChars = hasPrimus
      ? mappedEntities
      : [
          {
            id: `char-${Date.now()}-primus`,
            kind: 'character',
            dynastyId: dynId,
            subfactionId: null,
            name: finalPrimus,
            role: 'Rogue Trader Primus',
            status: 'Attivo',
            imageUrl: '',
            bio: `Detentore della Warrant of Trade di ${finalName}.`,
            honors: [
              {
                id: `h-init-${Date.now()}`,
                type: 'Onorificenza',
                title: 'Ingresso nella Zona Proibita',
                date: '014.M31'
              }
            ],
            evolution: ''
          },
          ...mappedEntities
        ];

    onCreate(newDynasty, allChars, nodeAction);
  };

  return (
    <ModalWrapper
      title={
        step === 'review'
          ? 'Revisione & Conferma Dati Wikipizzati'
          : 'Wizard Nuova Dinastia (Rogue Trader Primus)'
      }
      onClose={onClose}
      wide
    >
      {step === 'edit' ? (
        <form onSubmit={finalizeCreation} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[#C5A059] mb-1">Nome Dinastia *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="es. Casa Waldenstein"
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
              />
            </div>
            <div>
              <label className="block text-[#C5A059] mb-1">Rogue Trader Primus *</label>
              <input
                value={primus}
                onChange={(e) => setPrimus(e.target.value)}
                placeholder="es. Alexander von Waldenstein"
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
              />
            </div>
            <div>
              <label className="block text-[#C5A059] mb-1">Affiliazione *</label>
              <select
                value={affiliation}
                onChange={(e) => setAffiliation(e.target.value)}
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
              >
                <option value="Lealista">Lealista</option>
                <option value="Traditore">Traditore</option>
                <option value="Neutrale">Neutrale</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[#C5A059] mb-1">Nave Ammiraglia</label>
              <input
                value={flagship}
                onChange={(e) => setFlagship(e.target.value)}
                placeholder="es. Incrociatore pesante Auctoritas"
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
              />
            </div>
            <div>
              <label className="block text-[#C5A059] mb-1">Motto Dinastico</label>
              <input
                value={motto}
                onChange={(e) => setMotto(e.target.value)}
                placeholder="es. Nullius fortunae obnoxii"
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
              />
            </div>
            <div>
              <label className="block text-[#C5A059] mb-1">Colore &amp; Emblema</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-9 h-9 bg-transparent border-0 cursor-pointer shrink-0"
                />
                <select
                  value={emblemId}
                  onChange={(e) => setEmblemId(e.target.value)}
                  className="flex-1 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-2 text-[#E6E0D4]"
                >
                  {EMBLEM_LIBRARY.map((em) => (
                    <option key={em.id} value={em.id}>
                      {em.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[#C5A059]">
                Panoramica / Testo Wiki Dinastia
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPromptBox((prev) => !prev)}
                  className="px-2.5 py-1.5 rounded bg-[#161920] hover:bg-[#1C2028] border border-[#C5A059]/50 text-[#E6C987] font-medium"
                >
                  Genera Prompt per Fazione
                </button>
                <button
                  type="button"
                  onClick={handleWikifyAndReview}
                  className="px-3 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/60 text-[#E6C987] font-semibold flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
                  Wikipeizza &amp; Revisiona
                </button>
              </div>
            </div>

            {showPromptBox && (
              <div className="p-3 rounded-lg bg-[#0E1116] border border-[#C5A059]/40 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#E6C987] font-semibold">
                    Copia questo prompt, incollalo in una IA (ChatGPT / Claude / Gemini) e poi re-incolla qui la risposta:
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="px-2.5 py-1 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-[11px] font-semibold"
                  >
                    Copia Prompt
                  </button>
                </div>
                <textarea
                  readOnly
                  rows={8}
                  value={
                    wikiText.trim()
                      ? FACTION_IMPORT_PROMPT.replace('[INCOLLA QUI IL TUO TESTO]', wikiText.trim())
                      : FACTION_IMPORT_PROMPT
                  }
                  className="w-full bg-[#161920] border border-[#C5A059]/25 rounded p-2 font-mono-imp text-[11px] text-[#D1C9BA]"
                />
              </div>
            )}

            <textarea
              rows={5}
              value={wikiText}
              onChange={(e) => setWikiText(e.target.value)}
              placeholder="Incolla qui la risposta strutturata generata dall'IA (con [DINASTIA], [SOTTOFAZIONI], [PERSONAGGI], [UNITA], [WIKI]) oppure il tuo testo libero..."
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-[#101318] border border-[#C5A059]/35 space-y-3">
            <div className="flex items-center gap-1.5 text-[#E6C987] font-imperial text-sm">
              <MapPin className="w-4 h-4 text-[#C5A059]" />
              Punto di Partenza sulla Mappa Stellare
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setStartMode('from_wiki')}
                className={`p-2.5 rounded border text-left ${
                  startMode === 'from_wiki'
                    ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]'
                    : 'bg-[#161920] border-[#C5A059]/20 text-[#9CA3AF]'
                }`}
              >
                <div className="font-semibold">A) Da Testo Wiki</div>
                <div className="text-[10px] opacity-80">Usa un luogo estratto dal tuo background</div>
              </button>
              <button
                type="button"
                onClick={() => setStartMode('ai_map_pick')}
                className={`p-2.5 rounded border text-left ${
                  startMode === 'ai_map_pick'
                    ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]'
                    : 'bg-[#161920] border-[#C5A059]/20 text-[#9CA3AF]'
                }`}
              >
                <div className="font-semibold">B) Consigliato da IA</div>
                <div className="text-[10px] opacity-80">Scegli tra i nodi liberi sulla mappa attuale</div>
              </button>
              <button
                type="button"
                onClick={() => setStartMode('ai_new_node')}
                className={`p-2.5 rounded border text-left ${
                  startMode === 'ai_new_node'
                    ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]'
                    : 'bg-[#161920] border-[#C5A059]/20 text-[#9CA3AF]'
                }`}
              >
                <div className="font-semibold">C) Nuovo Nodo IA</div>
                <div className="text-[10px] opacity-80">Genera un nuovo avamposto sulla mappa</div>
              </button>
            </div>

            {startMode === 'from_wiki' && (
              <div className="space-y-2">
                {extractedWikiLocations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#9CA3AF]">Luoghi rilevati nel testo:</span>
                    {extractedWikiLocations.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => setCustomStartNodeName(loc)}
                        className="px-2 py-0.5 rounded bg-[#1C2028] border border-[#C5A059]/40 text-[11px] text-[#E6C987]"
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    value={customStartNodeName}
                    onChange={(e) => setCustomStartNodeName(e.target.value)}
                    placeholder="Nome nodo tratto dalla Wiki (es. Saxum Iuramenti)"
                    className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"
                  />
                  <select
                    value={customStartNodeCategory}
                    onChange={(e) => setCustomStartNodeCategory(e.target.value)}
                    className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
                  >
                    {NODE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {startMode === 'ai_map_pick' && (
              <div className="space-y-2">
                <p className="text-[11px] text-[#9CA3AF]">
                  L&apos;Archivista IA suggerisce i nodi con il maggior numero di sub-unità attualmente libere:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {aiRecommendedNodes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setSelectedMapNodeId(n.id)}
                      className={`p-2 rounded border text-left ${
                        selectedMapNodeId === n.id
                          ? 'bg-[#C5A059]/20 border-[#C5A059] text-[#F3DFB1]'
                          : 'bg-[#161920] border-[#C5A059]/20 text-[#D1C9BA]'
                      }`}
                    >
                      <div className="font-semibold truncate">{n.name}</div>
                      <div className="text-[10px] text-[#9CA3AF]">{n.neutralCount} sub-unità libere</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {startMode === 'ai_new_node' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={customStartNodeName}
                  onChange={(e) => setCustomStartNodeName(e.target.value)}
                  placeholder="Lascia vuoto per nome generato da IA..."
                  className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"
                />
                <select
                  value={customStartNodeCategory}
                  onChange={(e) => setCustomStartNodeCategory(e.target.value)}
                  className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
                >
                  {NODE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-lg bg-[#101318] border border-[#C5A059]/25 space-y-2.5">
            <div className="text-[#E6C987] font-semibold">Prima Sottofazione Aggregata (opzionale)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={sfName}
                onChange={(e) => setSfName(e.target.value)}
                placeholder="Nome reparto (es. Dusk Raiders)"
                className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"
              />
              <select
                value={sfCategory}
                onChange={(e) => {
                  setSfCategory(e.target.value);
                  if (e.target.value) setSfEmblemId(suggestEmblemId(e.target.value));
                }}
                className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
              >
                <option value="">— Seleziona categoria —</option>
                {SUBFACTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <HeraldryEmblemSVG emblemId={sfEmblemId} color={color} className="w-8 h-8 shrink-0" />
                <select
                  value={sfEmblemId}
                  onChange={(e) => setSfEmblemId(e.target.value)}
                  className="flex-1 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
                >
                  {EMBLEM_LIBRARY.map((em) => (
                    <option key={em.id} value={em.id}>
                      {em.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleWikifyAndReview}
              className="flex-1 py-2.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/60 text-[#E6C987] font-semibold"
            >
              Wikipeizza &amp; Revisiona Dati
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold"
            >
              Crea Dinastia &amp; Aggiorna Mappa
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4 text-xs">
          <p className="text-[#9CA3AF]">
            Verifica e correggi tramite menu a tendina i dati estratti dalla wikipizzazione prima di approvare la creazione della Dinastia.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded bg-[#101318] border border-[#C5A059]/25">
            <div>
              <label className="block text-[#C5A059] mb-1">Dinastia</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"
              />
            </div>
            <div>
              <label className="block text-[#C5A059] mb-1">Primus</label>
              <input
                value={primus}
                onChange={(e) => setPrimus(e.target.value)}
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"
              />
            </div>
            <div>
              <label className="block text-[#C5A059] mb-1">Affiliazione</label>
              <select
                value={affiliation}
                onChange={(e) => setAffiliation(e.target.value)}
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"
              >
                <option value="Lealista">Lealista</option>
                <option value="Traditore">Traditore</option>
                <option value="Neutrale">Neutrale</option>
              </select>
            </div>
          </div>

          <div className="p-3 rounded bg-[#101318] border border-[#C5A059]/25 space-y-2">
            <div className="font-semibold text-[#E6C987]">
              Sottofazioni Rilevate ({reviewSubfactions.length})
            </div>
            {reviewSubfactions.length === 0 ? (
              <p className="text-[#6B7280] italic">Nessuna sottofazione rilevata.</p>
            ) : (
              reviewSubfactions.map((sf, idx) => (
                <div key={sf.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-[#161920] p-2 rounded">
                  <input
                    value={sf.name}
                    onChange={(e) =>
                      setReviewSubfactions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                      )
                    }
                    className="sm:col-span-5 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1 text-[#E6E0D4]"
                  />
                  <select
                    value={sf.category}
                    onChange={(e) =>
                      setReviewSubfactions((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, category: e.target.value, emblemId: suggestEmblemId(e.target.value) }
                            : item
                        )
                      )
                    }
                    className="sm:col-span-6 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1 text-[#E6E0D4]"
                  >
                    {SUBFACTION_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setReviewSubfactions((prev) => prev.filter((_, i) => i !== idx))}
                    className="sm:col-span-1 text-red-300 hover:text-red-200 flex justify-center"
                    title="Rimuovi sottofazione"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="p-3 rounded bg-[#101318] border border-[#C5A059]/25 space-y-2">
            <div className="font-semibold text-[#E6C987]">
              Personaggi &amp; Unità Rilevati ({reviewEntities.length})
            </div>
            {reviewEntities.length === 0 ? (
              <p className="text-[#6B7280] italic">Nessun personaggio o unità estratto.</p>
            ) : (
              reviewEntities.map((ent, idx) => (
                <div key={ent.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-[#161920] p-2 rounded">
                  <input
                    value={ent.name}
                    onChange={(e) =>
                      setReviewEntities((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                      )
                    }
                    className="sm:col-span-4 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1 text-[#E6E0D4]"
                  />
                  <input
                    value={ent.role}
                    onChange={(e) =>
                      setReviewEntities((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, role: e.target.value } : item))
                      )
                    }
                    className="sm:col-span-4 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1 text-[#E6E0D4]"
                  />
                  <select
                    value={ent.kind || 'character'}
                    onChange={(e) =>
                      setReviewEntities((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, kind: e.target.value } : item))
                      )
                    }
                    className="sm:col-span-2 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1 text-[#E6E0D4]"
                  >
                    <option value="character">Personaggio</option>
                    <option value="unit">Unità</option>
                  </select>
                  <select
                    value={ent.status || 'Attivo'}
                    onChange={(e) =>
                      setReviewEntities((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, status: e.target.value } : item))
                      )
                    }
                    className="sm:col-span-1 bg-[#0F1115] border border-[#C5A059]/30 rounded px-1 py-1 text-[#E6E0D4]"
                  >
                    {CHARACTER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setReviewEntities((prev) => prev.filter((_, i) => i !== idx))}
                    className="sm:col-span-1 text-red-300 hover:text-red-200 flex justify-center"
                    title="Rimuovi voce"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="p-3 rounded bg-[#101318] border border-[#C5A059]/25 space-y-1.5">
            <div className="font-semibold text-[#E6C987]">
              Sezioni Enciclopediche Pronte ({reviewSections.length})
            </div>
            {reviewSections.map((sec, idx) => (
              <div key={idx} className="text-[11px] text-[#D1C9BA]">
                • <span className="text-[#F3DFB1] font-medium">{sec.title}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => setStep('edit')}
              className="px-4 py-2.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/40 text-[#E6C987] font-semibold"
            >
              ← Torna al Testo
            </button>
            <button
              type="button"
              onClick={finalizeCreation}
              className="flex-1 py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold"
            >
              Approva &amp; Crea Dinastia
            </button>
          </div>
        </div>
      )}
    </ModalWrapper>
  );
}

function AddSubfactionModal({ dynasty, onClose, onAdd }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState(SUBFACTION_CATEGORIES[0]);
  const [emblemId, setEmblemId] = useState(suggestEmblemId(SUBFACTION_CATEGORIES[0]));
  const [color, setColor] = useState(dynasty?.color || '#C5A059');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      id: `sf-${Date.now()}`,
      name: name.trim(),
      category,
      emblemId,
      color,
      notes: notes.trim()
    });
  };

  return (
    <ModalWrapper title={`Aggrega Sottofazione — ${dynasty?.name || ''}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div>
          <label className="block text-[#C5A059] mb-1">Categoria Horus Heresy</label>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              const suggested = suggestEmblemId(e.target.value);
              setEmblemId(suggested);
              const found = EMBLEM_LIBRARY.find((x) => x.id === suggested);
              if (found) setColor(found.defaultColor);
            }}
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          >
            {SUBFACTION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[#C5A059] mb-1">Nome della Formazione *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="es. 418ª Coorte Solar Auxilia"
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          />
        </div>

        <div>
          <label className="block text-[#C5A059] mb-1">Emblema Araldico (suggerito automaticamente, modificabile)</label>
          <div className="flex items-center gap-2.5">
            <HeraldryEmblemSVG emblemId={emblemId} color={color} className="w-10 h-10 shrink-0" />
            <select
              value={emblemId}
              onChange={(e) => setEmblemId(e.target.value)}
              className="flex-1 bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-2 text-[#E6E0D4]"
            >
              {EMBLEM_LIBRARY.map((em) => (
                <option key={em.id} value={em.id}>
                  {em.label}
                </option>
              ))}
            </select>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-9 h-9 bg-transparent border-0 cursor-pointer shrink-0"
            />
          </div>
        </div>

        <div>
          <label className="block text-[#C5A059] mb-1">Note Narrative</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          />
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold"
        >
          Aggrega Sottofazione
        </button>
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
    setImageUrl(await compressImageFile(file, 900, 0.82));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      id: `${isUnit ? 'unit' : 'char'}-${Date.now()}`,
      kind,
      dynastyId: dynasty?.id || '',
      subfactionId: subfactionId || null,
      name: name.trim(),
      role: roleTitle.trim() || (isUnit ? 'Unità Nominativa' : 'Ufficiale'),
      status,
      imageUrl,
      bio: bio.trim() || 'In servizio attivo nella Coronid Prohibition Zone.',
      honors: [],
      evolution: ''
    });
  };

  return (
    <ModalWrapper title={isUnit ? 'Nuova Unità Nominativa' : 'Nuovo Personaggio / Comandante'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div>
          <label className="block text-[#C5A059] mb-1">Nome *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isUnit ? 'es. 31ª Compagnia Breacher' : 'es. Centurione Hadran Morn'}
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-[#C5A059] mb-1">Ruolo / Titolo</label>
            <input
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder={isUnit ? 'es. Fanteria Pesante' : 'es. Rogue Trader Scion'}
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
            />
          </div>
          <div>
            <label className="block text-[#C5A059] mb-1">Stato Operativo</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
            >
              {CHARACTER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-[#C5A059] mb-1">Sottofazione di Appartenenza</label>
          <select
            value={subfactionId}
            onChange={(e) => setSubfactionId(e.target.value)}
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          >
            <option value="">Corte Dinastica / Ciurma</option>
            {(dynasty?.subfactions || []).map((sf) => (
              <option key={sf.id} value={sf.id}>
                {sf.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[#C5A059] mb-1">Foto Miniatura / Ritratto</label>
          <input type="file" accept="image/*" onChange={handlePhoto} className="text-[11px] text-[#9CA3AF]" />
        </div>
        <div>
          <label className="block text-[#C5A059] mb-1">Biografia / Tratti Distintivi</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold"
        >
          Salva nell&apos;Ordine di Battaglia
        </button>
      </form>
    </ModalWrapper>
  );
}

function BattleWizardModal({ data, onClose, onCreate }) {
  const factionOptions = [
    ...data.dynasties.map((d) => ({ id: d.id, name: d.name })),
    { id: 'cordon-gholem', name: 'Forze Autonome del Cordone / Gholem-Ships' },
    { id: 'neutral-garrison', name: 'Guarnigione Locale / Xenos' }
  ];

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('014.M31');
  const [nodeId, setNodeId] = useState(data.nodes[0]?.id || '');
  const [commanderA, setCommanderA] = useState(factionOptions[0]?.id || 'cordon-gholem');
  const [alliesA, setAlliesA] = useState([]);
  const [commanderB, setCommanderB] = useState(factionOptions[1]?.id || factionOptions[0]?.id || 'neutral-garrison');
  const [alliesB, setAlliesB] = useState([]);
  const [outcomeKey, setOutcomeKey] = useState('decisive_a');
  const [notes, setNotes] = useState('');
  const [customQuote, setCustomQuote] = useState('');
  const [selectedCharIds, setSelectedCharIds] = useState([]);
  const [battleImageUrl, setBattleImageUrl] = useState('');

  const getFactionName = (id) => factionOptions.find((f) => f.id === id)?.name || 'Forza Ignota';
  const sideALabel = [commanderA, ...alliesA].filter(Boolean).map(getFactionName).join(' + ');
  const sideBLabel = [commanderB, ...alliesB].filter(Boolean).map(getFactionName).join(' + ');

  const outcomeOptions = [
    { key: 'decisive_a', label: `Vittoria Decisiva — ${sideALabel}` },
    { key: 'marginal_a', label: `Vittoria Marginale — ${sideALabel}` },
    { key: 'draw', label: 'Pareggio Tattico / Stallo' },
    { key: 'marginal_b', label: `Vittoria Marginale — ${sideBLabel}` },
    { key: 'decisive_b', label: `Vittoria Decisiva — ${sideBLabel}` }
  ];

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBattleImageUrl(await compressImageFile(file, 1200, 0.82));
  };

  const toggleChar = (id) => {
    setSelectedCharIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const node = data.nodes.find((n) => n.id === nodeId);
    const outcomeLabel = outcomeOptions.find((o) => o.key === outcomeKey)?.label || outcomeOptions[0].label;
    const taggedNames = data.characters
      .filter((c) => selectedCharIds.includes(c.id))
      .map((c) => c.name)
      .join(', ');

    const newBattle = {
      id: `battle-${Date.now()}`,
      title: title.trim(),
      date: date.trim() || '014.M31',
      nodeId,
      belligerentA: sideALabel,
      belligerentB: sideBLabel,
      outcome: outcomeLabel,
      characterIds: selectedCharIds,
      imageUrl: battleImageUrl,
      quote:
        customQuote.trim() ||
        `«Le registrazioni vox di ${node?.name || 'questo settore'} confermano la ferocia dello scontro tra ${sideALabel} e ${sideBLabel}.» — Archivio Remembrancer, ${date}`,
      summary:
        notes.trim() ||
        `Nel ${date}, presso ${node?.name || 'la Coronid Prohibition Zone'}, le forze di ${sideALabel} hanno affrontato ${sideBLabel}. ${
          taggedNames ? `Hanno preso parte alle operazioni: ${taggedNames}. ` : ''
        }Lo scontro si è concluso con il seguente esito: ${outcomeLabel}.`,
      sections: [
        {
          title: 'I. Svolgimento Tattico',
          content:
            notes.trim() ||
            `Le manovre condotte nell'area di ${node?.name || 'settore'} hanno determinato un rapido cambiamento del controllo strategico locale.`
        }
      ]
    };

    onCreate(newBattle, {});
  };

  return (
    <ModalWrapper title="Registro Battaglie & Megabattle (Archivista IA)" onClose={onClose} wide>
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[#C5A059] mb-1">Titolo della Battaglia *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder='es. Assalto allo Space Hulk Ferrum Maledictum'
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
            />
          </div>
          <div>
            <label className="block text-[#C5A059] mb-1">Data Imperiale</label>
            <input
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 font-mono-imp text-[#E6E0D4]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded bg-[#101318] border border-[#C5A059]/25 space-y-2">
            <label className="block text-[#C5A059] font-semibold">Schieramento A (Comandante)</label>
            <select
              value={commanderA}
              onChange={(e) => setCommanderA(e.target.value)}
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
            >
              {factionOptions.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            {alliesA.map((aid, idx) => (
              <div key={idx} className="flex gap-1.5">
                <select
                  value={aid}
                  onChange={(e) =>
                    setAlliesA((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  className="flex-1 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6E0D4]"
                >
                  {factionOptions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setAlliesA((prev) => prev.filter((_, i) => i !== idx))}
                  className="px-2 text-red-300"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setAlliesA((prev) => [...prev, factionOptions[0]?.id || 'cordon-gholem'])}
              className="text-[11px] text-[#C5A059] hover:underline"
            >
              + Alleato (Megabattle)
            </button>
          </div>

          <div className="p-3 rounded bg-[#101318] border border-[#C5A059]/25 space-y-2">
            <label className="block text-[#C5A059] font-semibold">Schieramento B (Comandante)</label>
            <select
              value={commanderB}
              onChange={(e) => setCommanderB(e.target.value)}
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
            >
              {factionOptions.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            {alliesB.map((aid, idx) => (
              <div key={idx} className="flex gap-1.5">
                <select
                  value={aid}
                  onChange={(e) =>
                    setAlliesB((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  className="flex-1 bg-[#0F1115] border border-[#C5A059]/25 rounded px-2 py-1 text-[#E6E0D4]"
                >
                  {factionOptions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setAlliesB((prev) => prev.filter((_, i) => i !== idx))}
                  className="px-2 text-red-300"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setAlliesB((prev) => [...prev, factionOptions[0]?.id || 'neutral-garrison'])}
              className="text-[11px] text-[#C5A059] hover:underline"
            >
              + Alleato (Megabattle)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[#C5A059] mb-1">Nodo Stellare</label>
            <select
              value={nodeId}
              onChange={(e) => setNodeId(e.target.value)}
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-2 text-[#E6E0D4]"
            >
              {data.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[#C5A059] mb-1">Esito dello Scontro</label>
            <select
              value={outcomeKey}
              onChange={(e) => setOutcomeKey(e.target.value)}
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-2 text-[#E6E0D4]"
            >
              {outcomeOptions.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {data.characters.length > 0 && (
          <div>
            <label className="block text-[#C5A059] mb-1">Personaggi &amp; Unità Presenti</label>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded bg-[#0F1115] border border-[#C5A059]/20">
              {data.characters.map((c) => {
                const sel = selectedCharIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleChar(c.id)}
                    className={`px-2 py-1 rounded text-[11px] border ${
                      sel
                        ? 'bg-[#C5A059] text-[#0F1115] border-[#C5A059] font-semibold'
                        : 'bg-[#161920] text-[#D1C9BA] border-[#C5A059]/25'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className="block text-[#C5A059] mb-1">Riassunto / Punti Chiave della Partita</label>
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Inserisci un breve elenco di eventi oppure un racconto narrativo..."
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[#C5A059] mb-1">Citazione / Estratto (opzionale)</label>
            <input
              value={customQuote}
              onChange={(e) => setCustomQuote(e.target.value)}
              placeholder="Lascia vuoto per generazione IA"
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
            />
          </div>
          <div>
            <label className="block text-[#C5A059] mb-1">Pict-Capture (Foto Battaglia)</label>
            <input type="file" accept="image/*" onChange={handlePhoto} className="text-[11px] text-[#9CA3AF] mt-1" />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold"
        >
          Genera &amp; Archivia Cronaca Wiki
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cat = NODE_CATEGORIES.find((c) => c.id === nodeCategory) || NODE_CATEGORIES[0];
    const { x, y } = generateFreeCoordinates(data.nodes, data.mapTier || 1);
    const connections = findNearestNodeIds(x, y, data.nodes, 2);

    onAdd({
      id: `node-${Date.now()}`,
      name: name.trim(),
      nodeCategory: cat.id,
      type: cat.label,
      coords: `CPZ-GM // ${x}.0N - ${y}.0E`,
      x,
      y,
      zone: zone.trim() || 'Interno Proibito',
      description: description.trim() || 'Settore recentemente cartografato nella Coronid Prohibition Zone.',
      connections,
      subUnits: [
        { id: `su-${Date.now()}-1`, name: 'Settore Primario', controllerId: 'neutral', note: 'Obiettivo strategico.' },
        { id: `su-${Date.now()}-2`, name: 'Accesso Orbitale', controllerId: 'neutral', note: 'Zona di sbarco.' }
      ]
    });
  };

  return (
    <ModalWrapper title="Aggiungi Nuovo Nodo Stellare (GM)" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div>
          <label className="block text-[#C5A059] mb-1">Nome Nodo *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder='es. Hulk "Omen of Iron"'
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          />
        </div>
        <div>
          <label className="block text-[#C5A059] mb-1">Tipologia Cartografica (inclusi Space Hulk)</label>
          <select
            value={nodeCategory}
            onChange={(e) => setNodeCategory(e.target.value)}
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          >
            {NODE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[#C5A059] mb-1">Settore / Zona</label>
          <input
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          />
        </div>
        <div>
          <label className="block text-[#C5A059] mb-1">Descrizione</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold"
        >
          Posiziona sulla Mappa
        </button>
      </form>
    </ModalWrapper>
  );
}
