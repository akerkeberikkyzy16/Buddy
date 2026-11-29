DROP FUNCTION join_family(text);

create extension if not exists pgcrypto;

-- A user can belong to multiple families.
create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member'
    check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  unique (family_id, user_id)
);

alter table public.profiles
  add column if not exists avatar_url text;

-- Preserve existing family memberships.
insert into public.family_members (family_id, user_id, role)
select p.family_id, p.id, 'member'
from public.profiles p
where p.family_id is not null
on conflict (family_id, user_id) do nothing;

-- Membership checks are performed through SECURITY DEFINER functions.
create or replace function public.is_family_member(fid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_members fm
    where fm.family_id = fid
      and fm.user_id = auth.uid()
  );
$$;

create or replace function public.shares_family_with(other_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_members mine
    join public.family_members theirs
      on theirs.family_id = mine.family_id
    where mine.user_id = auth.uid()
      and theirs.user_id = other_user
  );
$$;

-- Update the active family without allowing non-members to switch to it.
create or replace function public.set_active_family(target_family uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if not public.is_family_member(target_family) then
    raise exception 'You are not a member of this family';
  end if;

  update public.profiles
  set family_id = target_family
  where id = auth.uid();
end;
$$;

-- Create a family and make its creator the owner.
create or replace function public.create_family(family_name text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  f public.families;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if trim(coalesce(family_name, '')) = '' then
    raise exception 'Family name is required';
  end if;

  insert into public.families(name)
  values (trim(family_name))
  returning * into f;

  insert into public.family_members(family_id, user_id, role)
  values (f.id, auth.uid(), 'owner');

  update public.profiles
  set family_id = f.id
  where id = auth.uid();

  return json_build_object(
    'id', f.id,
    'name', f.name,
    'code', f.invite_code,
    'role', 'owner'
  );
end;
$$;

-- Join a family without removing any existing memberships.
create or replace function public.join_family(invite_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  f public.families;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select *
  into f
  from public.families
  where families.invite_code = upper(trim(join_family.invite_code));

  if f.id is null then
    raise exception 'Invalid invite code';
  end if;

  insert into public.family_members(family_id, user_id, role)
  values (f.id, auth.uid(), 'member')
  on conflict (family_id, user_id) do nothing;

  update public.profiles
  set family_id = f.id
  where id = auth.uid();

  return json_build_object(
    'id', f.id,
    'name', f.name,
    'code', f.invite_code,
    'role', 'member'
  );
end;
$$;

grant execute on function public.is_family_member(uuid) to authenticated;
grant execute on function public.shares_family_with(uuid) to authenticated;
grant execute on function public.set_active_family(uuid) to authenticated;
grant execute on function public.create_family(text) to authenticated;
grant execute on function public.join_family(text) to authenticated;

-- Enable RLS.
alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.family_members enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- Remove previous policies so they can be replaced safely.
drop policy if exists "profile read self" on public.profiles;
drop policy if exists "profile select self and family" on public.profiles;
drop policy if exists "profile update self" on public.profiles;
drop policy if exists "family read members" on public.families;
drop policy if exists "family members read" on public.family_members;

drop policy if exists "transactions family read" on public.transactions;
drop policy if exists "transactions family insert" on public.transactions;
drop policy if exists "transactions family update" on public.transactions;
drop policy if exists "transactions family delete" on public.transactions;

drop policy if exists "budgets family read" on public.budgets;
drop policy if exists "budgets family insert" on public.budgets;
drop policy if exists "budgets family update" on public.budgets;
drop policy if exists "budgets family delete" on public.budgets;

-- Profiles: users can read their own profile and profiles of family members.
create policy "profile select self and family"
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or public.shares_family_with(id)
);

create policy "profile update self"
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

-- Families: only members can see a family.
create policy "family read members"
on public.families
for select
to authenticated
using (public.is_family_member(id));

-- Members: only members of the same family can see the member list.
create policy "family members read"
on public.family_members
for select
to authenticated
using (public.is_family_member(family_id));

-- Transactions.
create policy "transactions family read"
on public.transactions
for select
to authenticated
using (public.is_family_member(family_id));

create policy "transactions family insert"
on public.transactions
for insert
to authenticated
with check (
  public.is_family_member(family_id)
  and created_by = auth.uid()
);

create policy "transactions family update"
on public.transactions
for update
to authenticated
using (public.is_family_member(family_id))
with check (public.is_family_member(family_id));

create policy "transactions family delete"
on public.transactions
for delete
to authenticated
using (public.is_family_member(family_id));

-- Budgets.
create policy "budgets family read"
on public.budgets
for select
to authenticated
using (public.is_family_member(family_id));

create policy "budgets family insert"
on public.budgets
for insert
to authenticated
with check (public.is_family_member(family_id));

create policy "budgets family update"
on public.budgets
for update
to authenticated
using (public.is_family_member(family_id))
with check (public.is_family_member(family_id));

create policy "budgets family delete"
on public.budgets
for delete
to authenticated
using (public.is_family_member(family_id));

-- Create the public avatars bucket.
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists "Avatar images are publicly readable" on storage.objects;
drop policy if exists "Users can upload their own avatar" on storage.objects;
drop policy if exists "Users can update their own avatar" on storage.objects;
drop policy if exists "Users can delete their own avatar" on storage.objects;

create policy "Avatar images are publicly readable"
on storage.objects
for select
to public
using (bucket_id = 'avatars');

create policy "Users can upload their own avatar"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can update their own avatar"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can delete their own avatar"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);
