-- Suivi des commandes (à exécuter une fois dans Supabase > SQL Editor)
-- Même principe que les fiches : contenu entièrement chiffré (iv + data).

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
