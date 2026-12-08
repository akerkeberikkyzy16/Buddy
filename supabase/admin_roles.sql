begin;
create or replace function public.family_role(fid uuid) returns text language sql stable security definer set search_path = public as $$ select role from public.family_members where family_id=fid and user_id=auth.uid() $$;
revoke all on function public.family_role(uuid) from public;
grant execute on function public.family_role(uuid) to authenticated;
-- Restrictive policies also constrain any existing permissive policies.
create policy admin_tx_update on public.transactions as restrictive for update to authenticated using (public.family_role(family_id) in ('owner','admin')) with check (public.family_role(family_id) in ('owner','admin'));
create policy admin_tx_delete on public.transactions as restrictive for delete to authenticated using (public.family_role(family_id) in ('owner','admin'));
create policy admin_budget_insert on public.budgets as restrictive for insert to authenticated with check (public.family_role(family_id) in ('owner','admin'));
create policy admin_budget_update on public.budgets as restrictive for update to authenticated using (public.family_role(family_id) in ('owner','admin')) with check (public.family_role(family_id) in ('owner','admin'));
create policy admin_budget_delete on public.budgets as restrictive for delete to authenticated using (public.family_role(family_id) in ('owner','admin'));
revoke insert, update, delete on public.family_members from anon, authenticated;
create or replace function public.admin_set_member_role(fid uuid,target uuid,new_role text) returns void language plpgsql security definer set search_path=public as $$ begin
 if public.family_role(fid) is distinct from 'owner' or new_role is null or new_role not in ('admin','member') then raise exception 'Access denied'; end if;
 update public.family_members set role=new_role where family_id=fid and user_id=target and role<>'owner';
 if not found then raise exception 'Member not found or protected'; end if;
end $$;
create or replace function public.admin_remove_member(fid uuid,target uuid) returns void language plpgsql security definer set search_path=public as $$ declare actor text; begin
 actor:=public.family_role(fid);
 if actor is null or actor not in ('owner','admin') then raise exception 'Access denied'; end if;
 delete from public.family_members where family_id=fid and user_id=target and role<>'owner' and (actor='owner' or role='member');
 if not found then raise exception 'Member not found or protected'; end if;
 update public.profiles set family_id=null where id=target and family_id=fid;
end $$;
revoke all on function public.admin_set_member_role(uuid,uuid,text), public.admin_remove_member(uuid,uuid) from public;
grant execute on function public.admin_set_member_role(uuid,uuid,text), public.admin_remove_member(uuid,uuid) to authenticated;
commit;
