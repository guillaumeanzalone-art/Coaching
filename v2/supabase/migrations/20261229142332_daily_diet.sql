-- Daily Diète. Independent of CUT, app_users, records and workout measurements.
-- Each document is one atomic snapshot. Only the owner can publish a snapshot.
create function public.diet_member() returns boolean language sql stable security invoker set search_path = ''
as $$ select exists(select 1 from public.app_users where user_id=auth.uid() and role in ('coach','athlete')) $$;
revoke all on function public.diet_member() from public,anon;
grant execute on function public.diet_member() to authenticated, service_role;

create table public.diet_permissions (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  journal boolean not null default false, weight boolean not null default false
);
create table public.diet_foods (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  food_id text not null check(length(food_id) between 1 and 100),
  food jsonb not null check(jsonb_typeof(food)='object' and food ? 'name' and food->>'id'=food_id and octet_length(food::text)<4096),
  ingredients jsonb not null default '[]' check(jsonb_typeof(ingredients)='array' and jsonb_array_length(ingredients)<=80 and octet_length(ingredients::text)<=200000),
  servings numeric check(servings>0 and servings<=1000),
  favorite boolean not null default false,
  primary key(user_id,food_id)
);
create table public.diet_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  author_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check(kind in ('day','template')),
  day date,
  title text not null check(length(trim(title)) between 1 and 120),
  visibility text not null default 'private' check(visibility in ('private','coach','community')),
  entries jsonb not null default '[]' check(jsonb_typeof(entries)='array' and jsonb_array_length(entries)<=250 and octet_length(entries::text)<=500000),
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  constraint diet_day_kind check ((kind='day')=(day is not null)),
  constraint diet_no_assignment_sharing check (user_id=author_id or (kind='template' and visibility='private')),
  unique(user_id,day)
);
create index diet_documents_team on public.diet_documents(day,user_id) where kind='day';
create index diet_documents_author on public.diet_documents(author_id);
create index diet_documents_feed on public.diet_documents(updated_at desc) where visibility='community';
create table public.diet_goals (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  author_id uuid not null default auth.uid() references auth.users on delete cascade,
  effective date not null,
  kcal numeric not null check(kcal>0 and kcal<=20000),
  protein numeric not null check(protein>0 and protein<=2000),
  carbs numeric not null check(carbs>=0 and carbs<=5000),
  fat numeric not null check(fat>0 and fat<=2000),
  fiber numeric check(fiber>0 and fiber<=1000),
  primary key(user_id,author_id,effective)
);
create index diet_goals_author on public.diet_goals(author_id);
create table public.diet_weights (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null, kg numeric not null check(kg>0 and kg<=1000),
  primary key(user_id,day)
);
create table public.diet_comments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.diet_documents on delete cascade,
  coach_id uuid not null default auth.uid() references auth.users on delete cascade,
  body text not null check(length(trim(body)) between 1 and 2500),
  created_at timestamptz not null default now()
);
create index diet_comments_doc on public.diet_comments(document_id);
create index diet_comments_coach on public.diet_comments(coach_id);
create table public.diet_stars (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  document_id uuid not null references public.diet_documents on delete cascade,
  primary key (user_id,document_id)
);
create index diet_stars_doc on public.diet_stars(document_id);

