-- Ajout des anniversaires (à exécuter une fois dans Supabase > SQL Editor)
-- Même principe que les fiches : contenu entièrement chiffré (iv + data).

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
