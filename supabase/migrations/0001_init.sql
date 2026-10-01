-- Hours — billable hours logger. Single-user-per-account schema.
-- Run in Supabase SQL editor, or `supabase db push` with the CLI.

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  monthly_limit numeric(7, 2) check (monthly_limit > 0),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  name text not null,
  rate numeric(10, 2) check (rate >= 0),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  date date not null,
  hours numeric(5, 2) not null check (hours > 0),
  note text,
  created_at timestamptz not null default now()
);

create index clients_user_idx on public.clients (user_id);
create index projects_user_idx on public.projects (user_id);
create index projects_client_idx on public.projects (client_id);
create index entries_user_date_idx on public.entries (user_id, date desc);
create index entries_project_idx on public.entries (project_id);

alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.entries enable row level security;

create policy "own clients" on public.clients
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own projects" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own entries" on public.entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
