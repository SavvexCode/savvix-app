create table if not exists public.community_post_likes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists community_post_likes_post_id_idx on public.community_post_likes(post_id);
alter table public.community_post_likes enable row level security;
drop policy if exists "Authenticated users can view post likes" on public.community_post_likes;
create policy "Authenticated users can view post likes" on public.community_post_likes for select to authenticated using (true);
drop policy if exists "Users can like posts as themselves" on public.community_post_likes;
create policy "Users can like posts as themselves" on public.community_post_likes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users can remove their own likes" on public.community_post_likes;
create policy "Users can remove their own likes" on public.community_post_likes for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.community_post_likes to authenticated;

drop function if exists public.get_community_posts();
drop function if exists private.get_community_posts();
create function private.get_community_posts()
returns table (
  id uuid, user_id uuid, username text, content text, media_url text,
  media_type text, created_at timestamptz, avatar text,
  like_count bigint, comment_count bigint, liked_by_me boolean
)
language sql
security definer
set search_path = public
as $function$
  select
    p.id,
    case when p.user_id = auth.uid() then p.user_id else null end,
    case when p.username = 'Anonymous' or pp.user_id is null then 'Anonymous'
      else coalesce(pp.username, 'Anonymous') end,
    p.content, p.media_url, p.media_type, p.created_at,
    case when p.username = 'Anonymous' or pp.user_id is null then null else pp.avatar_url end,
    (select count(*) from public.community_post_likes l where l.post_id = p.id),
    (select count(*) from public.community_post_comments c where c.post_id = p.id),
    exists(select 1 from public.community_post_likes l where l.post_id = p.id and l.user_id = auth.uid())
  from public.community_posts p
  left join public.public_profiles pp on pp.user_id = p.user_id
  where auth.uid() is not null
  order by p.created_at desc;
$function$;
revoke all on function private.get_community_posts() from public, anon;
grant execute on function private.get_community_posts() to authenticated;
create function public.get_community_posts()
returns table (
  id uuid, user_id uuid, username text, content text, media_url text,
  media_type text, created_at timestamptz, avatar text,
  like_count bigint, comment_count bigint, liked_by_me boolean
)
language sql security invoker
set search_path = public, private
as $function$ select * from private.get_community_posts(); $function$;
revoke all on function public.get_community_posts() from public, anon;
grant execute on function public.get_community_posts() to authenticated;