-- Do not depend on default Data API grants, including for future projects.
do $$
declare t text;
begin
  foreach t in array array['diet_permissions','diet_foods','diet_documents','diet_goals','diet_weights','diet_comments','diet_stars'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant select,insert,delete on public.%I to authenticated',t);
    execute format('grant select on public.%I to service_role',t);
  end loop;
  foreach t in array array['diet_permissions','diet_foods','diet_weights','diet_stars'] loop
    execute format('create policy own_nutrition on public.%I for all to authenticated
      using (user_id=(select auth.uid()) and (select public.diet_member()))
      with check (user_id=(select auth.uid()) and (select public.diet_member()))',t);
  end loop;
end $$;
grant update on public.diet_permissions,public.diet_weights,public.diet_foods,public.diet_goals to authenticated;
grant update (entries,title,visibility) on public.diet_documents to authenticated;
create policy coach_permissions on public.diet_permissions for select to authenticated using ((select public.is_coach()));
create policy coach_weight on public.diet_weights for select to authenticated using (
  (select public.is_coach()) and exists(select 1 from public.diet_permissions p where p.user_id=diet_weights.user_id and p.weight)
);

create policy diet_read on public.diet_documents for select to authenticated using (
  (select public.diet_member()) and (
    user_id=(select auth.uid()) or (author_id=(select auth.uid()) and (select public.is_coach())) or visibility='community'
    or ((select public.is_coach()) and (visibility='coach' or (kind='day' and exists(
      select 1 from public.diet_permissions p where p.user_id=diet_documents.user_id and p.journal
    ))))
  )
);
create policy diet_create on public.diet_documents for insert to authenticated with check (
  (select public.diet_member()) and author_id=(select auth.uid()) and revision=1
  and (user_id=(select auth.uid()) or ((select public.is_coach()) and kind='template'
    and exists(select 1 from public.app_users u where u.user_id=diet_documents.user_id and u.role='athlete')))
);
create policy diet_edit on public.diet_documents for update to authenticated
  using ((select public.diet_member()) and author_id=(select auth.uid()) and (user_id=author_id or (select public.is_coach())))
  with check ((select public.diet_member()) and author_id=(select auth.uid()) and (user_id=author_id or (select public.is_coach())));
create policy diet_delete on public.diet_documents for delete to authenticated
  using ((select public.diet_member()) and (user_id=(select auth.uid()) or (author_id=(select auth.uid()) and (select public.is_coach()))));

create policy diet_targets on public.diet_goals for all to authenticated using (
  author_id=(select auth.uid()) and (select public.diet_member()) and
  (user_id=(select auth.uid()) or (select public.is_coach()))
) with check (
  author_id=(select auth.uid()) and (select public.diet_member()) and
  (user_id=(select auth.uid()) or ((select public.is_coach()) and exists(
    select 1 from public.app_users u where u.user_id=diet_goals.user_id and u.role='athlete')))
);
create policy diet_read_targets on public.diet_goals for select to authenticated using (
  (select public.diet_member()) and (user_id=(select auth.uid()) or
    ((select public.is_coach()) and exists(select 1 from public.diet_permissions p where p.user_id=diet_goals.user_id and p.journal)))
);
create policy diet_comments_read on public.diet_comments for select to authenticated using (
  exists(select 1 from public.diet_documents d where d.id=document_id and
    (d.user_id=(select auth.uid()) or (coach_id=(select auth.uid()) and (select public.is_coach()))))
);
create policy diet_comments_create on public.diet_comments for insert to authenticated with check (
  coach_id=(select auth.uid()) and (select public.is_coach()) and exists(
    select 1 from public.diet_documents d where d.id=document_id and d.kind='day' and d.user_id<>coach_id)
);
create policy diet_comments_remove on public.diet_comments for delete to authenticated using (
  coach_id=(select auth.uid()) and (select public.is_coach())
);

create function public.diet_stamp() returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' then new.revision:=old.revision+1; else new.revision:=1; end if;
  new.updated_at:=now();
  return new;
end $$;
revoke all on function public.diet_stamp() from public,anon,authenticated;
create trigger diet_stamp before insert or update on public.diet_documents for each row execute function public.diet_stamp();

-- Only the authenticated Edge Function consumes this rolling hourly quota.
create table public.diet_ai_budget (
  user_id uuid primary key references auth.users on delete cascade,
  bucket timestamptz not null, requests integer not null
);
alter table public.diet_ai_budget enable row level security;
revoke all on public.diet_ai_budget from public,anon,authenticated;
grant select,insert,update on public.diet_ai_budget to service_role;
create function public.diet_take_ai_call(actor uuid) returns boolean language sql set search_path='' as $$
  with quota as (
    insert into public.diet_ai_budget(user_id,bucket,requests) values(actor,date_trunc('hour',now()),1)
    on conflict(user_id) do update set
      requests=case when diet_ai_budget.bucket=excluded.bucket then diet_ai_budget.requests+1 else 1 end,
      bucket=excluded.bucket
    where diet_ai_budget.bucket<>excluded.bucket or diet_ai_budget.requests < 8
    returning 1
  ) select exists(select 1 from quota)
$$;
revoke all on function public.diet_take_ai_call(uuid) from public,anon,authenticated;
grant execute on function public.diet_take_ai_call(uuid) to service_role;

-- Favourites store a reference only. They never restore access to a withdrawn post.
create policy diet_star_public on public.diet_stars as restrictive for insert to authenticated with check (
  exists(select 1 from public.diet_documents d where d.id=document_id and d.visibility='community')
);
create policy diet_stars_visible on public.diet_stars as restrictive for select to authenticated using (
  exists(select 1 from public.diet_documents d where d.id=document_id and d.visibility='community')
);
create index diet_weight_consent on public.diet_permissions(user_id) where weight;
create index diet_goal_date on public.diet_goals(user_id,effective desc);

-- A maliciously malformed snapshot cannot prevent the team from viewing its feed.
create function public.diet_entries_valid(items jsonb) returns boolean language sql immutable security invoker set search_path='' as $$
 select not exists (
   select 1 from jsonb_array_elements(items) x where not coalesce(
     jsonb_typeof(x)='object' and x->>'meal' in ('breakfast','lunch','dinner','snack','pre','post')
     and x->>'unit' in ('g','ml','portion') and jsonb_typeof(x->'qty')='number'
     and (x->>'qty')::numeric>0 and (x->>'qty')::numeric<=100000
     and jsonb_typeof(x->'food'->'values')='array' and jsonb_array_length(x->'food'->'values')=5
     and jsonb_typeof(x->'food'->'name')='string' and length(trim(x->'food'->>'name')) between 1 and 200
     and length(x->'food'->>'id') between 1 and 100
     and x->'food'->>'unit' in ('g','ml','portion')
     and (x->'food'->>'basis')::numeric=case when x->'food'->>'unit'='portion' then 1 else 100 end
     and not exists(select 1 from jsonb_array_elements(x->'food'->'values') n where
       jsonb_typeof(n) not in ('number','null') or
       (jsonb_typeof(n)='number' and (n::text::numeric<0 or n::text::numeric>100000)))
   ,false)
 )
$$;
revoke all on function public.diet_entries_valid(jsonb) from public,anon;
grant execute on function public.diet_entries_valid(jsonb) to authenticated, service_role;
alter table public.diet_documents add constraint diet_entry_shape check(public.diet_entries_valid(entries));
alter table public.diet_foods add constraint diet_ingredient_shape check(public.diet_entries_valid(ingredients));
