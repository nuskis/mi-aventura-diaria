-- Esquema mínimo para una instancia local desechable y dos usuarios de prueba.
create table public.adventure_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.adventure_state enable row level security;
revoke all on public.adventure_state from public, anon, authenticated;
grant select, insert, update on public.adventure_state to authenticated;
create policy "Read own adventure" on public.adventure_state
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own adventure" on public.adventure_state
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own adventure" on public.adventure_state
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
