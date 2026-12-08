begin;
revoke truncate, trigger, references on public.profiles, public.families, public.family_members, public.transactions, public.budgets from anon, authenticated;
revoke all privileges on public.profiles, public.families, public.family_members, public.transactions, public.budgets from anon;
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;
commit;