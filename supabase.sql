create extension if not exists "pgcrypto";

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  title text not null check (char_length(title) > 0),
  is_completed boolean not null default false,
  created_at timestamp with time zone not null default timezone('utc', now())
);

alter table public.todos enable row level security;

create policy "Allow anonymous read/write for MVP"
on public.todos
for all
using (true)
with check (true);

create index if not exists todos_created_at_idx on public.todos (created_at desc);
create index if not exists todos_user_id_idx on public.todos (user_id);
