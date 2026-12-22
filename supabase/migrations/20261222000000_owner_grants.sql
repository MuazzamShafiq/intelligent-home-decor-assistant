-- New Supabase projects can require explicit Data API grants. RLS limits these to the owner.
-- [Authentication] Table grants allow authenticated API calls. Row-level policies still limit which records an
-- owner can access.
grant select, insert, update, delete on public.projects to authenticated;
grant select, update, delete on public.comments to authenticated;
