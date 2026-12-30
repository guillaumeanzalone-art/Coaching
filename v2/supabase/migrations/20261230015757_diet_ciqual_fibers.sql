-- Anses Ciqual 2025, column AA (fibres, g / 100 g). Matches verified by
-- tests/diet-nutrition.test.mjs against the project's pinned Ciqual export.
-- Keep documents, ownership, portions, consumed flags and all other nutrients.
create function public.diet_backfill_import_fiber(items jsonb) returns jsonb
language sql stable security invoker set search_path='' as $body$
  with refs(food_id,food_name,code,fiber) as (values
    ('lidl-power:avoine','Flocons d''avoine','32140',11.2::numeric),
    ('lidl-power:riz','Riz basmati · poids cru','9119',1.06::numeric),
    ('lidl-power:fb0','Fromage blanc 0 %','19644',0.042::numeric),
    ('lidl-power:banane','Banane','13005',2.7::numeric),
    ('lidl-power:cacahuete','Beurre de cacahuète','15202',5::numeric),
    ('lidl-power:huile','Huile d''olive','17270',0::numeric),
    ('lidl-power:miel','Miel','31008',0::numeric),
    ('lidl-power:pain','Pain complet','7110',7.3::numeric),
    ('lidl-power:amandes','Amandes','15000',12.5::numeric),
    ('lidl-power:poulet','Filet de poulet · poids cru','36017',0::numeric),
    ('lidl-power:dinde','Escalope de dinde · poids cru','36304',0::numeric),
    ('lidl-power:hache5','Steak haché 5 % · poids cru','6250',0::numeric),
    ('lidl-power:filetmignon','Filet mignon de porc · poids cru','28204',0::numeric)
  )
  select coalesce(jsonb_agg(case when c.code is null then line else
    jsonb_set(line,'{food}',jsonb_set(line->'food','{values,4}',to_jsonb(c.fiber),false)
      || jsonb_build_object('fiberCiqual',c.code))
  end order by position_in_doc),'[]'::jsonb)
  from jsonb_array_elements(items) with ordinality as x(line,position_in_doc)
  left join refs c on line->'food'->>'id'=c.food_id and line->'food'->>'name'=c.food_name
    and line->'food'->>'unit'='g' and line->'food'->>'basis'='100'
    and line->'food'->'values'->4='null'::jsonb
    and coalesce(line->'food'->'labels'->>4,'') in ('','-')
    and not (line->'food' ?| array['fiberFromLabel','fiberCiqual','minimum'])
$body$;
revoke all on function public.diet_backfill_import_fiber(jsonb) from public,anon,authenticated;

-- Lock each document when writing. Don't change a revision for an unchanged menu.
update public.diet_documents
  set entries=public.diet_backfill_import_fiber(entries)
  where entries::text like '%lidl-power:%'
    and entries is distinct from public.diet_backfill_import_fiber(entries);

-- Previously scheduled weeks are immutable. Old snapshots are also resolved
-- at read time by the client, without a change to the original snapshot.
with updates as (
  select w.user_id,w.effective,w.revision,jsonb_agg(
    jsonb_set(slot,'{entries}',public.diet_backfill_import_fiber(slot->'entries')) order by i
  ) as patched from public.diet_weeks w left join public.diet_permissions p using(user_id)
  cross join lateral jsonb_array_elements(w.slots) with ordinality as x(slot,i)
  where w.effective >= (now() at time zone coalesce(p.time_zone,'Europe/Paris'))::date
    and w.slots::text like '%lidl-power:%'
  group by w.user_id,w.effective,w.revision
)
update public.diet_weeks w set slots=u.patched from updates u
where w.user_id=u.user_id and w.effective=u.effective and w.revision=u.revision and w.slots is distinct from u.patched;
drop function public.diet_backfill_import_fiber(jsonb);
