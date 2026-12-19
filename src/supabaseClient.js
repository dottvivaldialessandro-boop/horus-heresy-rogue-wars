import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// ============================================================================
// AUTENTICAZIONE & PROFILO (ADMIN GM vs GIOCATORE)
// ============================================================================
export async function getCurrentUserProfile() {
  if (!supabase) return null;
  const { data: { session },error:authError } = await supabase.auth.getSession();
  if(authError)throw authError;
  if (!session?.user) return null;

  let { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .maybeSingle();

  if (error) throw error;
  if(!profile){
    const user=session.user;
    const created=await supabase.from('profiles').upsert({
      id:user.id,email:user.email,role:'player',dynasty_id:null,
      display_name:user.user_metadata?.display_name || user.email
    },{onConflict:'id',ignoreDuplicates:true});
    if(created.error)throw created.error;
    const loaded=await supabase.from('profiles').select('*').eq('id',user.id).single();
    if(loaded.error)throw loaded.error;
    profile=loaded.data;
  }
  return {
    userId: session.user.id,
    firstPassword: session.user.user_metadata?.rw_password_set !== true,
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
  const {error} = await supabase.auth.signOut(); if(error) throw error;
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

  const {data:raw,error}=await supabase.rpc('rw_read').abortSignal(AbortSignal.timeout(20000));
  if(error) throw error;
  if(!raw?.revision) throw new Error("Lettura incompleta");
  let mine=[];
  const auth=await supabase.auth.getSession();
  if(auth.data.session){
    const owned=await supabase.rpc('rw_mine').abortSignal(AbortSignal.timeout(12000));
    if(owned.error)throw owned.error;
    mine=owned.data||[];
  }
  const metaRes={data:raw.meta};
  const nodesRes={data:raw.map_nodes};
  const dynRes={data:raw.dynasties};
  const charRes={data:raw.characters};
  const batRes={data:raw.battles};
  const tlRes={data:raw.timeline_events};
  const voxRes={data:raw.vox_dispatches};
  return {
    revision:raw.revision,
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
      mine:mine.includes(b.id),
      subUnitName: b.sub_unit_name || "",
      resolution: b.resolution || null,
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
function rows(data){
  return {
    map_nodes: data.nodes.map((n) => ({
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
      })),
    dynasties: data.dynasties.map((d) => ({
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
      })),
    characters: data.characters.map((c) => ({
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
      })),
    battles: data.battles.map((b) => ({
        id: b.id,
        title: b.title,
        date: b.date,
        node_id: b.nodeId || null,
        sub_unit_name: b.subUnitName || "",
        resolution: b.resolution || null,
        belligerent_a: b.belligerentA,
        belligerent_b: b.belligerentB,
        outcome: b.outcome,
        character_ids: b.characterIds || [],
        image_url: b.imageUrl || '',
        quote: b.quote || '',
        summary: b.summary || '',
        sections: b.sections || []
      })),
    timeline_events: data.timelineEvents.map((t) => ({
        id: t.id,
        date: t.date,
        category: t.category,
        title: t.title,
        summary: t.summary,
        related_node_id: t.relatedNodeId || null,
        author: t.author || 'Archivista'
      })),
    vox_dispatches: data.voxDispatches.map((v) => ({
        id: v.id,
        date: v.date,
        sender_name: v.senderName,
        dynasty_id: v.dynastyId || null,
        channel: v.channel,
        title: v.title,
        body: v.body
      }))
  };
}

export function delta(base,next,claim=null,force=false){
  const before=rows(base), after=rows(next), changes={}, removed={};
  for(const [key,list] of Object.entries(after)){
    const old=new Map(before[key].map(item=>[item.id,JSON.stringify(item)]));
    changes[key]=list.filter(item=>{
      const changed=old.get(item.id)!==JSON.stringify(item);
      old.delete(item.id);
      return changed;
    });
    removed[key]=[...old.keys()];
  }
  const meta=force || base.mapTier!==next.mapTier ? {schemaVersion:next.schemaVersion,mapTier:next.mapTier}:null;
  return {expected:base.revision,changes,removed,claim,meta};
}
export async function syncCampaignToSupabase(base,next,claim,force){
  const {data,error}=await supabase.rpc('rw_commit',delta(base,next,claim,force)).abortSignal(AbortSignal.timeout(25000));
  if(error) throw error;
  if(!data) throw new Error('Conferma mancante');
  return {...next,revision:data};
}
