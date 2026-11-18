create table if not exists public.community_group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.community_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null default '',
  media_url text,
  media_name text,
  media_type text,
  created_at timestamptz not null default now(),
  constraint community_group_messages_content_or_media check (length(trim(content)) > 0 or media_url is not null),
  constraint community_group_messages_content_length check (length(content) <= 10000)
);

create index if not exists community_group_messages_group_created_idx
  on public.community_group_messages (group_id, created_at);
alter table public.community_group_messages enable row level security;

drop policy if exists "Group members read messages" on public.community_group_messages;
create policy "Group members read messages" on public.community_group_messages for select to authenticated
using (exists (select 1 from public.community_group_members m where m.group_id = community_group_messages.group_id and m.user_id = (select auth.uid())));

drop policy if exists "Group members send messages" on public.community_group_messages;
create policy "Group members send messages" on public.community_group_messages for insert to authenticated
with check (user_id = (select auth.uid()) and exists (select 1 from public.community_group_members m where m.group_id = community_group_messages.group_id and m.user_id = (select auth.uid())));

drop policy if exists "Authors delete their group messages" on public.community_group_messages;
create policy "Authors delete their group messages" on public.community_group_messages for delete to authenticated
using (user_id = (select auth.uid()));
grant select, insert, delete on public.community_group_messages to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'community_group_messages') then
    alter publication supabase_realtime add table public.community_group_messages;
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit)
values ('community_group_files', 'community_group_files', false, 2097152)
on conflict (id) do update set public = false, file_size_limit = 2097152;

drop policy if exists "Group members read group files" on storage.objects;
create policy "Group members read group files" on storage.objects for select to authenticated
using (bucket_id = 'community_group_files' and exists (
  select 1 from public.community_group_members m
  where m.group_id::text = (storage.foldername(name))[1] and m.user_id = (select auth.uid())
));

drop policy if exists "Group members upload group files" on storage.objects;
create policy "Group members upload group files" on storage.objects for insert to authenticated
with check (bucket_id = 'community_group_files'
  and (storage.foldername(name))[2] = (select auth.uid()::text)
  and exists (select 1 from public.community_group_members m
    where m.group_id::text = (storage.foldername(name))[1] and m.user_id = (select auth.uid()))
);

drop policy if exists "Users delete their group files" on storage.objects;
create policy "Users delete their group files" on storage.objects for delete to authenticated
using (bucket_id = 'community_group_files' and (storage.foldername(name))[2] = (select auth.uid()::text));
