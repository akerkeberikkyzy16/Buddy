-- Run this entire file in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.families (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 invite_code text unique not null default upper(substr(encode(gen_random_bytes(8),'hex'),1,8)),
 created_at timestamptz not null default now()
);
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text,
 family_id uuid references public.families(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.transactions (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.families(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 title text not null,
 category text not null,
 type text not null check(type in ('income','expense')),
 amount numeric(14,2) not null check(amount > 0),
 date date not null default current_date,
 created_at timestamptz not null default now()
);
create table if not exists public.budgets (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.families(id) on delete cascade,
 category text not null,
 limit_amount numeric(14,2) not null check(limit_amount > 0),
 unique(family_id,category)
);
create or replace function public.is_family_member(fid uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.family_id=fid); $$;
alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
create policy "profile read self" on public.profiles for select to authenticated using(id=auth.uid());
create policy "family read members" on public.families for select to authenticated using(public.is_family_member(id));
create policy "transactions family read" on public.transactions for select to authenticated using(public.is_family_member(family_id));
create policy "transactions family insert" on public.transactions for insert to authenticated with check(public.is_family_member(family_id) and created_by=auth.uid());
create policy "transactions family update" on public.transactions for update to authenticated using(public.is_family_member(family_id)) with check(public.is_family_member(family_id));
create policy "transactions family delete" on public.transactions for delete to authenticated using(public.is_family_member(family_id));
create policy "budgets family read" on public.budgets for select to authenticated using(public.is_family_member(family_id));
create policy "budgets family insert" on public.budgets for insert to authenticated with check(public.is_family_member(family_id));
create policy "budgets family update" on public.budgets for update to authenticated using(public.is_family_member(family_id)) with check(public.is_family_member(family_id));
create policy "budgets family delete" on public.budgets for delete to authenticated using(public.is_family_member(family_id));
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$ begin insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','')); return new; end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
create or replace function public.create_family(family_name text)
returns json language plpgsql security definer set search_path=public
as $$ declare f public.families; begin
 if auth.uid() is null then raise exception 'Not authenticated'; end if;
 insert into public.families(name) values(family_name) returning * into f;
 insert into public.profiles(id,family_id) values(auth.uid(),f.id)
 on conflict(id) do update set family_id=excluded.family_id;
 return json_build_object('id',f.id,'name',f.name,'code',f.invite_code);
end; $$;
create or replace function public.join_family(invite_code text)
returns void language plpgsql security definer set search_path=public
as $$ declare f public.families; begin
 if auth.uid() is null then raise exception 'Not authenticated'; end if;
 select * into f from public.families where families.invite_code=upper(join_family.invite_code);
 if f.id is null then raise exception 'Invalid invite code'; end if;
 insert into public.profiles(id,family_id) values(auth.uid(),f.id)
 on conflict(id) do update set family_id=excluded.family_id;
end; $$;
grant execute on function public.create_family(text) to authenticated;
grant execute on function public.join_family(text) to authenticated;
