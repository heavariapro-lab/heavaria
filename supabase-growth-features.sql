-- HEAVARIA — extension des fiches d'œuvres et newsletter
-- À exécuter une seule fois dans Supabase > SQL Editor.
alter table public.artworks add column if not exists dimensions text not null default '';
grant select on public.artworks to anon, authenticated;

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists newsletter_subscribers_email_unique
  on public.newsletter_subscribers (lower(email));
alter table public.newsletter_subscribers enable row level security;
drop policy if exists "Anyone can subscribe to newsletter" on public.newsletter_subscribers;
create policy "Anyone can subscribe to newsletter"
  on public.newsletter_subscribers for insert to anon, authenticated
  with check (length(trim(email)) between 5 and 254 and email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$');
drop policy if exists "Owner reads newsletter subscribers" on public.newsletter_subscribers;
create policy "Owner reads newsletter subscribers"
  on public.newsletter_subscribers for select to authenticated
  using ((auth.jwt()->>'email')='inesrochdy6@gmail.com');
drop policy if exists "Owner deletes newsletter subscribers" on public.newsletter_subscribers;
create policy "Owner deletes newsletter subscribers"
  on public.newsletter_subscribers for delete to authenticated
  using ((auth.jwt()->>'email')='inesrochdy6@gmail.com');
grant insert on public.newsletter_subscribers to anon, authenticated;
grant select, delete on public.newsletter_subscribers to authenticated;
