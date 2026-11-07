create table public.ai_chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_message_id text not null,
  sender text not null check (sender in ('user', 'bot')),
  content text not null check (char_length(content) between 1 and 30000),
  created_at timestamptz not null default now(),
  constraint ai_chat_messages_user_client_id_key unique (user_id, client_message_id)
);

create index ai_chat_messages_user_created_at_idx
  on public.ai_chat_messages (user_id, created_at, id);

alter table public.ai_chat_messages enable row level security;

grant select, insert on public.ai_chat_messages to authenticated;

create policy "Users read their own AI chat messages"
  on public.ai_chat_messages
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users insert their own AI chat messages"
  on public.ai_chat_messages
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
