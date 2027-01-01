-- Run this only after `schema.sql`, the `security` Edge Function, and the
-- updated frontend have been deployed successfully. It removes direct browser
-- Data API access so App Lock is enforced at the Edge Function boundary.

revoke all on table public.app_data from authenticated;
revoke all on table public.friends from authenticated;
revoke all on table public.security_events from authenticated;
-- user_preferences is unused by the client and duplicates lock settings;
-- remove its direct access too so it cannot become a divergent source.
revoke all on table public.user_preferences from authenticated;

-- Leave RLS enabled and policies in place as defense in depth. The service
-- role used exclusively inside the Edge Function bypasses these grants.

-- Verify afterwards (expected: no rows):
--   select grantee, table_name, privilege_type
--   from information_schema.role_table_grants
--   where table_schema = 'public'
--     and table_name in ('app_data', 'friends', 'security_events',
--                        'user_preferences')
--     and grantee = 'authenticated';
