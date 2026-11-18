alter table public.profiles
  add column if not exists ai_memory jsonb not null
  default '{"user":{},"convo":[]}'::jsonb;
