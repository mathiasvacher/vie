-- Contacts utiles et suivi médical (à exécuter une fois dans Supabase > SQL Editor)
-- Même principe que les fiches : contenu entièrement chiffré (iv + data).

create table if not exists public.contacts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  iv          text not null,
  data        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.health (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  iv          text not null,
  data        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists contacts_user_idx on public.contacts (user_id);
create index if not exists health_user_idx on public.health (user_id);

alter table public.contacts enable row level security;
alter table public.health   enable row level security;

drop policy if exists "contacts perso" on public.contacts;
create policy "contacts perso" on public.contacts
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "sante perso" on public.health;
create policy "sante perso" on public.health
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.contacts to authenticated;
grant select, insert, update, delete on public.health   to authenticated;
revoke all on public.contacts from anon;
revoke all on public.health   from anon;
