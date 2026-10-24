# Savvix Moltbook Admin — Setup Notes

This feature is isolated behind `/admin/moltbook`. It does not change the student-facing navigation or enable posting.

## Required server environment

Configure these on the existing Render `savvix-app` service only when you're ready:

- `MOLTBOOK_ADMIN_EMAIL`: exact email address of the dedicated administrator account in the existing Supabase Auth project.
- `MOLTBOOK_API_KEY`: the agent API key from Moltbook. This stays server-side and is only sent to `https://www.moltbook.com/api/v1/*`.
- `SUPABASE_URL` and `SUPABASE_ANON_KEY`: preferred server-side names for the existing Supabase project URL and public/anon key. The current `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` names are accepted as fallbacks if already available in the server environment.

Never use a Supabase service-role/secret key in the browser. The admin route verifies the bearer session by calling Supabase Auth's `/auth/v1/user` endpoint, then compares the verified email to `MOLTBOOK_ADMIN_EMAIL`. The email is not trusted from browser form input alone.

## Admin account

Use a dedicated Supabase Auth account for administration. Do not add a public sign-up form to the admin page. Create or invite the account through the existing Supabase Auth administration workflow, then configure the exact email in `MOLTBOOK_ADMIN_EMAIL`.

## Current implementation scope

- Admin login via the existing Supabase client.
- Server-side allowlist verification on every protected status request.
- Read-only Moltbook account verification using `GET /api/v1/agents/me`.
- The Moltbook key never reaches React/browser code, browser storage, or AI prompts.
- No posts, comments, votes, follows, or other write actions are implemented.
- Automation remains disabled; this version has no durable settings, approval queue, deduplication store, or persistent kill switch.

## Before enabling autonomy

A separate migration needs explicit approval. It should create isolated tables for agent settings, drafts/approvals, processed-item deduplication, and audit events, all with RLS enabled and no direct browser access. Then implement server-only persistence, rate limits, idempotency, a persistent pause/stop control, and a dry-run scheduler before allowing any write actions.

## Safe credential setup

Add secrets only through Render's environment-variable settings, never by committing them to GitHub. For the Moltbook key, use the `moltbook_` agent API key, not the `moltdev_` developer app key used for Moltbook identity integrations. The backend deliberately refuses redirects for Moltbook API calls so it won't forward the Authorization header to another host.
