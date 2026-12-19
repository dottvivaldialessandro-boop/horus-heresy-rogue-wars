begin;
alter table public.battles add column if not exists resolution jsonb, add column if not exists sub_unit_name text;
create schema if not exists rw_private;
revoke all on schema rw_private from public,anon,authenticated;
grant usage on schema rw_private to authenticated;
drop policy if exists "Insert own profile" on public.profiles;
drop policy if exists "Update own profile" on public.profiles;
revoke all on public.profiles from public,anon,authenticated;
drop policy if exists "Auth write meta" on public.campaign_meta;
revoke all on public.campaign_meta from public,anon,authenticated;
grant select (id,map_tier,updated_at,schema_version) on public.campaign_meta to anon,authenticated;
drop policy if exists "Auth write dynasties" on public.dynasties;
revoke all on public.dynasties from public,anon,authenticated;
grant select (id,name,color,motto,origin,primus,flagship,heraldry,overview,sections,emblem_id,banner_url,created_at,affiliation,subfactions,group_photo_url,starting_node_id) on public.dynasties to anon,authenticated;
drop policy if exists "Auth write nodes" on public.map_nodes;
revoke all on public.map_nodes from public,anon,authenticated;
grant select (x,y,id,name,type,zone,coords,sub_units,created_at,connections,description,node_category) on public.map_nodes to anon,authenticated;
drop policy if exists "Auth write characters" on public.characters;
revoke all on public.characters from public,anon,authenticated;
grant select (id,bio,kind,name,role,honors,status,evolution,image_url,created_at,dynasty_id,subfaction_id) on public.characters to anon,authenticated;
drop policy if exists "Auth write battles" on public.battles;
revoke all on public.battles from public,anon,authenticated;
grant select (id,date,quote,title,node_id,outcome,summary,sections,image_url,created_at,belligerent_a,belligerent_b,character_ids,resolution,sub_unit_name) on public.battles to anon,authenticated;
drop policy if exists "Auth write timeline" on public.timeline_events;
revoke all on public.timeline_events from public,anon,authenticated;
grant select (id,date,title,author,summary,category,created_at,related_node_id) on public.timeline_events to anon,authenticated;
drop policy if exists "Auth write vox" on public.vox_dispatches;
revoke all on public.vox_dispatches from public,anon,authenticated;
grant select (id,body,date,title,channel,created_at,dynasty_id,sender_name) on public.vox_dispatches to anon,authenticated;

grant select,insert on public.profiles to authenticated;
drop policy if exists rw_signup on public.profiles;
create policy rw_signup on public.profiles for insert to authenticated
with check (id=auth.uid() and role='player' and dynasty_id is null);
create or replace function public.rw_read() returns jsonb language sql stable security invoker set search_path = public, pg_temp as $$
with snapshot as (select jsonb_build_object(
'meta',(select jsonb_build_object('schema_version',schema_version,'map_tier',map_tier,'updated_at',updated_at) from public.campaign_meta where id=1),
'map_nodes',(select coalesce(jsonb_agg(to_jsonb(r)),'[]') from (select id,name,node_category,type,coords,x,y,zone,description,connections,sub_units from public.map_nodes order by created_at asc,id) r),
'dynasties',(select coalesce(jsonb_agg(to_jsonb(r)),'[]') from (select id,name,primus,affiliation,origin,flagship,motto,heraldry,emblem_id,color,banner_url,group_photo_url,starting_node_id,overview,sections,subfactions from public.dynasties order by created_at asc,id) r),
'characters',(select coalesce(jsonb_agg(to_jsonb(r)),'[]') from (select id,kind,dynasty_id,subfaction_id,name,role,status,image_url,bio,honors,evolution from public.characters order by created_at asc,id) r),
'battles',(select coalesce(jsonb_agg(to_jsonb(r)),'[]') from (select id,title,date,node_id,sub_unit_name,resolution,belligerent_a,belligerent_b,outcome,character_ids,image_url,quote,summary,sections from public.battles order by created_at desc,id) r),
'timeline_events',(select coalesce(jsonb_agg(to_jsonb(r)),'[]') from (select id,date,category,title,summary,related_node_id,author from public.timeline_events order by created_at desc,id) r),
'vox_dispatches',(select coalesce(jsonb_agg(to_jsonb(r)),'[]') from (select id,date,sender_name,dynasty_id,channel,title,body from public.vox_dispatches order by created_at desc,id) r)
) as body) select body || jsonb_build_object('revision',md5(body::text)) from snapshot;
$$;
revoke all on function public.rw_read() from public;
grant execute on function public.rw_read() to authenticated,anon;
create or replace function rw_private.apply_campaign(expected text, changes jsonb, removed jsonb, meta jsonb, claim text)
returns text language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare gm boolean; owner_id text; affected int; target text; chosen text; item jsonb; prior jsonb; fresh jsonb; battle jsonb; res jsonb;
  teams jsonb; winner text; total int; old_node public.map_nodes;
