drop function if exists public.get_community_posts();
create function public.get_community_posts()
returns table (
  id uuid,
  user_id uuid,
  username text,
  content text,
  media_url text,
  media_type text,
  created_at timestamptz,
  avatar text
)
language sql
security definer
set search_path = public
as $function$
  select
    p.id,
    case when p.user_id = auth.uid() then p.user_id else null end as user_id,
    case
      when p.username = 'Anonymous' or pp.user_id is null then 'Anonymous'
      else coalesce(pp.username, 'Anonymous')
    end as username,
    p.content,
    p.media_url,
    p.media_type,
    p.created_at,
    case
      when p.username = 'Anonymous' or pp.user_id is null then null
      else pp.avatar_url
    end as avatar
  from public.community_posts p
  left join public.public_profiles pp on pp.user_id = p.user_id
  where auth.uid() is not null
  order by p.created_at desc;
$function$;

revoke all on function public.get_community_posts() from public;
grant execute on function public.get_community_posts() to authenticated;

-- The browser can only read the non-identifying fields needed for insert/delete responses.
revoke select on table public.community_posts from anon, authenticated;
revoke select on table public.community_posts from public;
grant select (id, created_at) on table public.community_posts to authenticated;
