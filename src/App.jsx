import React, { useState, useEffect, useMemo, useRef } from 'react';

// ============================================================================
// CLIENT SUPABASE NATIVO INTEGRATO (ZERO DIPENDENZE ESTERNE)
// Funziona sia in Preview locale sia in produzione su Vercel + Supabase
// ============================================================================
const SUPABASE_URL = (() => {
  try {
    return String(import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
})();

const SUPABASE_ANON_KEY = (() => {
  try {
    return String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  } catch {
    return '';
  }
})();

const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const AUTH_STORAGE_KEY = 'hh_rogue_wars_sb_auth';

function getStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getAuthHeaders(extra = {}) {
  const auth = getStoredAuth();
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    ...extra
  };
  // Invia Authorization Bearer solo se presente un JWT (compatibile anche con chiavi sb_publishable_...)
  if (auth?.access_token) {
    headers.Authorization = `Bearer ${auth.access_token}`;
  } else if (SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.startsWith('sb_')) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }
  return headers;
}

async function sbRestGet(table, query = 'select=*') {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(`Supabase GET ${table} failed (${res.status})`);
  return res.json();
}

async function sbRestUpsert(table, rows) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates'
    }),
    body: JSON.stringify(rows)
  });
  if (!res.ok) throw new Error(`Supabase UPSERT ${table} failed (${res.status})`);
}

async function sbRestDeleteNotIn(table, column, keepIds = []) {
  // Se la lista è vuota, cancella tutte le righe della tabella (es. al reset su campagna pulita)
  const filter = keepIds.length
    ? `${encodeURIComponent(column)}=not.in.(${keepIds.map((id) => `"${String(id).replace(/"/g, '')}"`).join(',')})`
    : `${encodeURIComponent(column)}=not.is.null`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filter}`, {
    method: 'DELETE',
    headers: getAuthHeaders({ Prefer: 'return=minimal' })
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Supabase DELETE ${table} failed (${res.status})`);
  }
}

async function getCurrentUserProfile() {
  if (!isSupabaseConfigured) return null;
  const auth = getStoredAuth();
  if (!auth?.access_token || !auth?.user?.id) return null;

  try {
    const rows = await sbRestGet('profiles', `select=*&id=eq.${encodeURIComponent(auth.user.id)}`);
    const profile = rows?.[0];
    return {
      userId: auth.user.id,
      email: auth.user.email,
      role: profile?.role || 'player',
      dynastyId: profile?.dynasty_id || null,
      label: profile?.display_name || auth.user.email
    };
  } catch {
    return {
      userId: auth.user.id,
      email: auth.user.email,
      role: 'player',
      dynastyId: null,
      label: auth.user.email
    };
  }
}

async function signInWithEmail(email, password) {
  if (!isSupabaseConfigured) throw new Error('Supabase non configurato.');
  const cleanEmail = String(email || '').trim().toLowerCase();
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email: cleanEmail, password })
  });
  const rawText = await res.text();
  let payload = {};
  try {
    payload = rawText ? JSON.parse(rawText) : {};
  } catch {
    payload = { message: rawText };
  }
  if (!res.ok) {
    const code = payload?.error_code || payload?.code || '';
    const detail =
      payload?.error_description ||
      payload?.msg ||
      payload?.message ||
      payload?.error ||
      'Risposta vuota da Supabase';
    const hint = payload?.hint ? ` (${payload.hint})` : '';

    if (code === 'email_not_confirmed' || String(detail).toLowerCase().includes('email not confirmed')) {
      throw new Error("Email non confermata su Supabase: ricrea l'utente spuntando Auto Confirm User.");
    }
    if (res.status === 401 && String(detail).toLowerCase().includes('api key')) {
      throw new Error(`Chiave Supabase non valida [HTTP 401]: ${detail}${hint}`);
    }
    if (res.status === 404) {
      throw new Error(`URL Supabase non trovato [HTTP 404]. Verifica VITE_SUPABASE_URL su Vercel (${SUPABASE_URL}).`);
    }
    throw new Error(`[HTTP ${res.status}${code ? ` · ${code}` : ''}] ${detail}${hint}`);
  }
  if (!payload?.access_token) {
    throw new Error('Risposta inattesa da Supabase: token di sessione assente.');
  }
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
  return getCurrentUserProfile();
}

async function signUpWithEmail(email, password, displayName = '') {
  if (!isSupabaseConfigured) throw new Error('Supabase non configurato.');
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(displayName || '').trim() || cleanEmail.split('@')[0];

  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: cleanEmail,
      password,
      data: { display_name: cleanName }
    })
  });

  const rawText = await res.text();
  let payload = {};
  try {
    payload = rawText ? JSON.parse(rawText) : {};
  } catch {
    payload = { message: rawText };
  }

  if (!res.ok) {
    const detail =
      payload?.error_description ||
      payload?.msg ||
      payload?.message ||
      payload?.error ||
      'Errore durante la registrazione.';
    throw new Error(`[HTTP ${res.status}] ${detail}`);
  }

  // Se Supabase restituisce subito il token (conferma email disattivata), effettua login immediato
  if (payload?.access_token) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
    const userId = payload?.user?.id;
    if (userId) {
      try {
        await sbRestUpsert('profiles', [
          {
            id: userId,
            email: cleanEmail,
            display_name: cleanName,
            role: 'player'
          }
        ]);
      } catch {
        // Ignora se la policy RLS richiede un inserimento manuale del profilo
      }
    }
    const profile = await getCurrentUserProfile();
    return { needsEmailConfirmation: false, profile };
  }

  return { needsEmailConfirmation: true, profile: null };
}