begin
  if jsonb_typeof(changes) is distinct from 'object' or jsonb_typeof(removed) is distinct from 'object'
    or exists(select from unnest(array['dynasties','characters','map_nodes','battles','timeline_events','vox_dispatches']) k where
      jsonb_typeof(changes->k) is distinct from 'array' or jsonb_typeof(removed->k) is distinct from 'array')
    then raise exception 'Formato incompleto'; end if;
  perform pg_advisory_xact_lock(5931082026);
  select role='admin',dynasty_id into gm,owner_id from public.profiles where id=auth.uid() and role in ('player','admin');
  if not found then raise exception 'Profilo assente'; end if;
  if expected is distinct from (public.rw_read()->>'revision') then raise exception 'RW_CONFLICT'; end if;
  if not gm then
    if meta is not null or exists(select from jsonb_each(removed) where jsonb_array_length(value)>0)
      then raise exception 'Operazione riservata al GM'; end if;
    if claim is not null and (owner_id is not null or exists(select from public.dynasties where id=claim)
        or not exists(select from jsonb_array_elements(changes->'dynasties') r where r->>'id'=claim))
      then raise exception 'Associazione non valida'; end if;
    if exists(select from jsonb_array_elements(changes->'dynasties') r where coalesce(owner_id,claim) is null or r->>'id' is distinct from coalesce(owner_id,claim))
      or exists(select from jsonb_array_elements(changes->'vox_dispatches') r where owner_id is null or r->>'dynasty_id' is distinct from owner_id
       or not exists(select from public.dynasties d where d.id=owner_id and d.primus=r->>'sender_name'))
      then raise exception 'Dinastia errata'; end if;
  end if;
  if gm and claim is not null then raise exception 'Associazione riservata al Wizard'; end if;
  if not gm then
    if claim is not null and (length(trim(claim))=0 or claim in ('neutral','cordon-gholem','neutral-garrison') or exists(select from public.profiles where dynasty_id=claim))
      then raise exception 'Identificativo non disponibile'; end if;
    target:=coalesce(owner_id,claim);
    if claim is null and owner_id is not null and exists(select from public.profiles where dynasty_id=owner_id and id<>auth.uid()) then raise exception 'Associazioni duplicate'; end if;
    if claim is null and owner_id is not null and not exists(
      select from public.dynasties where id=owner_id and (owner_user_id is null or owner_user_id=auth.uid())
    ) then raise exception 'Profilo incoerente. Contatta il GM'; end if;
    if exists(select from jsonb_array_elements(changes->'characters') c
      where target is null or c->>'dynasty_id' is distinct from target
      or exists(select from public.characters p where p.id=c->>'id' and p.dynasty_id is distinct from target))
      then raise exception 'Effettivi di altra dinastia'; end if;
    if exists(select from jsonb_array_elements(changes->'vox_dispatches') v join public.vox_dispatches d on d.id=v->>'id')
      or exists(select from jsonb_array_elements(changes->'timeline_events') v join public.timeline_events e on e.id=v->>'id')
      then raise exception 'Cronaca esistente'; end if;
    changes:=jsonb_set(changes,'{timeline_events}',coalesce((select jsonb_agg(v||jsonb_build_object('author','Cronista Giocatore')) from jsonb_array_elements(changes->'timeline_events') v),'[]'));
    if jsonb_array_length(changes->'battles')>1 then raise exception 'Una battaglia per volta'; end if;
    battle:=changes->'battles'->0;
    if battle is not null then
      if owner_id is null then raise exception 'Dinastia richiesta'; end if;
      res:=battle->'resolution';
      teams:=(res->'sideA')||(res->'sideB');
      if exists(select from public.battles b where b.id=battle->>'id') then
        if not exists(select from public.battles b where b.id=battle->>'id' and b.created_by=auth.uid()
          and (to_jsonb(b)-array['created_by','created_at','summary','quote','title','date','image_url']) =
          (battle-array['summary','quote','title','date','image_url'])) then raise exception 'Cronaca riservata al GM o autore'; end if;
      else
        if jsonb_typeof(res->'sideA') is distinct from 'array' or jsonb_typeof(res->'sideB') is distinct from 'array'
          or not coalesce(teams ? owner_id,false) or coalesce(jsonb_array_length(res->'sideA'),0)<1 or coalesce(jsonb_array_length(res->'sideB'),0)<1
          or (select count(distinct x) from jsonb_array_elements_text(teams) x)<>jsonb_array_length(teams)
          or exists(select from jsonb_array_elements_text(teams) x where x not in ('cordon-gholem','neutral-garrison') and not exists(select from public.dynasties where id=x))
          then raise exception 'Schieramenti non validi'; end if;
        chosen:=battle->>'node_id';
        select * into old_node from public.map_nodes where id=chosen;
        if not found or not exists(select from jsonb_array_elements(old_node.sub_units) u where u->>'id'=res->>'subUnitId') then raise exception 'Obiettivo inesistente'; end if;
        select count(distinct u->>'controllerId') into total from public.map_nodes n cross join lateral jsonb_array_elements(n.sub_units) u
          where (n.id=chosen or n.connections ? chosen) and teams ? (u->>'controllerId');
        if total=0 or (jsonb_array_length(teams)=2 and not (teams ?| array['cordon-gholem','neutral-garrison']) and
          (total<2 or not exists(select from jsonb_array_elements(old_node.sub_units) u where teams ? (u->>'controllerId'))))
          then raise exception 'Nodo fuori contatto'; end if;
        winner:=nullif(res->>'winner','');
        if coalesce(res->>'outcomeKey','') not in ('draw','decisive_a','decisive_b','marginal_a','marginal_b')
          or (winner is not null and (res->>'outcomeKey'='draw' or not exists(select from public.dynasties where id=winner)
            or not (res->(case when right(res->>'outcomeKey',1)='a' then 'sideA' else 'sideB' end) ? winner)))
          then raise exception 'Esito non valido'; end if;
        if winner is not null and exists(select from jsonb_array_elements(old_node.sub_units) u where u->>'id'=res->>'subUnitId' and u->>'controllerId' is distinct from winner) then
          update public.map_nodes set sub_units=(select jsonb_agg(case when u->>'id'=res->>'subUnitId' then u||jsonb_build_object('controllerId',winner) else u end order by i)
            from jsonb_array_elements(old_node.sub_units) with ordinality as x(u,i)) where id=chosen;
        end if;
        changes:=jsonb_set(changes,'{map_nodes}','[]');
      end if;
    end if;
    if claim is not null then
      chosen:=changes->'dynasties'->0->>'starting_node_id';
      select * into old_node from public.map_nodes where id=chosen;
      if found then
        select u->>'id' into target from jsonb_array_elements(old_node.sub_units) u where u->>'controllerId'='neutral' limit 1;
        if target is null then raise exception 'Nessuna sub-unità libera'; end if;
        update public.map_nodes set sub_units=(select jsonb_agg(case when u->>'id'=target then u||jsonb_build_object('controllerId',claim,'note','Testa di ponte iniziale di '||(changes->'dynasties'->0->>'name')||'.') else u end order by i)
          from jsonb_array_elements(old_node.sub_units) with ordinality as x(u,i)) where id=chosen;
        changes:=jsonb_set(changes,'{map_nodes}','[]');
      else
        select v into fresh from jsonb_array_elements(changes->'map_nodes') v where v->>'id'=chosen;
        if fresh is null or jsonb_typeof(fresh->'connections') is distinct from 'array' or coalesce(jsonb_array_length(fresh->'sub_units'),0)<>2
          or fresh->'sub_units'->0->>'controllerId' is distinct from claim or fresh->'sub_units'->1->>'controllerId' is distinct from 'neutral'
          or coalesce(jsonb_array_length(fresh->'connections'),3)>2
          or exists(select from jsonb_array_elements_text(fresh->'connections') as links(link_id) where not exists(select from public.map_nodes where id=links.link_id))
          then raise exception 'Nuovo nodo non valido'; end if;
        update public.map_nodes set connections=coalesce(connections,'[]')||jsonb_build_array(chosen) where fresh->'connections' ? id;
        changes:=jsonb_set(changes,'{map_nodes}',jsonb_build_array(fresh));
      end if;
    elsif jsonb_array_length(changes->'map_nodes')>0 then raise exception 'Mappa riservata al GM'; end if;
  end if;

  if meta is not null then
    insert into public.campaign_meta(id,schema_version,map_tier,updated_at)
      values(1,(meta->>'schemaVersion')::int,(meta->>'mapTier')::int,clock_timestamp())
      on conflict(id) do update set schema_version=excluded.schema_version,map_tier=excluded.map_tier,updated_at=excluded.updated_at;
  end if;
  if jsonb_array_length(changes->'map_nodes')>0 then
    insert into public.map_nodes (id,name,node_category,type,coords,x,y,zone,description,connections,sub_units)
    select id,name,node_category,type,coords,x,y,zone,description,connections,sub_units from jsonb_populate_recordset(null::public.map_nodes,changes->'map_nodes')
    on conflict(id) do update set name=excluded.name, node_category=excluded.node_category, type=excluded.type, coords=excluded.coords, x=excluded.x, y=excluded.y, zone=excluded.zone, description=excluded.description, connections=excluded.connections, sub_units=excluded.sub_units;
  end if;
  if jsonb_array_length(changes->'dynasties')>0 then
    insert into public.dynasties (id,name,primus,affiliation,origin,flagship,motto,heraldry,emblem_id,color,banner_url,group_photo_url,starting_node_id,overview,sections,subfactions)
    select id,name,primus,affiliation,origin,flagship,motto,heraldry,emblem_id,color,banner_url,group_photo_url,starting_node_id,overview,sections,subfactions from jsonb_populate_recordset(null::public.dynasties,changes->'dynasties')
    on conflict(id) do update set name=excluded.name, primus=excluded.primus, affiliation=excluded.affiliation, origin=excluded.origin, flagship=excluded.flagship, motto=excluded.motto, heraldry=excluded.heraldry, emblem_id=excluded.emblem_id, color=excluded.color, banner_url=excluded.banner_url, group_photo_url=excluded.group_photo_url, starting_node_id=excluded.starting_node_id, overview=excluded.overview, sections=excluded.sections, subfactions=excluded.subfactions;
  end if;
  if jsonb_array_length(changes->'characters')>0 then
    insert into public.characters (id,kind,dynasty_id,subfaction_id,name,role,status,image_url,bio,honors,evolution)
    select id,kind,dynasty_id,subfaction_id,name,role,status,image_url,bio,honors,evolution from jsonb_populate_recordset(null::public.characters,changes->'characters')
    on conflict(id) do update set kind=excluded.kind, dynasty_id=excluded.dynasty_id, subfaction_id=excluded.subfaction_id, name=excluded.name, role=excluded.role, status=excluded.status, image_url=excluded.image_url, bio=excluded.bio, honors=excluded.honors, evolution=excluded.evolution;
  end if;
  if jsonb_array_length(changes->'battles')>0 then
    insert into public.battles (id,title,date,node_id,sub_unit_name,resolution,belligerent_a,belligerent_b,outcome,character_ids,image_url,quote,summary,sections)
    select id,title,date,node_id,sub_unit_name,resolution,belligerent_a,belligerent_b,outcome,character_ids,image_url,quote,summary,sections from jsonb_populate_recordset(null::public.battles,changes->'battles')
    on conflict(id) do update set title=excluded.title, date=excluded.date, node_id=excluded.node_id, sub_unit_name=excluded.sub_unit_name, resolution=excluded.resolution, belligerent_a=excluded.belligerent_a, belligerent_b=excluded.belligerent_b, outcome=excluded.outcome, character_ids=excluded.character_ids, image_url=excluded.image_url, quote=excluded.quote, summary=excluded.summary, sections=excluded.sections;
  end if;
  if jsonb_array_length(changes->'timeline_events')>0 then
    insert into public.timeline_events (id,date,category,title,summary,related_node_id,author)
    select id,date,category,title,summary,related_node_id,author from jsonb_populate_recordset(null::public.timeline_events,changes->'timeline_events')
    on conflict(id) do update set date=excluded.date, category=excluded.category, title=excluded.title, summary=excluded.summary, related_node_id=excluded.related_node_id, author=excluded.author;
  end if;
  if jsonb_array_length(changes->'vox_dispatches')>0 then
    insert into public.vox_dispatches (id,date,sender_name,dynasty_id,channel,title,body)
    select id,date,sender_name,dynasty_id,channel,title,body from jsonb_populate_recordset(null::public.vox_dispatches,changes->'vox_dispatches')
    on conflict(id) do update set date=excluded.date, sender_name=excluded.sender_name, dynasty_id=excluded.dynasty_id, channel=excluded.channel, title=excluded.title, body=excluded.body;
  end if;
  if claim is not null then
    update public.dynasties set owner_user_id=auth.uid() where id=claim;
    update public.profiles set dynasty_id=claim where id=auth.uid() and dynasty_id is null;
    if not found then raise exception 'Profilo non associato'; end if;
  end if;
  if gm and jsonb_array_length(removed->'dynasties')>0 then
    update public.profiles set dynasty_id=null where dynasty_id in (select jsonb_array_elements_text(removed->'dynasties'));
  end if;
  if jsonb_array_length(removed->'vox_dispatches')>0 then
    delete from public.vox_dispatches where id::text in (select jsonb_array_elements_text(removed->'vox_dispatches'));
    get diagnostics affected = row_count;
    if affected <> jsonb_array_length(removed->'vox_dispatches') then raise exception 'Eliminazione incompleta: vox_dispatches'; end if;
  end if;
  if jsonb_array_length(removed->'timeline_events')>0 then
    delete from public.timeline_events where id::text in (select jsonb_array_elements_text(removed->'timeline_events'));
    get diagnostics affected = row_count;
    if affected <> jsonb_array_length(removed->'timeline_events') then raise exception 'Eliminazione incompleta: timeline_events'; end if;
  end if;
  if jsonb_array_length(removed->'battles')>0 then
    delete from public.battles where id::text in (select jsonb_array_elements_text(removed->'battles'));
    get diagnostics affected = row_count;
    if affected <> jsonb_array_length(removed->'battles') then raise exception 'Eliminazione incompleta: battles'; end if;
  end if;
  if jsonb_array_length(removed->'characters')>0 then
    delete from public.characters where id::text in (select jsonb_array_elements_text(removed->'characters'));
    get diagnostics affected = row_count;
    if affected <> jsonb_array_length(removed->'characters') then raise exception 'Eliminazione incompleta: characters'; end if;
  end if;
  if jsonb_array_length(removed->'dynasties')>0 then
    delete from public.dynasties where id::text in (select jsonb_array_elements_text(removed->'dynasties'));
    get diagnostics affected = row_count;
    if affected <> jsonb_array_length(removed->'dynasties') then raise exception 'Eliminazione incompleta: dynasties'; end if;
  end if;
  if jsonb_array_length(removed->'map_nodes')>0 then
    delete from public.map_nodes where id::text in (select jsonb_array_elements_text(removed->'map_nodes'));
    get diagnostics affected = row_count;
    if affected <> jsonb_array_length(removed->'map_nodes') then raise exception 'Eliminazione incompleta: map_nodes'; end if;
  end if;
  if not gm then
    update public.vox_dispatches set created_by=auth.uid() where id in(select v->>'id' from jsonb_array_elements(changes->'vox_dispatches') v);
    update public.battles set created_by=auth.uid() where id=battle->>'id' and created_by is null;
  end if;
  return public.rw_read()->>'revision';
end; $$;
revoke all on function rw_private.apply_campaign(text,jsonb,jsonb,jsonb,text) from public,anon;
grant execute on function rw_private.apply_campaign(text,jsonb,jsonb,jsonb,text) to authenticated;
create or replace function public.rw_commit(expected text, changes jsonb, removed jsonb, meta jsonb, claim text)
returns text language sql security invoker set search_path=pg_catalog,pg_temp as $$
 select rw_private.apply_campaign(expected,changes,removed,meta,claim);
$$;
revoke all on function public.rw_commit(text,jsonb,jsonb,jsonb,text) from public,anon;
grant execute on function public.rw_commit(text,jsonb,jsonb,jsonb,text) to authenticated;
create or replace function public.rw_mine() returns setof text language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select id from public.battles where created_by=auth.uid();
$$;
revoke all on function public.rw_mine() from public,anon;
grant execute on function public.rw_mine() to authenticated;
commit;
