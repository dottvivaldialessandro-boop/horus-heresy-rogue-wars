import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// ============================================================================
// AUTENTICAZIONE & PROFILO (ADMIN GM vs GIOCATORE)
// ============================================================================
export async function getCurrentUserProfile() {
  if (!supabase) return null;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .maybeSingle();

  return {
    userId: session.user.id,
    email: session.user.email,
    role: profile?.role || 'player',
    dynastyId: profile?.dynasty_id || null,
    label: profile?.display_name || session.user.email
  };
}

export async function signInWithEmail(email, password) {
  if (!supabase) throw new Error('Supabase non configurato.');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return getCurrentUserProfile();
}

export async function signOutUser() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

// ============================================================================
// UPLOAD IMMAGINI SU SUPABASE STORAGE (BUCKET: campaign-media)
// ============================================================================
export async function uploadMediaFile(file, folder = 'uploads') {
  if (!supabase) return null;
  const ext = file.name?.split('.').pop() || 'jpg';
  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from('campaign-media')
    .upload(filePath, file, { cacheControl: '3600', upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from('campaign-media').getPublicUrl(filePath);
  return data.publicUrl;
}

// ============================================================================
// CARICAMENTO STATO COMPLETO CAMPAGNA DAL DATABASE
// ============================================================================
export async function loadCampaignFromSupabase() {
  if (!supabase) return null;

  const [metaRes, nodesRes, dynRes, charRes, batRes, tlRes, voxRes] = await Promise.all([
    supabase.from('campaign_meta').select('*').eq('id', 1).maybeSingle(),
    supabase.from('map_nodes').select('*').order('created_at', { ascending: true }),
    supabase.from('dynasties').select('*').order('created_at', { ascending: true }),
    supabase.from('characters').select('*').order('created_at', { ascending: true }),
    supabase.from('battles').select('*').order('created_at', { ascending: false }),
    supabase.from('timeline_events').select('*').order('created_at', { ascending: false }),
    supabase.from('vox_dispatches').select('*').order('created_at', { ascending: false })
  ]);

  if (nodesRes.error) throw nodesRes.error;

  return {
    schemaVersion: metaRes.data?.schema_version || 4,
    mapTier: metaRes.data?.map_tier || 1,
    nodes: (nodesRes.data || []).map((n) => ({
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
    dynasties: (dynRes.data || []).map((d) => ({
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
    characters: (charRes.data || []).map((c) => ({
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
    battles: (batRes.data || []).map((b) => ({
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
    timelineEvents: (tlRes.data || []).map((t) => ({
      id: t.id,
      date: t.date,
      category: t.category,
      title: t.title,
      summary: t.summary,
      relatedNodeId: t.related_node_id,
      author: t.author || 'Archivista'
    })),
    voxDispatches: (voxRes.data || []).map((v) => ({
      id: v.id,
      date: v.date,
      senderName: v.sender_name,
      dynastyId: v.dynasty_id,
      channel: v.channel,
      title: v.title,
      body: v.body
    }))
  };
}

// ============================================================================
// SALVATAGGIO SINCRONIZZATO SU SUPABASE (UPSERT PER TABELLA)
// ============================================================================
export async function syncCampaignToSupabase(data) {
  if (!supabase || !data) return;

  await supabase.from('campaign_meta').upsert({
    id: 1,
    schema_version: data.schemaVersion || 4,
    map_tier: data.mapTier || 1,
    updated_at: new Date().toISOString()
  });

  if (data.nodes?.length) {
    await supabase.from('map_nodes').upsert(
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
    await supabase.from('dynasties').upsert(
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
    await supabase.from('characters').upsert(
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
    await supabase.from('battles').upsert(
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
    await supabase.from('timeline_events').upsert(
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
    await supabase.from('vox_dispatches').upsert(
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
