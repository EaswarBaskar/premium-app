# Inviterax

## Local setup

1. Create a Supabase project.
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` and set `SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and the server-only `SUPABASE_SECRET_KEY`.
4. In Supabase Authentication, enable Email provider. Hosts use `/login`; unauthenticated visitors are redirected there before `/dashboard` loads.
5. Run the current `supabase/schema.sql` after schema updates. It includes the tables and RPC functions for invitation storage, guest-list persistence, and shared API rate limits.
6. For production, set `NODE_ENV=production`, `NEXT_PUBLIC_APP_URL`, the Supabase URL and publishable key, `SUPABASE_SECRET_KEY`, and a strong `ADMIN_PASSCODE`. The app fails closed when the Supabase server key is missing; it does not use local demo storage in production.
7. If deploying behind a proxy other than Vercel, set `TRUST_PROXY_IP_HEADERS=true` only when that proxy overwrites client-IP headers. Rate limit keys are HMAC-hashed before they are stored.
8. Start the app:

```bash
npm install
npm run dev
```

The secret key is used only by Next.js route handlers. Never expose it as a `NEXT_PUBLIC_` variable or commit `.env.local`. Run the updated schema again if the existing `invitations` table does not yet have its `owner_id` column.
