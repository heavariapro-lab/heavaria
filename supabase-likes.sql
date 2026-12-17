-- HEAVARIA : table des likes des œuvres
-- À exécuter une seule fois dans Supabase > SQL Editor > New query.
create table if not exists public.artwork_likes (
  id uuid primary key default gen_random_uuid(),
  artwork_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint artwork_likes_one_per_user unique (artwork_id, user_id)
);
alter table public.artwork_likes enable row level security;
drop policy if exists "Likes are publicly readable" on public.artwork_likes;
create policy "Likes are publicly readable"
  on public.artwork_likes for select
  using (true);
drop policy if exists "Users can add their own likes" on public.artwork_likes;
create policy "Users can add their own likes"
  on public.artwork_likes for insert to authenticated
  with check (auth.uid() = user_id);
drop policy if exists "Users can remove their own likes" on public.artwork_likes;
create policy "Users can remove their own likes"
  on public.artwork_likes for delete to authenticated
  using (auth.uid() = user_id);
grant select on public.artwork_likes to anon, authenticated;
grant insert, delete on public.artwork_likes to authenticated;
