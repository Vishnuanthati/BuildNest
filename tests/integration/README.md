# Live permission tests

These tests are destructive only to their own fixture data and must use a disposable Supabase test project. They create temporary users and records. Do not use production.

1. Apply both numbered migrations.
2. Set `RUN_LIVE_SECURITY_TESTS=1`, `SUPABASE_TEST_URL`, `SUPABASE_TEST_ANON_KEY`, and `SUPABASE_TEST_SERVICE_ROLE_KEY` in the test process environment. Never put the service-role key in `.env.local` or any `NEXT_PUBLIC_` variable.
3. Run `npm.cmd test -- tests/integration/security.test.ts`.
4. The test signs in real temporary accounts, checks pending and cross-property access, confirms sharing boundaries, revokes an assignment and reuses the existing session for the next request. Cleanup is attempted in `finally`. Use Supabase project deletion to remove the disposable test project if cleanup fails.

Expected cases include: a pending seller cannot publish; one seller cannot update another property; an active seller can respond to an assigned visit; no seller can read an unshared private project; a private survey is inaccessible to other users; and revocation denies access on the very next query without requiring a token refresh.

Skipped is not passed. The local demo role switch is not a security test.
