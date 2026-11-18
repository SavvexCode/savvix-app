alter table public.profiles
  add column if not exists preferences jsonb not null default '{}'::jsonb;

create or replace function public.sync_public_profile_directory()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if tg_op = 'DELETE' then
    delete from public.public_profiles where user_id = old.user_id;
    return old;
  end if;

  -- A private profile is removed from the community directory.
  if coalesce(new.preferences #>> '{community,publicVisibility}', 'true') = 'false' then
    delete from public.public_profiles where user_id = new.user_id;
    return new;
  end if;

  insert into public.public_profiles
    (user_id, username, display_name, avatar_url, photo_url, bio, country, city, created_at)
  values
    (new.user_id, new.username, new.display_name, new.avatar_url, new.photo_url,
     new.bio, new.country, new.city, new.created_at)
  on conflict (user_id) do update set
    username = excluded.username,
    display_name = excluded.display_name,
    avatar_url = excluded.avatar_url,
    photo_url = excluded.photo_url,
    bio = excluded.bio,
    country = excluded.country,
    city = excluded.city;

  return new;
end;
$function$;

-- Users may remove their own synced AI chat history.
drop policy if exists "Users delete their own AI chat messages" on public.ai_chat_messages;
create policy "Users delete their own AI chat messages"
  on public.ai_chat_messages for delete to authenticated
  using ((select auth.uid()) = user_id);
