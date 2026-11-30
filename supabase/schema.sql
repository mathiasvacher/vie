-- ============================================================
--  vie.mathiasvacher.fr — schéma Supabase
--  À coller dans Supabase > SQL Editor > New query > Run
--
--  Principe : le serveur ne stocke QUE des données chiffrées.
--  Tout (titre, rubrique, notes, noms de fichiers, fichiers)
--  est chiffré dans le navigateur avec ta phrase secrète.
-- ============================================================

-- Profil du coffre : sel + valeur de contrôle de la phrase secrète
create table if not exists public.vault_profile (
  user_id     uuid primary key default auth.uid() references auth.users on delete cascade,
  salt        text not null,
  iterations  int  not null,
  check_iv    text not null,
  check_data  text not null,
  created_at  timestamptz not null default now()
);

-- Fiches : contenu entièrement chiffré (iv + data)
create table if not exists public.entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  iv          text not null,
  data        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists entries_user_idx on public.entries (user_id);

-- ---------- Sécurité : chaque utilisateur ne voit que ses lignes ----------
alter table public.vault_profile enable row level security;
alter table public.entries       enable row level security;

drop policy if exists "profil perso" on public.vault_profile;
create policy "profil perso" on public.vault_profile
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "fiches perso" on public.entries;
create policy "fiches perso" on public.entries
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.vault_profile to authenticated;
grant select, insert, update, delete on public.entries       to authenticated;
revoke all on public.vault_profile from anon;
revoke all on public.entries       from anon;

-- ---------- Abonnements (chiffrés) ----------
create table if not exists public.subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  iv          text not null,
  data        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists subscriptions_user_idx on public.subscriptions (user_id);

alter table public.subscriptions enable row level security;

drop policy if exists "abonnements perso" on public.subscriptions;
create policy "abonnements perso" on public.subscriptions
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.subscriptions to authenticated;
revoke all on public.subscriptions from anon;

-- ---------- Anniversaires (chiffrés) ----------
create table if not exists public.birthdays (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  iv          text not null,
  data        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists birthdays_user_idx on public.birthdays (user_id);

alter table public.birthdays enable row level security;

drop policy if exists "anniversaires perso" on public.birthdays;
create policy "anniversaires perso" on public.birthdays
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.birthdays to authenticated;
revoke all on public.birthdays from anon;

-- ---------- Contacts et suivi médical (chiffrés) ----------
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

-- ---------- Commandes (chiffrées) ----------
create table if not exists public.orders (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  iv          text not null,
  data        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists orders_user_idx on public.orders (user_id);

alter table public.orders enable row level security;

drop policy if exists "commandes perso" on public.orders;
create policy "commandes perso" on public.orders
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.orders to authenticated;
revoke all on public.orders from anon;

-- ---------- Finances (chiffrées) ----------
create table if not exists public.finances (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  iv          text not null,
  data        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists finances_user_idx on public.finances (user_id);

alter table public.finances enable row level security;

drop policy if exists "finances perso" on public.finances;
create policy "finances perso" on public.finances
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.finances to authenticated;
revoke all on public.finances from anon;

-- ---------- Stockage des fichiers (privé, chiffrés) ----------
insert into storage.buckets (id, name, public)
values ('vault', 'vault', false)
on conflict (id) do nothing;

drop policy if exists "vault lecture" on storage.objects;
create policy "vault lecture" on storage.objects
  for select to authenticated
  using (bucket_id = 'vault' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "vault ajout" on storage.objects;
create policy "vault ajout" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'vault' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "vault suppression" on storage.objects;
create policy "vault suppression" on storage.objects
  for delete to authenticated
  using (bucket_id = 'vault' and (storage.foldername(name))[1] = auth.uid()::text);
