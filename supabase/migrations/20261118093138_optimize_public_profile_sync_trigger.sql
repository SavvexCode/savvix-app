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

  if coalesce(new.preferences #>> '{community,publicVisibility}', 'true') = 'false' then
    if tg_op = 'INSERT' or coalesce(old.preferences #>> '{community,publicVisibility}', 'true') <> 'false' then
      update public.community_posts
        set username = 'Anonymous'
        where user_id = new.user_id and username <> 'Anonymous';
    end if;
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

drop trigger if exists sync_public_profile_directory_trigger on public.profiles;
create trigger sync_public_profile_directory_trigger
after insert or delete or update of username, display_name, avatar_url, photo_url, bio, country, city, preferences
on public.profiles
for each row execute function public.sync_public_profile_directory();
