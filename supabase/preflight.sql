-- Solo metadati. Non restituisce le righe della campagna o le credenziali.
with targets as (
 select c.oid,c.relname,c.relrowsecurity from pg_class c join pg_namespace n on c.relnamespace=n.oid
 where n.nspname='public' and c.relname in ('profiles','campaign_meta','dynasties','map_nodes','characters','battles','timeline_events','vox_dispatches')
)
select t.relname as tabella, t.relrowsecurity as rls,
 (select jsonb_object_agg(a.attname,format_type(a.atttypid,a.atttypmod)||case when a.attnotnull then ' NOT NULL' else '' end)
 from pg_attribute a where a.attrelid=t.oid and a.attnum>0 and not a.attisdropped) as colonne,
 (select jsonb_agg(pg_get_constraintdef(oid)) from pg_constraint where conrelid=t.oid) as vincoli,
 (select jsonb_agg(jsonb_build_object('nome',policyname,'ruoli',roles,'operazione',cmd,'using',qual,'check',with_check))
 from pg_policies where schemaname='public' and tablename=t.relname) as regole,
 (select jsonb_agg(distinct grantee||' '||privilege_type) from information_schema.table_privileges where table_schema='public' and table_name=t.relname and grantee in ('anon','authenticated')) as privilegi
from targets t order by t.relname;
