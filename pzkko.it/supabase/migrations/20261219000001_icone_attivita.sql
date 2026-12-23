create table if not exists public.activity_icons (
  id text primary key check (id ~ '^[a-f0-9]{16}$'),
  data text not null,
  content_type text not null default 'image/png' check (content_type = 'image/png'),
  updated_at timestamptz not null default now()
);

alter table public.activity_icons enable row level security;
revoke all on table public.activity_icons from anon, authenticated;
grant select on table public.activity_icons to anon;

drop policy if exists "Public can read activity icons" on public.activity_icons;
create policy "Public can read activity icons"
  on public.activity_icons
  for select
  to anon
  using (content_type = 'image/png');
