create table if not exists public.activity_state (
  id text primary key check (id = 'current'),
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.activity_state enable row level security;
revoke all on table public.activity_state from anon, authenticated;
grant select on table public.activity_state to anon;

drop policy if exists "Public can read the current activity snapshot" on public.activity_state;
create policy "Public can read the current activity snapshot"
  on public.activity_state
  for select
  to anon
  using (id = 'current');

alter publication supabase_realtime add table public.activity_state;
