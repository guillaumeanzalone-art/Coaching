create table public.cut_templates_v2 (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  version integer not null default 1 check (version > 0),
  plan jsonb not null check (jsonb_typeof(plan) = 'object'),
  updated_at timestamptz not null default now()
);

create table public.cut_assignments_v2 (
  id uuid primary key default gen_random_uuid(),
  athlete_slug text not null,
  template_id uuid references public.cut_templates_v2,
  template_version integer not null check (template_version > 0),
  title text not null check (length(btrim(title)) between 1 and 120),
  plan jsonb not null check (jsonb_typeof(plan) = 'object'),
  weigh_in_at timestamptz not null,
  competition_at timestamptz check (competition_at >= weigh_in_at),
  time_zone text not null,
  category text not null default '',
  start_kg numeric(7,2) check (start_kg > 0),
  target_kg numeric(7,2) check (target_kg > 0),
  recovery_target_ml integer check (recovery_target_ml > 0),
  status text not null default 'active' check (status in ('active','completed','archived')),
  created_at timestamptz not null default now()
);
create unique index cut_assignments_v2_one_active
  on public.cut_assignments_v2 (athlete_slug) where status = 'active';

create table public.cut_foods_v2 (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(btrim(name)) between 1 and 120),
  unit text not null check (unit in ('g','ml','portion')),
  basis numeric(9,2) not null check (basis > 0),
  sodium_mg numeric(10,2) check (sodium_mg >= 0),
  fiber_g numeric(9,3) check (fiber_g >= 0),
  source text not null default '',
  check ((sodium_mg is null and fiber_g is null) or length(btrim(source)) > 0)
);

create table public.cut_entries_v2 (
  id uuid primary key,
  assignment_id uuid not null references public.cut_assignments_v2,
  kind text not null check (kind in ('water','food','weight','check','timer','void')),
  occurred_at timestamptz not null default now(),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  created_by uuid not null default auth.uid() references auth.users
);
create index cut_entries_v2_assignment_time on public.cut_entries_v2 (assignment_id, occurred_at desc);

create table public.cut_alerts_v2 (
  id uuid primary key,
  assignment_id uuid not null references public.cut_assignments_v2,
  created_at timestamptz not null default now(),
  created_by uuid not null default auth.uid() references auth.users,
  note text not null default '' check (length(note) <= 500),
  acknowledged_at timestamptz
);
create index cut_alerts_v2_assignment_time on public.cut_alerts_v2 (assignment_id, created_at desc);

alter table public.cut_templates_v2 enable row level security;
alter table public.cut_assignments_v2 enable row level security;
alter table public.cut_foods_v2 enable row level security;
alter table public.cut_entries_v2 enable row level security;
alter table public.cut_alerts_v2 enable row level security;

create policy cut_templates_coach on public.cut_templates_v2 for all to authenticated
  using ((select public.is_coach())) with check ((select public.is_coach()));
create policy cut_assignments_read on public.cut_assignments_v2 for select to authenticated
  using (public.can_edit_athlete(athlete_slug));
create policy cut_assignments_coach_insert on public.cut_assignments_v2 for insert to authenticated
  with check ((select public.is_coach()));
create policy cut_assignments_coach_update on public.cut_assignments_v2 for update to authenticated
  using ((select public.is_coach())) with check ((select public.is_coach()));
create policy cut_foods_read on public.cut_foods_v2 for select to authenticated using (
  exists (select 1 from public.app_users where user_id = (select auth.uid()) and role in ('coach','athlete'))
);
create policy cut_foods_coach on public.cut_foods_v2 for all to authenticated
  using ((select public.is_coach())) with check ((select public.is_coach()));

create policy cut_entries_read on public.cut_entries_v2 for select to authenticated using (
  exists (select 1 from public.cut_assignments_v2 a where a.id = assignment_id)
);
create policy cut_entries_append on public.cut_entries_v2 for insert to authenticated with check (
  created_by = (select auth.uid()) and exists (
    select 1 from public.cut_assignments_v2 a where a.id = assignment_id and a.status = 'active'
  )
);
create policy cut_alerts_read on public.cut_alerts_v2 for select to authenticated using (
  exists (select 1 from public.cut_assignments_v2 a where a.id = assignment_id)
);
create policy cut_alerts_append on public.cut_alerts_v2 for insert to authenticated with check (
  created_by = (select auth.uid()) and acknowledged_at is null and exists (
    select 1 from public.cut_assignments_v2 a where a.id = assignment_id and a.status = 'active'
  )
);
create policy cut_alerts_ack on public.cut_alerts_v2 for update to authenticated
  using ((select public.is_coach())) with check ((select public.is_coach()));

revoke all on public.cut_templates_v2, public.cut_assignments_v2, public.cut_foods_v2,
  public.cut_entries_v2, public.cut_alerts_v2 from anon, authenticated;
grant select, insert, update on public.cut_templates_v2, public.cut_assignments_v2,
  public.cut_foods_v2 to authenticated;
grant select, insert on public.cut_entries_v2, public.cut_alerts_v2 to authenticated;
grant update (acknowledged_at) on public.cut_alerts_v2 to authenticated;

insert into public.cut_foods_v2 (name,unit,basis) values
  ('Powerade','ml',100), ('Jus multifruits','ml',100), ('Jus d''orange','ml',100),
  ('Jus de raisin','ml',100), ('Jus de grenade','ml',100), ('Chocolat noir','g',100),
  ('Chocolat blanc','g',100), ('Citron','g',100), ('Œufs','g',100),
  ('Têtes brûlées','g',100), ('M&M''s','g',100), ('Maltesers','g',100),
  ('Bonbons','g',100), ('Viande des Grisons','g',100);
