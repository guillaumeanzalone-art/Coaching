alter table public.training_sessions_v2 add column if not exists day_adaptation jsonb;
comment on column public.training_sessions_v2.day_adaptation is 'Optional per-session pain adaptation and separately tracked mobility/accessory tasks; original workout sets remain unchanged.';
