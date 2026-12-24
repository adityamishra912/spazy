# spaZy

A full-stack social platform built with Next.js, TypeScript, Tailwind CSS, GSAP, Spring Boot (Java 25, Maven), and Supabase PostgreSQL + Storage.

## Repository structure

- `frontend/` — responsive Next.js App Router application
- `backend/` — Spring Boot REST API
- `supabase/migrations/` — ordered PostgreSQL migrations
- `docs/` — architecture, API contracts and deployment runbook
- `.github/workflows/ci.yml` — backend and frontend CI checks

## Local development

1. Apply Supabase migrations `001_initial_schema.sql` through `005_account_security.sql` in order in the Supabase SQL Editor.
2. Configure backend environment variables using `backend/.env.example`. Keep all credentials server-side.
3. Run the API with Java 25 and Maven 3.9+:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
4. Copy `frontend/.env.example` to `frontend/.env.local`, then run:
   ```bash
   cd frontend
   npm ci
   npm run dev
   ```
5. Open http://localhost:3000. API liveness: http://localhost:8080/api/health/live. API/database readiness: http://localhost:8080/api/health.

## Account security

- Email changes require the current password and a one-time verification link sent to the new address.
- Verification links expire after 30 minutes; requests are limited to three per account per hour.
- Email/password accounts can change their password after confirming the current password.
- Passwords are BCrypt-hashed; the current session is invalidated after a password or email change.
- Google accounts manage their email and password with Google.
- Session cookies are HTTP-only. Configure Secure and SameSite for the deployed frontend/API topology.

## CI

GitHub Actions runs:

- Backend: `mvn --batch-mode --no-transfer-progress clean verify` on Java 25.
- Frontend: `npm ci`, `npm run typecheck`, `npm run lint`, and `npm run build` on Node 22.

## Deployment

Follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) before deploying. Production requires HTTPS, exact CORS origins, secure cross-site cookies when frontend and API are on different sites, Supabase SSL, SMTP credentials, and OAuth redirect URLs that match the deployed API.

## Current limitations before a public launch

This is an MVP hardening baseline, not a security audit. There is no self-service forgotten-password/reset flow, account deletion flow, or global revocation of every active session on password change. Add edge/API rate limiting for login, signup and sensitive endpoints, monitoring/alerting, backups and a privacy/terms/support process before opening the service publicly.
