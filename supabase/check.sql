-- Sola lettura. Eseguire come amministratore prima e dopo la migrazione.
select
 (select count(*) from public.profiles where role='admin') as gm,
 (select count(*) from public.profiles p where p.dynasty_id is not null and not exists(select from public.dynasties d where d.id=p.dynasty_id)) as profili_orfani,
 (select count(*) from (select dynasty_id from public.profiles where dynasty_id is not null group by dynasty_id having count(*)>1) d) as dinastie_con_piu_profili,
 (select count(*) from public.profiles p join public.dynasties d on d.id=p.dynasty_id where d.owner_user_id is not null and d.owner_user_id<>p.id) as proprietari_discordanti,
 (select count(*) from public.dynasties d where d.owner_user_id is not null and not exists(select from public.profiles p where p.id=d.owner_user_id and p.dynasty_id=d.id)) as proprietari_senza_collegamento,
 (select count(*) from public.profiles where role='player' and dynasty_id is null) as giocatori_senza_dinastia,
 (select count(*) from public.dynasties d where not exists(select from public.profiles p where p.dynasty_id=d.id)) as dinastie_senza_profilo,
 (select count(*) from public.campaign_meta where id<>1) as altre_campagne,
 (select count(*) from information_schema.table_privileges where table_schema='public' and table_name in ('map_nodes','characters','dynasties','timeline_events','campaign_meta','vox_dispatches','battles') and grantee in ('authenticated','anon','PUBLIC') and privilege_type in ('INSERT','UPDATE','DELETE','TRUNCATE')) as privilegi_scrittura_diretta;