async function signOutUser() {
  if (!isSupabaseConfigured) return;
  try {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
  } catch {
    // Ignora errori di rete in logout
  }
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

async function uploadMediaFile(file, folder = 'uploads') {
  if (!isSupabaseConfigured) return null;
  const ext = file.name?.split('.').pop() || 'jpg';
  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/campaign-media/${filePath}`, {
    method: 'POST',
    headers: getAuthHeaders({
      'Content-Type': file.type || 'image/jpeg',
      'x-upsert': 'false'
    }),
    body: file
  });
  if (!res.ok) throw new Error(`Upload storage fallito (${res.status})`);
  return `${SUPABASE_URL}/storage/v1/object/public/campaign-media/${filePath}`;
}

async function loadCampaignFromSupabase() {
  if (!isSupabaseConfigured) return null;

  const [metaRows, nodes, dynasties, characters, battles, timelineEvents, voxDispatches] =
    await Promise.all([
      sbRestGet('campaign_meta', 'select=*&id=eq.1'),
      sbRestGet('map_nodes', 'select=*&order=created_at.asc'),
      sbRestGet('dynasties', 'select=*&order=created_at.asc'),
      sbRestGet('characters', 'select=*&order=created_at.asc'),
      sbRestGet('battles', 'select=*&order=created_at.desc'),
      sbRestGet('timeline_events', 'select=*&order=created_at.desc'),
      sbRestGet('vox_dispatches', 'select=*&order=created_at.desc')
    ]);

  const meta = metaRows?.[0];
  return {
    schemaVersion: meta?.schema_version || 4,
    mapTier: meta?.map_tier || 1,
    nodes: (nodes || []).map((n) => ({
      id: n.id,
      name: n.name,
      nodeCategory: n.node_category,
      type: n.type,
      coords: n.coords,
      x: Number(n.x),
      y: Number(n.y),
      zone: n.zone,
      description: n.description,
      connections: n.connections || [],
      subUnits: n.sub_units || []
    })),
    dynasties: (dynasties || []).map((d) => ({
      id: d.id,
      name: d.name,
      primus: d.primus,
      affiliation: d.affiliation,
      origin: d.origin || '',
      flagship: d.flagship || '',
      motto: d.motto || '',
      heraldry: d.heraldry || '',
      emblemId: d.emblem_id || 'rogue_trader',
      color: d.color || '#C5A059',
      bannerUrl: d.banner_url || '',
      groupPhotoUrl: d.group_photo_url || '',
      startingNodeId: d.starting_node_id || null,
      overview: d.overview || '',
      sections: d.sections || [],
      subfactions: d.subfactions || []
    })),
    characters: (characters || []).map((c) => ({
      id: c.id,
      kind: c.kind || 'character',
      dynastyId: c.dynasty_id,
      subfactionId: c.subfaction_id,
      name: c.name,
      role: c.role || '',
      status: c.status || 'Attivo',
      imageUrl: c.image_url || '',
      bio: c.bio || '',
      honors: c.honors || [],
      evolution: c.evolution || ''
    })),
    battles: (battles || []).map((b) => ({
      id: b.id,
      title: b.title,
      date: b.date,
      nodeId: b.node_id,
      belligerentA: b.belligerent_a,
      belligerentB: b.belligerent_b,
      outcome: b.outcome,
      characterIds: b.character_ids || [],
      imageUrl: b.image_url || '',
      quote: b.quote || '',
      summary: b.summary || '',
      sections: b.sections || []
    })),
    timelineEvents: (timelineEvents || []).map((t) => ({
      id: t.id,
      date: t.date,
      category: t.category,
      title: t.title,
      summary: t.summary,
      relatedNodeId: t.related_node_id,
      author: t.author || 'Archivista'
    })),
    voxDispatches: (voxDispatches || []).map((v) => ({
      id: v.id,
      date: v.date,
      senderName: v.sender_name,
      dynastyId: v.dynasty_id || null,
      channel: v.channel,
      title: v.title,
      body: v.body
    }))
  };
}

async function syncCampaignToSupabase(data, options = {}) {
  if (!isSupabaseConfigured || !data) return;
  const { purgeMissing = false } = options;

  await sbRestUpsert('campaign_meta', [
    {
      id: 1,
      schema_version: data.schemaVersion || 4,
      map_tier: data.mapTier || 1,
      updated_at: new Date().toISOString()
    }
  ]);

  // Ordine di pulizia rispettando le foreign key (characters -> dynasties, battles -> map_nodes)
  if (purgeMissing) {
    await sbRestDeleteNotIn('battles', 'id', (data.battles || []).map((b) => b.id));
    await sbRestDeleteNotIn('characters', 'id', (data.characters || []).map((c) => c.id));
    await sbRestDeleteNotIn('dynasties', 'id', (data.dynasties || []).map((d) => d.id));
    await sbRestDeleteNotIn('map_nodes', 'id', (data.nodes || []).map((n) => n.id));
    await sbRestDeleteNotIn('timeline_events', 'id', (data.timelineEvents || []).map((t) => t.id));
    await sbRestDeleteNotIn('vox_dispatches', 'id', (data.voxDispatches || []).map((v) => v.id));
  }

  if (data.nodes?.length) {
    await sbRestUpsert(
      'map_nodes',
      data.nodes.map((n) => ({
        id: n.id,
        name: n.name,
        node_category: n.nodeCategory || 'imperial_world',
        type: n.type || 'Mondo Imperiale',
        coords: n.coords || '',
        x: n.x,
        y: n.y,
        zone: n.zone || '',
        description: n.description || '',
        connections: n.connections || [],
        sub_units: n.subUnits || []
      }))
    );
  }

  if (data.dynasties?.length) {
    await sbRestUpsert(
      'dynasties',
      data.dynasties.map((d) => ({
        id: d.id,
        name: d.name,
        primus: d.primus,
        affiliation: d.affiliation,
        origin: d.origin || '',
        flagship: d.flagship || '',
        motto: d.motto || '',
        heraldry: d.heraldry || '',
        emblem_id: d.emblemId || 'rogue_trader',
        color: d.color || '#C5A059',
        banner_url: d.bannerUrl || '',
        group_photo_url: d.groupPhotoUrl || '',
        starting_node_id: d.startingNodeId || null,
        overview: d.overview || '',
        sections: d.sections || [],
        subfactions: d.subfactions || []
      }))
    );
  }

  if (data.characters?.length) {
    await sbRestUpsert(
      'characters',
      data.characters.map((c) => ({
        id: c.id,
        kind: c.kind || 'character',
        dynasty_id: c.dynastyId || null,
        subfaction_id: c.subfactionId || null,
        name: c.name,
        role: c.role || '',
        status: c.status || 'Attivo',
        image_url: c.imageUrl || '',
        bio: c.bio || '',
        honors: c.honors || [],
        evolution: c.evolution || ''
      }))
    );
  }

  if (data.battles?.length) {
    await sbRestUpsert(
      'battles',
      data.battles.map((b) => ({
        id: b.id,
        title: b.title,
        date: b.date,
        node_id: b.nodeId || null,
        belligerent_a: b.belligerentA,
        belligerent_b: b.belligerentB,
        outcome: b.outcome,
        character_ids: b.characterIds || [],
        image_url: b.imageUrl || '',
        quote: b.quote || '',
        summary: b.summary || '',
        sections: b.sections || []
      }))
    );
  }

  if (data.timelineEvents?.length) {
    await sbRestUpsert(
      'timeline_events',
      data.timelineEvents.map((t) => ({
        id: t.id,
        date: t.date,
        category: t.category,
        title: t.title,
        summary: t.summary,
        related_node_id: t.relatedNodeId || null,
        author: t.author || 'Archivista'
      }))
    );
  }

  if (data.voxDispatches?.length) {
    await sbRestUpsert(
      'vox_dispatches',
      data.voxDispatches.map((v) => ({
        id: v.id,
        date: v.date,
        sender_name: v.senderName,
        dynasty_id: v.dynastyId || null,
        channel: v.channel,
        title: v.title,
        body: v.body
      }))
    );
  }
}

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
const STORAGE_KEY = 'hh_rogue_wars_prod_v4';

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
  'Altro / Forza Domestica'
];

const EMBLEM_LIBRARY = [
  { id: 'rogue_trader', label: 'Astrolabio Rogue Trader', defaultColor: '#C5A059', keywords: ['rogue', 'casa', 'dinastia', 'domestica', 'gefolgschaft'] },
  { id: 'dusk_raiders', label: 'XIV — Dusk Raiders (Guanto/Teschio)', defaultColor: '#9CA3AF', keywords: ['dusk', 'death guard', 'xiv'] },
  { id: 'luna_wolves', label: 'XVI — Luna Wolves (Lupo e Falce Lunare)', defaultColor: '#E5E7EB', keywords: ['luna', 'wolves', 'xvi'] },
  { id: 'sons_of_horus', label: 'XVI — Sons of Horus (Occhio di Horus)', defaultColor: '#3B7A6C', keywords: ['sons of horus', 'horus'] },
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
// UTILITY IMMAGINI (STORAGE SUPABASE + COMPRESSIONE FALLBACK) E CHIAMATA IA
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

async function uploadImageAsset(file, folder = 'uploads', maxSize = 1080) {
  if (isSupabaseConfigured) {
    try {
      const publicUrl = await uploadMediaFile(file, folder);
      if (publicUrl) return publicUrl;
    } catch (err) {
      console.warn('Fallback a dataURL locale dopo errore upload Storage:', err);
    }
  }
  return compressImageFile(file, maxSize, 0.82);
}

async function callArchivistAI(task, prompt, context = {}) {
  try {
    const res = await fetch('/api/archivist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, prompt, context })
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.text || null;
  } catch {
    return null;
  }
}

// ============================================================================
// MAPPA BASE PULITA (GIORNO ZERO — SOLO MAPPA SENZA FAZIONI)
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

function migrateCampaignData(saved) {
  if (!saved || typeof saved !== 'object') return CLEAN_CAMPAIGN_DATA;
  return {
    ...CLEAN_CAMPAIGN_DATA,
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
    nodes: Array.isArray(saved.nodes) && saved.nodes.length ? saved.nodes : CLEAN_BASE_NODES,
    battles: Array.isArray(saved.battles) ? saved.battles.map((b) => ({ imageUrl: '', ...b })) : [],
    timelineEvents: Array.isArray(saved.timelineEvents) ? saved.timelineEvents : [],
    voxDispatches: Array.isArray(saved.voxDispatches) ? saved.voxDispatches : []
  };
}

// ============================================================================
// UTILITY CARTOGRAFICHE PER WIZARD DINASTIA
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

// Catalogo cartografico ispirato alla lore della Coronid Prohibition Zone / Coronid Deeps & Lexicanum
const LORE_NODE_CATALOG = {
  space_hulk_colossal: [
    { name: 'Hulk "Mortus Ferrum"', zone: 'Correnti di Manachea', desc: 'Agglomerato colossale di chiglie della Grande Crociata, cisterne di prometio e frammenti di stazioni orbitali saldati dal Warp.' },
    { name: 'Hulk "Sanguis Abyssalis"', zone: 'Profondità di Coronid', desc: 'Relitto titanico derivato da antiche flotte d\'assalto; i suoi corridoi celano reliquie sigillate e paratie corrose dal vuoto.' },
    { name: 'Hulk "Rex Tenebrarum"', zone: 'Margine di Orhlacc', desc: 'Immane massa navale alla deriva, teatro di abbordaggi disperati e imboscate nel buio tra i sistemi.' }
  ],
  space_hulk_major: [
    { name: 'Hulk "Reliquia Caelestis"', zone: 'Zona Proibita Interna', desc: 'Fuso di incrociatori e navi trasporto con reliquiari di bordo ancora integri e camere reattore instabili.' },
    { name: 'Hulk "Vespera Obscura"', zone: 'Rotta del Cordone', desc: 'Vascello-relitto emerso dalle correnti proibite con ponti d\'attracco parzialmente pressurizzati.' },
    { name: 'Hulk "Ferro di Mezoa"', zone: 'Settore Cyclops', desc: 'Insieme di scafi mercantili e fregate d\'interdizione legato alle rotte contese del settore.' }
  ],
  space_hulk_minor: [
    { name: 'Hulk "Scintilla Errante"', zone: 'Margine Interno', desc: 'Frammento navale compatto ma ricco di registri astropatici e componenti di navigazione.' },
    { name: 'Hulk "Falx Vigilantis"', zone: 'Cordone Esterno', desc: 'Relitto d\'intercettore e navetta d\'assalto alla deriva lungo le linee di pattuglia.' }
  ],
  forge_world: [
    { name: 'Orhlacc Secundus', zone: 'Margine Cyclops', desc: 'Avamposto forgia e raffineria automatizzata legato alle antiche rotte del Mechanicum nel settore.' },
    { name: 'Mezoa Minoris', zone: 'Profondità di Coronid', desc: 'Fonderia orbitale e bacino di colata esposto alle maree della Zona Proibita.' }
  ],
  fortress_asteroid: [
    { name: 'Bastione di Taracanis', zone: 'Confine Agathon', desc: 'Asteroide-fortezza corazzato con batterie a lungo raggio e banchine fortificate.' },
    { name: 'Rocca di Lascal', zone: 'Settore Cyclops', desc: 'Caposaldo roccioso scavato nella pietra ferrosa, punto d\'appoggio per flotte e guarnigioni.' }
  ],
  imperial_world: [
    { name: 'Corvus Terminus', zone: 'Margine Interno', desc: 'Mondo di frontiera con antichi osservatori e avamposti civili sopravvissuti all\'isolamento.' },
    { name: 'Aethelgard Prime', zone: 'Confine Agathon', desc: 'Mondo coloniale dal clima rigido, crocevia di convogli mercantili e rotte di rifornimento.' }
  ],
  quarantine_station: [
    { name: 'Stazione Port-Maw Minor', zone: 'Cordone Esterno', desc: 'Stazione di controllo e intercettazione con sensori a lungo raggio e moli d\'ispezione.' },
    { name: 'Avamposto Vigilance IX', zone: 'Cordone Esterno', desc: 'Piattaforma orbitale armata posta a presidio dei corridoi di transito.' }
  ],
  planetoid: [
    { name: 'Cratere di Khronos', zone: 'Zona Proibita Interna', desc: 'Planetoide minerario ricco di metalli rari e caverne adatte a basi nascoste.' }
  ],
  warp_anomaly: [
    { name: 'Marea del Cyclops', zone: 'Profondità di Coronid', desc: 'Turbolenza immaterium e campo di detriti dove i segnali auspex subiscono distorsioni.' }
  ],
  astropathic_relay: [
    { name: 'Faro di Numinal Est', zone: 'Confine Agathon', desc: 'Ponte di trasmissione astropatica per comunicazioni a lungo raggio tra i sistemi.' }
  ]
};

function generateLoreNodeCandidate(categoryId, existingNodes) {
  const pool = LORE_NODE_CATALOG[categoryId] || LORE_NODE_CATALOG.space_hulk_major;
  const usedNames = new Set((existingNodes || []).map((n) => String(n.name || '').toLowerCase()));
  const available = pool.filter((item) => !usedNames.has(item.name.toLowerCase()));
  const base =
    available[Math.floor(Math.random() * available.length)] ||
    pool[Math.floor(Math.random() * pool.length)];
  const suffix = available.length ? '' : ` ${Math.floor(10 + Math.random() * 89)}`;
  return {
    name: `${base.name}${suffix}`,
    zone: base.zone,
    description: base.description
  };
}

// ============================================================================
// COMPONENTE CROSS-LINKING WIKI (PROTETTO CONTRO ARRAY VUOTI)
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
    return CLEAN_CAMPAIGN_DATA;
  });

  // Sessione: se Supabase è configurato parte come Visitatore Pubblico (null) finché non si fa login
  const [session, setSession] = useState(
    isSupabaseConfigured ? null : { role: 'admin', label: 'Admin (Locale)' }
  );
  const [bootLoading, setBootLoading] = useState(isSupabaseConfigured);
  const [customLogoLoaded, setCustomLogoLoaded] = useState(false);
  const hasLoadedRemoteRef = useRef(!isSupabaseConfigured);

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

  // 1. CARICAMENTO INIZIALE DA SUPABASE (DATI + SESSIONE UTENTE)
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    (async () => {
      try {
        const [profile, remoteData] = await Promise.all([
          getCurrentUserProfile(),
          loadCampaignFromSupabase()
        ]);
        if (!active) return;
        if (profile) setSession(profile);
        if (remoteData) {
          const hasNodes = remoteData.nodes && remoteData.nodes.length > 0;
          setData(hasNodes ? migrateCampaignData(remoteData) : CLEAN_CAMPAIGN_DATA);
        }
      } catch (err) {
        console.error('Errore caricamento Supabase:', err);
      } finally {
        if (active) {
          hasLoadedRemoteRef.current = true;
          setBootLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // 2. SALVATAGGIO AUTOMATICO (LOCALSTORAGE + SYNC SUPABASE QUANDO LOGGATO)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Silenzioso se quota piena
    }

    if (!isSupabaseConfigured || !hasLoadedRemoteRef.current || !isLoggedIn) return;
    const timer = setTimeout(() => {
      syncCampaignToSupabase(data).catch((err) => {
        console.error('Errore sync Supabase:', err);
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [data, isLoggedIn]);

  // Riallinea selezioni quando i dati cambiano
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

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await signOutUser();
    }
    setSession(null);
    showToast('Modalità Visitatore Pubblico (sola lettura).', 'info');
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
        showToast('Backup importato e sincronizzato con successo.');
      } catch {
        showToast('File di backup JSON non valido.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSeedCleanMap = async () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(CLEAN_CAMPAIGN_DATA));
    } catch {
      // Ignora errori storage locale
    }
    setData(CLEAN_CAMPAIGN_DATA);
    if (isSupabaseConfigured && isLoggedIn) {
      try {
        await syncCampaignToSupabase(CLEAN_CAMPAIGN_DATA, { purgeMissing: true });
      } catch (err) {
        console.error('Errore reset Supabase:', err);
        showToast('Mappa reimpostata in locale; verifica i permessi DELETE su Supabase.', 'error');
        setShowResetModal(false);
        return;
      }
    }
    setShowResetModal(false);
    showToast('Mappa base della Coronid Prohibition Zone inizializzata.', 'info');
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

      {/* TOAST NOTIFICHE */}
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

      {/* HEADER PRINCIPALE */}
      <header className="sticky top-0 z-40 bg-[#12151B]/95 backdrop-blur-md border-b border-[#C5A059]/30">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-[#1A1E27] border border-[#C5A059]/60 flex items-center justify-center shrink-0 overflow-hidden shadow-inner relative">
              {/* Emblema SVG sempre presente (zero rischio 404); sovrascritto se /logo.png esiste */}
              <svg viewBox="0 0 64 64" className="w-full h-full p-0.5" fill="none">
                <polygon
                  points="20,4 44,4 60,20 60,44 44,60 20,60 4,44 4,20"
                  fill="#151820"
                  stroke="#C5A059"
                  strokeWidth="2.4"
                />
                <circle cx="32" cy="32" r="21" fill="#5E1414" stroke="#C5A059" strokeWidth="1.6" />
                <circle cx="32" cy="32" r="15.5" fill="#101319" stroke="#D8B467" strokeWidth="1.2" />
                {/* Punte della rosa dei venti */}
                <path d="M32 7L35 29L32 32L29 29Z" fill="#C5A059" />
                <path d="M32 57L35 35L32 32L29 35Z" fill="#C5A059" />
                <path d="M7 32L29 29L32 32L29 35Z" fill="#C5A059" />
                <path d="M57 32L35 29L32 32L35 35Z" fill="#C5A059" />
                {/* Ali stilizzate */}
                <path
                  d="M25 31C20 25 13 24 9 27C13 28 16 30 18 33C14 33 11 34 9 36C13 36 18 36 25 34"
                  fill="#E6C987"
                />
                <path
                  d="M39 31C44 25 51 24 55 27C51 28 48 30 46 33C50 33 53 34 55 36C51 36 46 36 39 34"
                  fill="#E6C987"
                />
                {/* Teschio centrale */}
                <circle cx="32" cy="31" r="6.2" fill="#E6C987" stroke="#101319" strokeWidth="1" />
                <rect x="29.3" y="35.5" width="5.4" height="4.2" rx="1" fill="#E6C987" />
                <circle cx="29.8" cy="30.5" r="1.4" fill="#101319" />
                <circle cx="34.2" cy="30.5" r="1.4" fill="#101319" />
                <path d="M32 32.2L31 34.2H33Z" fill="#101319" />
              </svg>
              <img
                src="/logo.png"
                alt="Horus Heresy: Rogue Wars"
                onLoad={() => setCustomLogoLoaded(true)}
                onError={() => setCustomLogoLoaded(false)}
                className={`absolute inset-0 w-full h-full object-contain p-0.5 ${
                  customLogoLoaded ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              />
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
                  className="px-2.5 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/30 text-[11px] font-mono-imp text-[#E6C987]"
                >
                  Backup
                </button>
                <label className="px-2.5 py-1.5 rounded bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/30 text-[11px] font-mono-imp text-[#9CA3AF] hover:text-[#E6E0D4] cursor-pointer">
                  Importa
                  <input type="file" accept="application/json" onChange={handleImportBackup} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => setShowResetModal(true)}
                  className="p-1.5 rounded bg-[#1C2028] hover:bg-[#8A1C1C]/30 border border-[#C5A059]/30 text-[#C5A059]"
                  title="Strumenti GM & Inizializzazione Mappa"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            )}

            {isLoggedIn ? (
              <div className="flex items-center gap-1.5">
                <span className="px-2.5 py-1.5 rounded bg-[#1C2028] border border-[#C5A059]/40 text-[11px] font-mono-imp text-[#E6C987] max-w-[130px] sm:max-w-[200px] truncate">
                  {role === 'admin' ? 'GM Admin' : session.label}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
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

        {/* BARRA DI NAVIGAZIONE RESPONSIVE */}
        <div className="border-t border-[#C5A059]/15 bg-[#0F1218]">
          <div className="max-w-7xl mx-auto px-2 sm:px-6 flex items-center gap-1 overflow-x-auto py-1.5">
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

      {/* CONTENUTO PRINCIPALE */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {bootLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-[#C5A059]">
            <Loader2 className="w-8 h-8" />
            <p className="font-mono-imp text-xs uppercase tracking-widest">
              Connessione agli Archivi Astropatici in corso...
            </p>
          </div>
        ) : (
          <>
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
          </>
        )}
      </main>

      {/* FOOTER CON DISCLAIMER LEGALE GAMES WORKSHOP */}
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

      {/* MODALI */}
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
        <ModalWrapper title="Strumenti GM — Inizializzazione & Backup" onClose={() => setShowResetModal(false)}>
          <div className="space-y-4 text-xs text-[#D1C9BA]">
            <p>
              Usa questi strumenti per inizializzare la mappa base della <strong>Coronid Prohibition Zone</strong> su Supabase al giorno zero oppure per scaricare/ripristinare un backup JSON completo.
            </p>
            <button
              type="button"
              onClick={handleSeedCleanMap}
              className="w-full p-3 rounded-lg bg-[#1C2028] hover:bg-[#252B36] border border-[#C5A059]/50 text-left space-y-1"
            >
              <div className="font-imperial text-sm text-[#E6C987] font-semibold">
                Inizializza Mappa Base Pulita (Giorno Zero)
              </div>
              <p className="text-[11px] text-[#9CA3AF]">
                Carica i 5 nodi canonici della Coronid Prohibition Zone senza fazioni precaricate.
              </p>
            </button>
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
            showToast(`Dinastia "${newDynasty.name}" creata, impaginata e posizionata sulla mappa!`);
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
// SEZIONE 1: MAPPA STELLARE INTERATTIVA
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

  const handleExpandMap = async () => {
    const nextTier = (data.mapTier || 1) + 1;
    const { x, y } = generateFreeCoordinates(data.nodes, nextTier);
    const connections = findNearestNodeIds(x, y, data.nodes, 2);

    // Rotazione bilanciata tra tipologie di nodi (Hulk inclusi ma mai dominanti)
    const balancedCategories = [
      'forge_world',
      'fortress_asteroid',
      'space_hulk_major',
      'imperial_world',
      'quarantine_station',
      'space_hulk_minor',
      'astropathic_relay',
      'warp_anomaly',
      'planetoid',
      'space_hulk_colossal'
    ];
    const pickedCategory = balancedCategories[(nextTier - 2) % balancedCategories.length];
    const catObj = NODE_CATEGORIES.find((c) => c.id === pickedCategory) || NODE_CATEGORIES[0];
    const lorePick = generateLoreNodeCandidate(pickedCategory, data.nodes);

    const aiNodeJson = await callArchivistAI(
      'expand_map_node',
      `Genera un nodo cartografico inedito per la campagna "Horus Heresy: Rogue Wars" nella Coronid Prohibition Zone / Coronid Deeps (stile Lexicanum e Horus Heresy Black Books).
La tipologia richiesta è "${catObj.label}". Rispetta questa natura (es. se non è uno Space Hulk, genera un mondo, stazione, asteroide-fortezza, faro o anomalia; se è uno Space Hulk, genera un agglomerato navale fuso dal Warp).
Restituisci SOLO JSON valido:
{
  "name": "Nome evocativo del mondo/stazione/space hulk",
  "zone": "Sottosettore della Coronid Prohibition Zone",
  "description": "Descrizione storiografica in 2-3 righe in italiano senza riferimenti a regole o dadi",
  "subUnits": ["Sub-unità 1", "Sub-unità 2"]
}`,
      { category: catObj.label, existingNodes: data.nodes.map((n) => n.name) }
    );

    let aiName = lorePick.name;
    let aiZone = lorePick.zone;
    let aiDesc = lorePick.description;
    let aiSubNames = ['Settore Primario', "Ponte d'Attracco / Avamposto"];

    if (aiNodeJson) {
      try {
        const cleaned = aiNodeJson.replace(/```json|```/gi, '').trim();
        const s = cleaned.indexOf('{');
        const e = cleaned.lastIndexOf('}');
        if (s !== -1 && e !== -1) {
          const parsed = JSON.parse(cleaned.slice(s, e + 1));
          if (parsed.name?.trim()) aiName = parsed.name.trim();
          if (parsed.zone?.trim()) aiZone = parsed.zone.trim();
          if (parsed.description?.trim()) aiDesc = parsed.description.trim();
          if (Array.isArray(parsed.subUnits) && parsed.subUnits.length >= 2) {
            aiSubNames = parsed.subUnits.slice(0, 3).map((item) => String(item));
          }
        }
      } catch {
        // Mantiene lorePick
      }
    }

    // Evita nomi duplicati accidentali anche se l'IA ripete un nome già presente
    const existingLower = new Set((data.nodes || []).map((n) => String(n.name || '').trim().toLowerCase()));
    if (existingLower.has(aiName.trim().toLowerCase())) {
      aiName = `${lorePick.name} (${nextTier})`;
    }

    const newId = `exp-node-${nextTier}-${Date.now()}`;
    const newNode = {
      id: newId,
      name: aiName,
      nodeCategory: pickedCategory,
      type: catObj.label,
      coords: `CPZ-A${nextTier} // ${x}.4N - ${y}.8E`,
      x,
      y,
      zone: aiZone,
      description: aiDesc,
      connections,
      subUnits: aiSubNames.map((suName, idx) => ({
        id: `su-exp-${Date.now()}-${idx + 1}`,
        name: suName,
        controllerId: 'neutral',
        note: 'Settore non ancora rivendicato nella Zona Proibita.'
      }))
    };

    setData((prev) => ({
      ...prev,
      mapTier: nextTier,
      nodes: [
        ...prev.nodes.map((n) =>
          connections.includes(n.id)
            ? { ...n, connections: Array.from(new Set([...(n.connections || []), newId])) }
            : n
        ),
        newNode
      ]
    }));
    setSelectedNodeId(newId);
    showToast(`Nuovo nodo cartografico rilevato: "${newNode.name}"!`);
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
    const dx = (e.clientX - dragStart.current.x) / 4 / zoom;
    const dy = (e.clientY - dragStart.current.y) / 4 / zoom;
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

        {/* Selettore rapido Mobile */}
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
          className={`relative flex-1 min-h-[340px] sm:min-h-[540px] cogitator-grid select-none overflow-hidden ${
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
            className="w-full h-[340px] sm:h-[540px] touch-none"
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

        {/* LEGGENDA TIPOLOGIE DI NODI */}
        <div className="px-3 sm:px-4 py-2.5 bg-[#0F1218] border-t border-[#C5A059]/25">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="font-mono-imp text-[10px] uppercase tracking-widest text-[#C5A059] shrink-0">
              Legenda Nodi:
            </span>
            {NODE_CATEGORIES.map((cat) => (
              <div key={cat.id} className="flex items-center gap-1.5 text-[10px] text-[#D1C9BA]">
                <svg viewBox="-12 -12 24 24" className="w-4 h-4 shrink-0">
                  <MapNodeIconSVG category={cat.id} color="#C5A059" isPreview />
                </svg>
                <span>{cat.short}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DETTAGLIO NODO */}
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
                  <div key={su.id} className="p-3 rounded bg-[#101318] border border-[#C5A059]/20 space-y-1.5">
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
// SEZIONE 2: WIKI DINASTIE & SOTTOFAZIONI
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
    role === 'admin' || (role === 'player' && (!session?.dynastyId || session.dynastyId === dynasty?.id));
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
    const url = await uploadImageAsset(file, `dynasties/${dynasty.id}`, 1080);
    setData((prev) => ({
      ...prev,
      dynasties: prev.dynasties.map((d) => (d.id === dynasty.id ? { ...d, [field]: url } : d))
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
          La campagna è pronta per le iscrizioni nella Coronid Prohibition Zone. Accedi e registra la prima Dinastia di Rogue Trader: il Wizard posizionerà automaticamente il punto di partenza sulla mappa stellare.
        </p>
        {isLoggedIn && (
          <button
            type="button"
            onClick={onOpenDynastyWizard}
            className="px-4 py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Registra Prima Dinastia (Wizard)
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
            {/* CONTENUTO WIKI */}
            <div className="xl:col-span-8 space-y-6">
              <div className="border-b border-[#C5A059]/30 pb-4">
                <span className="font-mono-imp text-[10px] text-[#C5A059] uppercase tracking-widest">
                  ARCHIVIO DINASTICO · {dynasty.affiliation}
                </span>
                <h2 className="font-imperial text-2xl sm:text-3xl font-bold text-[#F3DFB1] mt-1">{dynasty.name}</h2>
                {dynasty.motto && <p className="font-imperial italic text-sm text-[#C5A059] mt-1">«{dynasty.motto}»</p>}
              </div>

              <div className="space-y-3 text-sm text-[#D8D1C4] leading-relaxed">
                {(dynasty.overview || '')
                  .split(/\n{2,}/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((para, pIdx) => (
                    <p key={pIdx} className="leading-relaxed">
                      <WikiText text={para} entities={allEntities} onNavigate={onNavigate} />
                    </p>
                  ))}
              </div>

              {(dynasty.sections || []).map((sec, idx) => {
                const secTitle = /^(?:[IVX]+\.\s|Sezione\s)/i.test(sec.title || '')
                  ? sec.title
                  : `${['I', 'II', 'III', 'IV', 'V', 'VI'][idx] || idx + 1}. ${sec.title || 'Cronache'}`;
                const secParagraphs = String(sec.content || '')
                  .split(/\n{2,}/)
                  .map((p) => p.trim())
                  .filter(Boolean);
                return (
                  <div key={idx} className="space-y-2.5 pt-1">
                    <h3 className="font-imperial text-lg text-[#E6C987] border-b border-[#C5A059]/20 pb-1">
                      {secTitle}
                    </h3>
                    <div className="space-y-2.5">
                      {secParagraphs.map((para, pIdx) => (
                        <p key={pIdx} className="text-sm text-[#D1C9BA] leading-relaxed">
                          <WikiText text={para} entities={allEntities} onNavigate={onNavigate} />
                        </p>
                      ))}
                    </div>
                  </div>
                );
              })}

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
                    <HeraldryEmblemSVG emblemId={dynasty.emblemId} color={dynasty.color} className="w-20 h-20 mb-2" />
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
    const url = await uploadImageAsset(file, `battles/${battle.id}`, 1200);
    setData((prev) => ({
      ...prev,
      battles: prev.battles.map((b) => (b.id === battle.id ? { ...b, imageUrl: url } : b))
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

            <div className="text-sm text-[#D8D1C4] leading-relaxed whitespace-pre-line">
              <WikiText text={battle.summary} entities={allEntities} onNavigate={onNavigate} />
            </div>

            {(battle.sections || []).map((s, idx) => (
              <div key={idx} className="space-y-1.5">
                <h3 className="font-imperial text-base text-[#E6C987] border-b border-[#C5A059]/20 pb-1">
                  {s.title}
                </h3>
                <p className="text-sm text-[#D1C9BA] leading-relaxed whitespace-pre-line">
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
// SEZIONE 4: PERSONAGGI & UNITÀ (CON CICATRICI, ONORIFICENZE & EVOLUZIONE IA)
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
  const [loadingHonorAI, setLoadingHonorAI] = useState(false);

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
    role === 'admin' || (role === 'player' && (!session?.dynastyId || session.dynastyId === char?.dynastyId));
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
    const url = await uploadImageAsset(file, `characters/${char.id}`, 900);
    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === char.id ? { ...c, imageUrl: url } : c))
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

  const handleGenerateHonorAI = async () => {
    if (!char || !canEditChar) return;
    setLoadingHonorAI(true);
    const lastBattle = charBattles[0];
    const aiText = await callArchivistAI(
      'character_honor',
      `Genera un brevissimo titolo (massimo 8 parole, senza virgolette) per una Onorificenza, Cicatrice di Guerra o Rivalità narrativa per ${char.name} (${char.role}, stato: ${char.status}).`,
      { character: char, dynasty: charDynasty?.name, lastBattle: lastBattle?.title }
    );

    const generated = {
      id: `hon-ai-${Date.now()}`,
      type: char.status === 'In sospensione' ? 'Cicatrice' : 'Onorificenza',
      title:
        aiText?.replace(/["«»]/g, '').trim() ||
        (lastBattle
          ? `Veterano di ${lastBattle.title}`
          : `Traversata del Cordone Proibito (${charDynasty?.name || 'Coronid Reach'})`),
      date: lastBattle?.date || '014.M31'
    };

    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id ? { ...c, honors: [...(c.honors || []), generated] } : c
      )
    }));
    setLoadingHonorAI(false);
    showToast('Archivista IA: onorificenza/cicatrice registrata.');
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

  const handleGenerateEvolution = async () => {
    if (!char) return;
    setLoadingEvo(true);
    const battleList = charBattles.map((b) => `${b.date} - ${b.title} (${b.outcome})`).join('; ');
    const honorsText = (char.honors || []).map((h) => `[${h.type}] ${h.title}`).join('; ');

    const aiText = await callArchivistAI(
      'character_evolution',
      `Scrivi un paragrafo di 4-6 righe in stile Lexicanum/Black Books sull'evoluzione narrativa nella campagna di ${char.name} (${char.role}) della dinastia ${charDynasty?.name || 'sconosciuta'}.`,
      {
        status: char.status,
        bio: char.bio,
        honors: honorsText,
        battles: battleList || 'Nessuna battaglia ancora registrata'
      }
    );

    const fallbackEvo =
      charBattles.length > 0
        ? `Nel corso della campagna nella Coronid Prohibition Zone, ${char.name} (${char.role}) ha preso parte a ${charBattles.length} scontri documentati (${battleList}). ${
            honorsText ? `Segnato da: ${honorsText}. ` : ''
          }Attualmente registrato negli archivi come "${char.status}".`
        : `${char.name} (${char.role}) è schierato nei ranghi di ${charDynasty?.name || 'una dinastia attiva'} con stato "${char.status}". ${
            honorsText ? `Onorificenze note: ${honorsText}. ` : ''
          }In attesa dei primi rapporti bellici ufficiali dalla Zona Proibita.`;

    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === char.id ? { ...c, evolution: aiText || fallbackEvo } : c))
    }));
    setLoadingEvo(false);
    showToast('Profilo evolutivo aggiornato dall\'Archivista IA.');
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

          {/* CICATRICI, ONORIFICENZE & RIVALITÀ */}
          <div className="p-4 rounded-lg bg-[#101318] border border-[#C5A059]/25 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-imperial text-sm text-[#E6C987] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#C5A059]" />
                Cicatrici di Guerra, Onorificenze & Rivalità
              </h3>
              {canEditChar && (
                <button
                  type="button"
                  disabled={loadingHonorAI}
                  onClick={handleGenerateHonorAI}
                  className="px-2.5 py-1 rounded bg-[#1C2028] hover:bg-[#252B36] disabled:opacity-50 border border-[#C5A059]/40 text-[11px] text-[#E6C987] flex items-center gap-1"
                >
                  {loadingHonorAI ? <Loader2 className="w-3 h-3" /> : <Sparkles className="w-3 h-3 text-[#C5A059]" />}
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

          {/* EVOLUZIONE NARRATIVA IA */}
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
            <p className="text-xs text-[#D1C9BA] leading-relaxed whitespace-pre-line">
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
// SEZIONE 5: CRONOLOGIA GLOBALE DELLA CAMPAGNA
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
      summary: `${b.belligerentA} vs ${b.belligerentB} — ${b.outcome}. ${(b.summary || '').slice(0, 170)}...`,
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

  const handleAIDraftEvent = async () => {
    setAiDrafting(true);
    const node = data.nodes.find((n) => n.id === relatedNodeId) || data.nodes[0];
    const topic = title.trim() || `Perturbazione nel settore ${node?.name || 'Coronid Reach'}`;
    const aiText = await callArchivistAI(
      'timeline_event',
      `Redigi un breve resoconto storiografico (3-4 righe) per la cronologia della campagna su questo evento: "${topic}" (Data: ${date}, Categoria: ${category}, Nodo: ${node?.name || 'Coronid Prohibition Zone'}).`,
      { dynasties: data.dynasties.map((d) => d.name), node: node?.name }
    );
    setTitle(topic);
    setSummary(
      aiText ||
        `Secondo i registri astropatici datati ${date}, ${topic.toLowerCase()} ha alterato gli equilibri strategici nei pressi di ${
          node?.name || 'della Coronid Prohibition Zone'
        }. I comandanti del settore hanno disposto l'innalzamento dello stato di allerta lungo le rotte del Cordone.`
    );
    setAiDrafting(false);
    showToast('Bozza storica elaborata dall\'Archivista IA.');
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
// SEZIONE 6: BACHECA DISPACCI VOX & DIPLOMAZIA
// ============================================================================
function VoxSection({ data, setData, role, session, isLoggedIn, allEntities, onNavigate, showToast }) {
  const defaultDynasty = data.dynasties.find((d) => d.id === session?.dynastyId) || data.dynasties[0];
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

  const handleAIDraftVox = async () => {
    setAiDrafting(true);
    const senderDyn = data.dynasties.find((d) => d.id === dynastyId);
    const sender = senderDyn ? `${senderDyn.primus} (${senderDyn.name})` : 'Comando di Settore';
    const subject = title.trim() || 'Dichiarazione di Sovranità sulla Rotta';

    const aiText = await callArchivistAI(
      'vox_dispatch',
      `Redigi un dispaccio astropatico in-universe (tipo: ${channel}) inviato da ${sender} con oggetto "${subject}". Includi intestazione ++ TRASMISSIONE ASTROPATICA ++ e chiusura ++ FINE TRASMISSIONE ++.`,
      { flagship: senderDyn?.flagship, affiliation: senderDyn?.affiliation }
    );

    setTitle(subject);
    setBody(
      aiText ||
        `++ TRASMISSIONE ASTROPATICA // CANALE: ${channel.toUpperCase()} ++\nMittente: ${sender}\n\nIn virtù delle prerogative conferite dalla nostra Warrant nella Coronid Prohibition Zone, si rende noto in merito a "${subject}" che ogni violazione del nostro perimetro riceverà risposta immediata.\n\n++ FINE TRASMISSIONE ++`
    );
    setAiDrafting(false);
    showToast('Dispaccio Vox redatto dall\'Archivista IA.');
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
                placeholder="es. Ultimatum per lo Space Hulk Ferrum Maledictum"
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
            <div key={v.id} className="bg-[#161920] border border-[#C5A059]/30 rounded-lg p-4 sm:p-5 space-y-2.5">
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
// MODALI: WRAPPER, LOGIN SUPABASE REALE, WIZARD DINASTIA, BATTAGLIE, NODI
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
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Fallback locale se Supabase non configurato
  const [selectedRole, setSelectedRole] = useState('player');
  const [dynastyId, setDynastyId] = useState(data.dynasties[0]?.id || '');

  const handleSupabaseSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      if (authMode === 'login') {
        const profile = await signInWithEmail(email.trim(), password);
        if (profile) onLogin(profile);
      } else {
        if (password.length < 6) {
          throw new Error('La password deve avere almeno 6 caratteri.');
        }
        const result = await signUpWithEmail(email.trim(), password, displayName.trim());
        if (result.needsEmailConfirmation) {
          setSuccessMsg(
            'Registrazione inviata! Controlla la tua email per confermare l’account e poi effettua il login.'
          );
          setAuthMode('login');
        } else if (result.profile) {
          onLogin(result.profile);
        }
      }
    } catch (err) {
      setErrorMsg(
        err?.message || (authMode === 'login' ? 'Credenziali non valide.' : 'Errore durante la registrazione.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLocalLogin = (e) => {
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

  if (isSupabaseConfigured) {
    return (
      <ModalWrapper
        title={
          authMode === 'login'
            ? 'Accesso Archivio Tattico (Giocatori & Admin)'
            : 'Registrazione Nuovo Giocatore'
        }
        onClose={onClose}
      >
        <form onSubmit={handleSupabaseSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-1.5 bg-[#0F1115] p-1 rounded border border-[#C5A059]/25">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`py-1.5 rounded font-semibold transition-colors ${
                authMode === 'login'
                  ? 'bg-[#C5A059] text-[#0F1115]'
                  : 'text-[#9CA3AF] hover:text-[#E6E0D4]'
              }`}
            >
              Accedi
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`py-1.5 rounded font-semibold transition-colors ${
                authMode === 'register'
                  ? 'bg-[#C5A059] text-[#0F1115]'
                  : 'text-[#9CA3AF] hover:text-[#E6E0D4]'
              }`}
            >
              Registrati
            </button>
          </div>

          <p className="text-[#9CA3AF]">
            {authMode === 'login'
              ? 'Inserisci le tue credenziali per modificare la tua Dinastia, registrare battaglie e inviare dispacci Vox.'
              : 'Crea un account giocatore per iscrivere la tua Dinastia alla campagna.'}
          </p>

          {errorMsg && (
            <div className="p-2.5 rounded bg-red-950/60 border border-red-700/50 text-red-200">{errorMsg}</div>
          )}
          {successMsg && (
            <div className="p-2.5 rounded bg-emerald-950/60 border border-emerald-700/50 text-emerald-200">
              {successMsg}
            </div>
          )}

          {authMode === 'register' && (
            <div>
              <label className="block text-[#C5A059] mb-1">Nome Giocatore / Comandante</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="es. Alexander von Waldenstein"
                className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
              />
            </div>
          )}

          <div>
            <label className="block text-[#C5A059] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="comandante@esempio.it"
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
            />
          </div>
          <div>
            <label className="block text-[#C5A059] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={authMode === 'register' ? 6 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] disabled:opacity-50 text-[#0F1115] font-semibold flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4" />}
            {authMode === 'login' ? 'Accedi al Portale' : 'Crea Account Giocatore'}
          </button>
        </form>
      </ModalWrapper>
    );
  }

  return (
    <ModalWrapper title="Accesso Archivio Tattico (Modalità Locale)" onClose={onClose}>
      <form onSubmit={handleLocalLogin} className="space-y-4 text-xs">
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
            <div className="text-[11px] opacity-75">Gestisci Dinastia, OdB e Battaglie</div>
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
            <div className="text-[11px] opacity-75">Controllo totale mappa e archivio</div>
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
              <option value="">Nuovo Rogue Trader</option>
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

function DynastyWizardModal({ data, onClose, onCreate }) {
  const [name, setName] = useState('');
  const [primus, setPrimus] = useState('');
  const [affiliation, setAffiliation] = useState('Lealista');
  const [origin, setOrigin] = useState('');
  const [flagship, setFlagship] = useState('');
  const [motto, setMotto] = useState('');
  const [color, setColor] = useState('#C5A059');
  const [emblemId, setEmblemId] = useState('rogue_trader');
  const [wikiText, setWikiText] = useState('');
  const [parsedSections, setParsedSections] = useState(null);
  const [extractedSubfactions, setExtractedSubfactions] = useState([]);
  const [extractedEntities, setExtractedEntities] = useState([]);
  const [wikifying, setWikifying] = useState(false);
  const [wikifyNote, setWikifyNote] = useState('');

  const [sfCategory, setSfCategory] = useState(SUBFACTION_CATEGORIES[0]);
  const [sfName, setSfName] = useState('');
  const [sfEmblemId, setSfEmblemId] = useState(suggestEmblemId(SUBFACTION_CATEGORIES[0]));

  const [startMode, setStartMode] = useState('from_wiki');
  const [selectedMapNodeId, setSelectedMapNodeId] = useState(data.nodes[0]?.id || '');
  const [customStartNodeName, setCustomStartNodeName] = useState('');
  const [customStartNodeCategory, setCustomStartNodeCategory] = useState('fortress_asteroid');

  const extractedWikiLocations = useMemo(() => extractLocationsFromWikiText(wikiText), [wikiText]);

  const aiRecommendedNodes = useMemo(() => {
    const scored = data.nodes.map((n) => {
      const neutralCount = (n.subUnits || []).filter((su) => su.controllerId === 'neutral').length;
      return { ...n, neutralCount };
    });
    return scored.sort((a, b) => b.neutralCount - a.neutralCount).slice(0, 3);
  }, [data.nodes]);

  const parseLoreHeuristic = (rawText) => {
    const text = String(rawText || '');
    const dynMatch = text.match(
      /\b((?:Casa|Casata|Dinastia|Flotta\s+Corsara|Consorzio|Corporazione)\s+[A-Z][A-Za-zÀ-ÿ0-9'’-]+(?:\s+[A-Z][A-Za-zÀ-ÿ0-9'’-]+){0,2})/
    );
    const foundName = dynMatch ? dynMatch[1].trim() : '';

    const primusMatch = text.match(
      /(?:Primus|Lord\s+Capitano|Rogue\s+Trader|comandat[oa]\s+da|guidat[oa]\s+da)\s+([A-Z][A-Za-zÀ-ÿ’'-]+(?:\s+(?:von|de|di|del|della|van)?\s*[A-Z][A-Za-zÀ-ÿ’'-]+){1,3})/
    );
    const foundPrimus = primusMatch ? primusMatch[1].trim() : '';

    const lower = text.toLowerCase();
    let foundAff = '';
    if (/\btraditor[ei]|signore della guerra|horus|eresia|rinnegat[oi]|corsar[oi]\b/.test(lower)) {
      foundAff = 'Traditore';
    } else if (/\blealist[ai]|imperatore|malcador|trono|fedele all'imperatore\b/.test(lower)) {
      foundAff = 'Lealista';
    }

    const shipMatch = text.match(
      /\b(?:incrociatore(?:\s+pesante|\s+da\s+battaglia|\s+d'assalto)?|corazzata|nave\s+ammiraglia|ammiraglia)\s+([A-Z][A-Za-zÀ-ÿ0-9'’-]+(?:\s+[A-Z][A-Za-zÀ-ÿ0-9'’-]+){0,2})/i
    );
    const foundFlagship = shipMatch ? shipMatch[0].trim() : '';

    const mottoMatch = text.match(/[«"]([^»"\n]{4,70})[»"]/);
    const foundMotto = mottoMatch ? mottoMatch[1].trim() : '';

    const knownFactions = [
      { match: /dusk\s+raiders/i, name: 'Dusk Raiders', category: 'Legiones Astartes — XIV Death Guard / Dusk Raiders' },
      { match: /luna\s+wolves/i, name: 'Luna Wolves', category: 'Legiones Astartes — XVI Sons of Horus / Luna Wolves' },
      { match: /sons\s+of\s+horus/i, name: 'Sons of Horus', category: 'Legiones Astartes — XVI Sons of Horus / Luna Wolves' },
      { match: /alpha\s+legion/i, name: 'Alpha Legion', category: 'Legiones Astartes — XX Alpha Legion' },
      { match: /imperial\s+fists/i, name: 'Imperial Fists', category: 'Legiones Astartes — VII Imperial Fists' },
      { match: /dark\s+angels/i, name: 'Dark Angels', category: 'Legiones Astartes — I Dark Angels' },
      { match: /blood\s+angels/i, name: 'Blood Angels', category: 'Legiones Astartes — IX Blood Angels' },
      { match: /iron\s+warriors/i, name: 'Iron Warriors', category: 'Legiones Astartes — IV Iron Warriors' },
      { match: /night\s+lords/i, name: 'Night Lords', category: 'Legiones Astartes — VIII Night Lords' },
      { match: /world\s+eaters/i, name: 'World Eaters', category: 'Legiones Astartes — XII World Eaters' },
      { match: /thousand\s+sons/i, name: 'Thousand Sons', category: 'Legiones Astartes — XV Thousand Sons' },
      { match: /word\s+bearers/i, name: 'Word Bearers', category: 'Legiones Astartes — XVII Word Bearers' },
      { match: /solar\s+auxilia|coorte/i, name: 'Solar Auxilia', category: 'Solar Auxilia' },
      { match: /mechanicum|taghmata/i, name: 'Taghmata Mechanicum', category: 'Mechanicum / Taghmata Omnissiah' },
      { match: /cavalieri|knight|soglia|questoris/i, name: 'Compagnia / Casata Questoris', category: 'Questoris Familia / Imperial Knights' },
      { match: /custodes/i, name: 'Legio Custodes', category: 'Legio Custodes / Talons of the Emperor' }
    ];

    const foundSubs = [];
    for (const kf of knownFactions) {
      if (kf.match.test(text)) {
        const emb = suggestEmblemId(`${kf.category} ${kf.name}`);
        const embObj = EMBLEM_LIBRARY.find((e) => e.id === emb);
        foundSubs.push({
          name: kf.name,
          category: kf.category,
          emblemId: emb,
          color: embObj?.defaultColor || '#C5A059'
        });
      }
    }

    const foundChars = [];
    const titleRoleRegex =
      /\b(?:Pretore|Legate(?:\s+Marshal)?|Magos|Centurione|Capit[ao]no|Lord\s+Scion|Siniscalco|Navigatore|Ammiraglio)\s+([A-Z][A-Za-zÀ-ÿ’'-]+(?:\s+(?:von|de|di|del|della|van)?\s*[A-Z][A-Za-zÀ-ÿ’'-]+){0,2})/g;
    let m;
    const seenChars = new Set();
    while ((m = titleRoleRegex.exec(text)) !== null) {
      const fullMatch = m[0].trim();
      const charName = m[1].trim();
      if (charName.length > 2 && !seenChars.has(charName.toLowerCase()) && charName !== foundPrimus) {
        seenChars.add(charName.toLowerCase());
        foundChars.push({
          kind: 'character',
          name: charName,
          role: fullMatch.replace(charName, '').trim() || 'Comandante',
          status: 'Attivo',
          bio: `Figura menzionata negli archivi di ${foundName || 'dinastia'} (${fullMatch}).`
        });
      }
    }

    const unitRegex =
      /\b(\d+[ªºa]?\s+(?:Compagnia|Coorte|Battaglione|Maniple|Terza|Squadra|Legione)\s+[A-Za-zÀ-ÿ0-9'’"«» -]{3,35})/g;
    while ((m = unitRegex.exec(text)) !== null) {
      const uName = m[1].replace(/[«»"]/g, '').trim();
      if (uName.length > 5 && !seenChars.has(uName.toLowerCase())) {
        seenChars.add(uName.toLowerCase());
        foundChars.push({
          kind: 'unit',
          name: uName,
          role: 'Formazione Nominativa',
          status: 'Attivo',
          bio: `Unità registrata nel background di ${foundName || 'dinastia'}.`
        });
      }
    }

    const locs = extractLocationsFromWikiText(text);
    return {
      name: foundName,
      primus: foundPrimus,
      affiliation: foundAff,
      flagship: foundFlagship,
      motto: foundMotto,
      startingLocation: locs[0] || '',
      subfactions: foundSubs,
      entities: foundChars
    };
  };

  const buildStructuredSectionsFromRaw = (rawText, dynTitle, primusName, aff) => {
    const clean = String(rawText || '').trim();
    if (!clean) {
      return {
        overview: `${dynTitle} è una dinastia di Rogue Trader guidata da ${primusName}, schierata sul fronte ${aff} nella Coronid Prohibition Zone.`,
        sections: []
      };
    }

    const romanMatches = [
      ...clean.matchAll(/(?:^|\n)\s*([IVX]+\.\s+[^\n]+)\n+([\s\S]*?)(?=(?:\n\s*[IVX]+\.\s+[^\n]+)|$)/g)
    ];
    if (romanMatches.length > 0) {
      const firstRomanIdx = clean.search(/(?:^|\n)\s*[IVX]+\.\s+/);
      const intro = firstRomanIdx > 0 ? clean.slice(0, firstRomanIdx).trim() : '';
      const secs = romanMatches.map((m) => ({
        title: m[1].trim(),
        content: m[2].trim()
      }));
      return {
        overview:
          intro ||
          `${dynTitle} è una dinastia di Rogue Trader guidata da ${primusName}, attiva nella Coronid Prohibition Zone (${aff}).`,
        sections: secs
      };
    }

    let chunks = clean
      .split(/\n{2,}|\r\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (chunks.length <= 1) {
      const sentences = clean.match(/[^.!?]+[.!?]+(?:\s|$)/g) || [clean];
      chunks = [];
      for (let i = 0; i < sentences.length; i += 2) {
        const block = sentences.slice(i, i + 2).join(' ').trim();
        if (block) chunks.push(block);
      }
    }

    const overview = chunks[0] || clean;
    const rest = chunks.slice(1);
    const defaultTitles = [
      'I. Origini, Warrant e Dottrina',
      'II. Campagne e Presenza nella Zona Proibita',
      'III. Forze Aggregate e Assetto Bellico',
      'IV. Cronache e Testimonianze'
    ];

    const sections = [];
    if (rest.length === 1) {
      sections.push({ title: defaultTitles[0], content: rest[0] });
    } else if (rest.length > 1) {
      const mid = Math.ceil(rest.length / 2);
      const partA = rest.slice(0, mid).join('\n\n');
      const partB = rest.slice(mid).join('\n\n');
      sections.push({ title: defaultTitles[0], content: partA });
      if (partB) sections.push({ title: defaultTitles[1], content: partB });
    }

    return { overview, sections };
  };

  const handleWikifyAndAutofill = async () => {
    const raw = wikiText.trim();
    if (!raw) {
      setWikifyNote('Inserisci o incolla prima il testo di lore della dinastia.');
      return;
    }

    setWikifying(true);
    setWikifyNote('');

    const heuristic = parseLoreHeuristic(raw);

    const aiResponse = await callArchivistAI(
      'dynasty_wikify_autofill',
      `Analizza questo testo di background di una dinastia di Horus Heresy e restituisci SOLO un oggetto JSON valido (niente markdown) con questa struttura:
{
  "name": "Nome Dinastia",
  "primus": "Nome Rogue Trader Primus",
  "affiliation": "Lealista" | "Traditore" | "Neutrale",
  "flagship": "Nave ammiraglia",
  "motto": "Motto",
  "startingLocation": "Luogo/pianeta/asteroide/stazione principale citato",
  "subfactions": [{ "name": "Nome reparto/legione/coorte", "category": "Categoria HH" }],
  "entities": [{ "kind": "character" | "unit", "name": "Nome", "role": "Ruolo/Titolo", "status": "Attivo", "bio": "Breve bio in stile Lexicanum" }],
  "overview": "Paragrafo introduttivo enciclopedico in stile Lexicanum / Horus Heresy Black Books",
  "sections": [
    { "title": "I. ...", "content": "Testo in paragrafi separati da \\n\\n" },
    { "title": "II. ...", "content": "Testo in paragrafi separati da \\n\\n" }
  ]
}

TESTO:
${raw}`,
      { existingNodes: data.nodes.map((n) => n.name), categories: SUBFACTION_CATEGORIES }
    );

    let parsedJson = null;
    if (aiResponse) {
      try {
        const cleaned = aiResponse.replace(/```json|```/gi, '').trim();
        const s = cleaned.indexOf('{');
        const e = cleaned.lastIndexOf('}');
        if (s !== -1 && e !== -1) {
          parsedJson = JSON.parse(cleaned.slice(s, e + 1));
        }
      } catch {
        parsedJson = null;
      }
    }

    const finalName = parsedJson?.name?.trim() || heuristic.name || name;
    const finalPrimus = parsedJson?.primus?.trim() || heuristic.primus || primus;
    const finalAff = ['Lealista', 'Traditore', 'Neutrale'].includes(parsedJson?.affiliation)
      ? parsedJson.affiliation
      : heuristic.affiliation || affiliation;
    const finalFlagship = parsedJson?.flagship?.trim() || heuristic.flagship || flagship;
    const finalMotto = parsedJson?.motto?.trim() || heuristic.motto || motto;
    const finalStartLoc = parsedJson?.startingLocation?.trim() || heuristic.startingLocation || '';

    if (finalName) setName(finalName);
    if (finalPrimus) setPrimus(finalPrimus);
    if (finalAff) setAffiliation(finalAff);
    if (finalFlagship) setFlagship(finalFlagship);
    if (finalMotto) setMotto(finalMotto);
    if (finalStartLoc) {
      setStartMode('from_wiki');
      setCustomStartNodeName(finalStartLoc);
    }

    const rawSubs =
      Array.isArray(parsedJson?.subfactions) && parsedJson.subfactions.length
        ? parsedJson.subfactions
        : heuristic.subfactions;

    const normalizedSubs = (rawSubs || [])
      .filter((s) => s && s.name)
      .map((s) => {
        const matchedCat =
          SUBFACTION_CATEGORIES.find((c) =>
            c.toLowerCase().includes(String(s.category || '').toLowerCase().slice(0, 12))
          ) ||
          SUBFACTION_CATEGORIES.find((c) =>
            String(s.name).toLowerCase().includes(c.split('—').pop()?.trim().toLowerCase().slice(0, 8) || 'zzz')
          ) ||
          SUBFACTION_CATEGORIES[0];
        const embId = suggestEmblemId(`${matchedCat} ${s.name}`);
        const embObj = EMBLEM_LIBRARY.find((e) => e.id === embId);
        return {
          name: String(s.name).trim(),
          category: matchedCat,
          emblemId: embId,
          color: embObj?.defaultColor || '#C5A059'
        };
      });

    setExtractedSubfactions(normalizedSubs);
    if (normalizedSubs[0]) {
      setSfName(normalizedSubs[0].name);
      setSfCategory(normalizedSubs[0].category);
      setSfEmblemId(normalizedSubs[0].emblemId);
    }

    const rawEnts =
      Array.isArray(parsedJson?.entities) && parsedJson.entities.length
        ? parsedJson.entities
        : heuristic.entities;

    const normalizedEnts = (rawEnts || [])
      .filter((ent) => ent && ent.name)
      .map((ent) => ({
        kind: ent.kind === 'unit' ? 'unit' : 'character',
        name: String(ent.name).trim(),
        role: String(ent.role || (ent.kind === 'unit' ? 'Unità Nominativa' : 'Comandante')).trim(),
        status: CHARACTER_STATUSES.includes(ent.status) ? ent.status : 'Attivo',
        bio: String(ent.bio || `Registrato negli archivi di ${finalName || 'la dinastia'}.`).trim()
      }));

    setExtractedEntities(normalizedEnts);

    const struct = buildStructuredSectionsFromRaw(
      raw,
      finalName || 'Nuova Dinastia',
      finalPrimus || 'Rogue Trader Primus',
      finalAff
    );

    const secs =
      Array.isArray(parsedJson?.sections) && parsedJson.sections.length
        ? parsedJson.sections
            .filter((s) => s && (s.title || s.content))
            .map((s, idx) => ({
              title:
                s.title && /^[IVX]+\./.test(s.title.trim())
                  ? s.title.trim()
                  : `${['I', 'II', 'III', 'IV'][idx] || idx + 1}. ${s.title || 'Cronache'}`,
              content: String(s.content || '').trim()
            }))
        : struct.sections;

    setParsedSections({
      overview: parsedJson?.overview?.trim() || struct.overview,
      sections: secs
    });

    setWikifyNote(
      `Estratti ${normalizedSubs.length} sottofazioni, ${normalizedEnts.length} personaggi/unità e ${secs.length} sezioni Wiki.`
    );
    setWikifying(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !primus.trim()) return;

    const dynId = `dyn-${Date.now()}`;
    const structured =
      parsedSections ||
      buildStructuredSectionsFromRaw(wikiText, name.trim(), primus.trim(), affiliation);

    const overview = structured.overview;
    const sections = structured.sections;

    const combinedSubfactions = [];
    const seenSf = new Set();
    const pushSf = (sfItem) => {
      const key = String(sfItem.name || '').toLowerCase();
      if (!key || seenSf.has(key)) return;
      seenSf.add(key);
      combinedSubfactions.push({
        id: `sf-${Date.now()}-${combinedSubfactions.length + 1}`,
        name: sfItem.name.trim(),
        category: sfItem.category || sfCategory,
        emblemId: sfItem.emblemId || suggestEmblemId(`${sfItem.category} ${sfItem.name}`),
        color: sfItem.color || color,
        notes: `Contingente aggregato a ${name.trim()}.`
      });
    };

    if (sfName.trim()) {
      pushSf({ name: sfName.trim(), category: sfCategory, emblemId: sfEmblemId, color });
    }
    extractedSubfactions.forEach(pushSf);

    let nodeAction = null;
    if (startMode === 'ai_map_pick' && selectedMapNodeId) {
      const targetNode = data.nodes.find((n) => n.id === selectedMapNodeId);
      nodeAction = { type: 'claim_existing', nodeId: selectedMapNodeId, label: targetNode?.name };
    } else {
      const catObj = NODE_CATEGORIES.find((c) => c.id === customStartNodeCategory) || NODE_CATEGORIES[2];
      const lorePick = generateLoreNodeCandidate(catObj.id, data.nodes);
      const chosenName =
        startMode === 'from_wiki'
          ? customStartNodeName.trim() || extractedWikiLocations[0] || lorePick.name
          : customStartNodeName.trim() || lorePick.name;

      const { x, y } = generateFreeCoordinates(data.nodes, data.mapTier || 1);
      const connections = findNearestNodeIds(x, y, data.nodes, 2);

      const newNode = {
        id: `node-${Date.now()}`,
        name: chosenName,
        nodeCategory: catObj.id,
        type: catObj.label,
        coords: `CPZ-${Math.floor(10 + Math.random() * 89)} // ${x}.0N - ${y}.0E`,
        x,
        y,
        zone: startMode === 'from_wiki' ? 'Origine Wiki Dinastia' : lorePick.zone,
        description:
          startMode === 'from_wiki'
            ? `Avamposto e punto di partenza di ${name.trim()} (${primus.trim()}) nella Coronid Prohibition Zone.`
            : `${lorePick.description} Base operativa iniziale di ${name.trim()}.`,
        connections,
        subUnits: [
          {
            id: `su-${Date.now()}-1`,
            name: `Fortezza / Attracco ${name.trim()}`,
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
      name: name.trim(),
      primus: primus.trim(),
      affiliation,
      origin: origin.trim() || 'Segmentum Obscurus',
      flagship: flagship.trim() || 'Incrociatore Dinastico',
      motto: motto.trim(),
      heraldry: 'Stemma registrato nell\'Archivio Tattico.',
      emblemId,
      color,
      bannerUrl: '',
      groupPhotoUrl: '',
      startingNodeId: nodeAction?.node?.id || nodeAction?.nodeId || null,
      overview,
      sections,
      subfactions: combinedSubfactions
    };

    const rosterEntries = [
      {
        id: `char-${Date.now()}`,
        kind: 'character',
        dynastyId: dynId,
        subfactionId: null,
        name: primus.trim(),
        role: 'Rogue Trader Primus',
        status: 'Attivo',
        imageUrl: '',
        bio: `Detentore della Warrant of Trade di ${name.trim()}.`,
        honors: [{ id: `h-init-${Date.now()}`, type: 'Onorificenza', title: 'Ingresso nella Zona Proibita', date: '014.M31' }],
        evolution: ''
      }
    ];

    extractedEntities.forEach((ent, idx) => {
      if (ent.name.toLowerCase() === primus.trim().toLowerCase()) return;
      rosterEntries.push({
        id: `${ent.kind === 'unit' ? 'unit' : 'char'}-${Date.now()}-${idx + 1}`,
        kind: ent.kind,
        dynastyId: dynId,
        subfactionId: null,
        name: ent.name,
        role: ent.role,
        status: ent.status,
        imageUrl: '',
        bio: ent.bio,
        honors: [],
        evolution: ''
      });
    });

    onCreate(newDynasty, rosterEntries, nodeAction);
  };

  return (
    <ModalWrapper title="Wizard Nuova Dinastia (Rogue Trader Primus)" onClose={onClose} wide>
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {/* BLOCCO PLUG & PLAY: INCOLLA TESTO -> WIKIPEIZZA & COMPILA CAMPI */}
        <div className="p-3.5 rounded-lg bg-[#101318] border border-[#C5A059]/45 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="font-imperial text-sm text-[#E6C987]">
              1. Inserisci il Testo &amp; Wikipeizza in un Clic
            </label>
            <button
              type="button"
              disabled={wikifying}
              onClick={handleWikifyAndAutofill}
              className="px-3 py-1.5 rounded bg-[#C5A059] hover:bg-[#D8B467] disabled:opacity-50 text-[#0F1115] text-xs font-semibold flex items-center gap-1.5"
            >
              {wikifying ? <Loader2 className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              {wikifying ? 'Elaborazione IA...' : 'Wikipeizza & Compila Campi'}
            </button>
          </div>
          <textarea
            rows={5}
            value={wikiText}
            onChange={(e) => {
              setWikiText(e.target.value);
              if (parsedSections) setParsedSections(null);
            }}
            placeholder="Incolla qui l'intero testo narrativo o di background della dinastia: clicca 'Wikipeizza & Compila Campi' per impaginarlo in stile Wiki e compilare automaticamente i campi sottostanti..."
            className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4] leading-relaxed"
          />
          {wikifyNote && <p className="text-[11px] text-[#E6C987]">{wikifyNote}</p>}
          {parsedSections && (
            <div className="p-3 rounded bg-[#161920] border border-[#C5A059]/25 space-y-2 max-h-48 overflow-y-auto">
              <div className="font-mono-imp text-[10px] uppercase tracking-wider text-[#C5A059]">
                Anteprima Impaginazione Wiki Generata
              </div>
              <p className="text-[11px] text-[#D8D1C4] leading-relaxed">{parsedSections.overview}</p>
              {parsedSections.sections.map((s, i) => (
                <div key={i} className="pt-1 border-t border-[#C5A059]/15">
                  <div className="font-imperial text-xs text-[#E6C987]">{s.title}</div>
                  <p className="text-[11px] text-[#B8B0A2] whitespace-pre-line leading-relaxed mt-0.5">{s.content}</p>
                </div>
              ))}
              {extractedEntities.length > 0 && (
                <div className="pt-1.5 border-t border-[#C5A059]/15 text-[11px] text-[#9CA3AF]">
                  <span className="text-[#C5A059] font-semibold">Personaggi/Unità estratti: </span>
                  {extractedEntities.map((ent) => `${ent.name} (${ent.kind === 'unit' ? 'Unità' : ent.role})`).join(' · ')}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[#C5A059] mb-1">Nome Dinastia *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="es. Casa Waldenstein"
              className="w-full bg-[#0F1115] border border-[#C5A059]/30 rounded px-3 py-2 text-[#E6E0D4]"
            />
          </div>
          <div>
            <label className="block text-[#C5A059] mb-1">Rogue Trader Primus *</label>
            <input
              required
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
              placeholder="es. Incrociatore Auctoritas"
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
            <label className="block text-[#C5A059] mb-1">Colore & Emblema</label>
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

        <div>
          <label className="block text-[#C5A059] mb-1">
            Panoramica / Testo Wiki Dinastia (incolla pure un testo lungo: i luoghi saranno estratti)
          </label>
          <textarea
            rows={4}
            value={wikiText}
            onChange={(e) => setWikiText(e.target.value)}
            placeholder="Incolla qui la storia della tua Dinastia..."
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
                  <span className="text-[11px] text-[#9CA3AF]">Luoghi rilevati:</span>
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
            <select
              value={sfCategory}
              onChange={(e) => {
                setSfCategory(e.target.value);
                setSfEmblemId(suggestEmblemId(e.target.value));
              }}
              className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2 py-1.5 text-[#E6E0D4]"
            >
              {SUBFACTION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              value={sfName}
              onChange={(e) => setSfName(e.target.value)}
              placeholder="Nome reparto (es. Dusk Raiders)"
              className="bg-[#0F1115] border border-[#C5A059]/30 rounded px-2.5 py-1.5 text-[#E6E0D4]"
            />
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

        <button
          type="submit"
          className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] text-[#0F1115] font-semibold"
        >
          Crea Dinastia & Aggiorna Mappa
        </button>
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
          <label className="block text-[#C5A059] mb-1">Emblema Araldico</label>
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
  const [uploading, setUploading] = useState(false);

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const url = await uploadImageAsset(file, 'characters', 900);
    setImageUrl(url);
    setUploading(false);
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
          <label className="block text-[#C5A059] mb-1">
            Foto Miniatura / Ritratto {uploading && '(Caricamento...)'}
          </label>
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
          disabled={uploading}
          className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] disabled:opacity-50 text-[#0F1115] font-semibold"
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
  const [generating, setGenerating] = useState(false);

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
    setBattleImageUrl(await uploadImageAsset(file, 'battles', 1200));
  };

  const toggleChar = (id) => {
    setSelectedCharIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setGenerating(true);

    const node = data.nodes.find((n) => n.id === nodeId);
    const outcomeLabel = outcomeOptions.find((o) => o.key === outcomeKey)?.label || outcomeOptions[0].label;
    const taggedChars = data.characters.filter((c) => selectedCharIds.includes(c.id));
    const taggedNames = taggedChars.map((c) => `${c.name} (${c.role})`).join(', ');

    const aiChronicle = await callArchivistAI(
      'battle_chronicle',
      `Redigi una voce enciclopedica in stile Lexicanum / Horus Heresy Black Books (circa 250-350 parole) per la battaglia "${title.trim()}" combattuta nel ${date} presso ${node?.name || 'la Coronid Prohibition Zone'} tra ${sideALabel} e ${sideBLabel}. Esito: ${outcomeLabel}. Appunti dei giocatori: ${notes.trim() || 'Scontro feroce per il controllo del settore.'}`,
      {
        node: node?.name,
        belligerentA: sideALabel,
        belligerentB: sideBLabel,
        outcome: outcomeLabel,
        charactersPresent: taggedNames
      }
    );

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
        aiChronicle ||
        notes.trim() ||
        `Nel ${date}, presso ${node?.name || 'la Coronid Prohibition Zone'}, le forze di ${sideALabel} hanno affrontato ${sideBLabel}. ${
          taggedNames ? `Hanno preso parte alle operazioni: ${taggedNames}. ` : ''
        }Lo scontro si è concluso con: ${outcomeLabel}.`,
      sections: aiChronicle
        ? []
        : [
            {
              title: 'I. Svolgimento Tattico',
              content:
                notes.trim() ||
                `Le manovre condotte nell'area di ${node?.name || 'settore'} hanno determinato un rapido cambiamento del controllo strategico locale.`
            }
          ]
    };

    setGenerating(false);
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
              placeholder="es. Assalto allo Space Hulk Ferrum Maledictum"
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
                  onChange={(e) => setAlliesA((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))}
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
                  onChange={(e) => setAlliesB((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))}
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
            <label className="block text-[#C5A059] mb-1">Personaggi & Unità Presenti</label>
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
            placeholder="Inserisci un breve elenco di eventi oppure un racconto narrativo: l'Archivista IA lo trasformerà in voce Wiki..."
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
          disabled={generating}
          className="w-full py-2.5 rounded bg-[#C5A059] hover:bg-[#D8B467] disabled:opacity-50 text-[#0F1115] font-semibold flex items-center justify-center gap-2"
        >
          {generating ? <Loader2 className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
          {generating ? 'Redazione Cronaca IA in corso...' : 'Genera & Archivia Cronaca Wiki'}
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
