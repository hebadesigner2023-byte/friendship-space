-- Run this once in Supabase SQL Editor after the core schema from the previous step.
-- Adds the two content tables used by the converted website.

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 70),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  text text not null,
  done boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  done_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.notes enable row level security;
alter table public.challenges enable row level security;

drop policy if exists "Members can read notes" on public.notes;
create policy "Members can read notes" on public.notes for select to authenticated
using (public.is_friendship_member(space_id));
drop policy if exists "Members can add notes" on public.notes;
create policy "Members can add notes" on public.notes for insert to authenticated
with check (sender_id = (select auth.uid()) and public.is_friendship_member(space_id));
drop policy if exists "Authors or owner can delete notes" on public.notes;
create policy "Authors or owner can delete notes" on public.notes for delete to authenticated
using (sender_id = (select auth.uid()) or public.is_friendship_owner(space_id));

drop policy if exists "Members can read challenges" on public.challenges;
create policy "Members can read challenges" on public.challenges for select to authenticated
using (public.is_friendship_member(space_id));
drop policy if exists "Members can add challenges" on public.challenges;
create policy "Members can add challenges" on public.challenges for insert to authenticated
with check (public.is_friendship_member(space_id) and (created_by is null or created_by = (select auth.uid())));
drop policy if exists "Members can update challenges" on public.challenges;
create policy "Members can update challenges" on public.challenges for update to authenticated
using (public.is_friendship_member(space_id))
with check (public.is_friendship_member(space_id));
drop policy if exists "Owner can delete challenges" on public.challenges;
create policy "Owner can delete challenges" on public.challenges for delete to authenticated
using (public.is_friendship_owner(space_id));

-- Enable realtime for the content tables.
do $$ begin alter publication supabase_realtime add table public.photos; exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.messages; exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.notes; exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.challenges; exception when duplicate_object then null; when undefined_object then null; end $$;
