create table if not exists public.events (
  id bigint generated always as identity primary key,
  title text not null,
  event_date date not null,
  event_time text default '19:00',
  location text default 'Lindenplatz',
  note text default ''
);
alter table public.events enable row level security;
create policy "Kalender lesbar" on public.events for select using (auth.role() = 'authenticated');
create policy "Vorstand verwaltet Kalender" on public.events for all using (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'vorstand')
);
grant all on table public.events to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;
