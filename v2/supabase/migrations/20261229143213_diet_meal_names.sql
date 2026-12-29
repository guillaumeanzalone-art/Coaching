-- Personal labels stay private, including on shared snapshots. Meal keys are stable.
create table public.diet_meal_names (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  names jsonb not null default '{}' check(jsonb_typeof(names)='object' and octet_length(names::text)<=1000)
);
alter table public.diet_meal_names enable row level security;
revoke all on public.diet_meal_names from public,anon,authenticated;
grant select,insert,update,delete on public.diet_meal_names to authenticated;
create policy diet_labels on public.diet_meal_names for all to authenticated
  using(user_id=(select auth.uid()) and (select public.diet_member()))
  with check(user_id=(select auth.uid()) and (select public.diet_member()));
