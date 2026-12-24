# spaZy production deployment runbook

This runbook assumes a Next.js frontend, Spring Boot API, Supabase PostgreSQL/Storage, and an SMTP provider. Keep frontend and API deployments separate if that is how the project is hosted.

## 1. Supabase database

1. Take a database backup before applying schema changes.
2. In Supabase SQL Editor, apply migrations in order: `001_initial_schema.sql`, `002_auth_mode_varchar.sql`, `003_post_media_storage.sql`, `004_social_features.sql`, then `005_account_security.sql`. Use the actual migration filenames in `supabase/migrations/` and do not skip earlier migrations.
3. Confirm the expected tables exist: `users`, `posts`, `post_likes`, `post_comments`, `user_follows`, and `email_change_tokens`.
4. Use a PostgreSQL connection string with TLS enabled (`sslmode=require`). Use Supabase's session pooler if direct database connectivity is unavailable from the hosting provider.
5. Keep `SUPABASE_SERVICE_ROLE_KEY` only in the backend environment. Never expose it as a `NEXT_PUBLIC_*` variable.

## 2. Backend service

Build and run:

```bash
cd backend
mvn --batch-mode clean verify
java -jar target/spazy-api-0.1.0-SNAPSHOT.jar
```

Set these environment variables in the API host's secret/configuration panel:

| Variable | Production value |
|---|---|
| `DB_URL` | Supabase PostgreSQL JDBC URL with `sslmode=require` |
| `DB_USERNAME`, `DB_PASSWORD` | Database credentials |
| `FRONTEND_ORIGIN` | Exact deployed frontend origin, e.g. `https://your-app.vercel.app` |
| `FRONTEND_URL` | Exact frontend base URL, no trailing slash |
| `COOKIE_SECURE` | `true` |
| `SESSION_COOKIE_SAME_SITE` | `none` when frontend and API are cross-site; otherwise use the strictest compatible setting |
| `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT` | SMTP server and port |
| `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` | SMTP credentials or provider app password |
| `MAIL_FROM` | Verified sender address on your domain |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | OAuth web client credentials, if Google sign-in is enabled |
| `GOOGLE_REDIRECT_URI` | `https://YOUR_API_HOST/login/oauth2/code/google` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase project URL and server-only service-role key |
| `SUPABASE_STORAGE_BUCKET` | `spazy-posts` |

Prefer deploying the frontend and API on subdomains of the same custom registrable domain (for example, app.example.com and api.example.com); this avoids third-party-cookie restrictions in browsers. For a genuinely cross-site frontend/API deployment, cookies need `SameSite=None; Secure`. Browsers require HTTPS for this combination. CORS must contain the exact frontend origin and credentials must remain enabled. Do not use wildcard CORS origins with credentialed cookies.

Configure the hosting platform's health check to call `/api/health`. It checks PostgreSQL readiness. `/api/health/live` is a lightweight process liveness check.

## 3. Frontend

Set `NEXT_PUBLIC_API_BASE_URL` to the deployed API base URL (for example `https://api.your-domain.example`), then:

```bash
cd frontend
npm ci
npm run typecheck
npm run lint
npm run build
npm start
```

On Vercel, set the Root Directory to `frontend` and configure `NEXT_PUBLIC_API_BASE_URL` in the project's environment variables for Preview and Production separately. Redeploy after changing environment variables.

## 4. Google OAuth

In Google Cloud Console, register the exact callback URL:

`https://YOUR_API_HOST/login/oauth2/code/google`

Add the correct deployed frontend URL to the OAuth consent screen/authorized origins where required. Ensure the backend has the matching client ID and secret. Test both an existing Google user and the first-time username completion flow.

## 5. Email delivery

Verified email changes require working SMTP. Configure the SMTP variables before enabling the email change form in production. Verify sender-domain SPF/DKIM/DMARC with the mail provider. Test delivery to at least two external mailbox providers and confirm that expired and reused links are rejected.

## 6. Release checklist

- [ ] All migrations applied in order and a backup exists.
- [ ] Backend and frontend CI checks pass on the release commit.
- [ ] Production secrets are set in host secret stores, not committed files.
- [ ] API uses HTTPS; `COOKIE_SECURE=true`.
- [ ] `SESSION_COOKIE_SAME_SITE` matches the actual frontend/API site topology.
- [ ] CORS allows only the production frontend origin.
- [ ] Supabase database connection uses TLS.
- [ ] SMTP delivery and email verification link tested.
- [ ] Google OAuth callback tested if enabled.
- [ ] `/api/health` reports database UP.
- [ ] Signup, login, logout, post upload, feeds, search, profile edits, follow/like/comment and account security flows smoke-tested.
- [ ] Error monitoring, uptime alerts, database backups and a rollback procedure are configured.

## 7. Important MVP limitations

The current password-change endpoint invalidates the browser session that made the request. It does not yet revoke every other active session for the account. A self-service forgotten-password/reset flow, account deletion, abuse/rate-limit infrastructure, audit logging, and formal security review are not implemented by this milestone. Do not advertise those as supported security features until they exist and have been tested.
