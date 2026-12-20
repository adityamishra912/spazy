# spaZy

A full-stack social platform built with Next.js, TypeScript, Tailwind CSS, GSAP, Spring Boot (Java 25, Maven), and Supabase PostgreSQL + Storage.

## Structure

- `frontend/` — responsive Next.js App Router application
- `backend/` — Spring Boot REST API
- `supabase/migrations/` — PostgreSQL schema
- `docs/` — architecture and API contracts

## Local setup

1. Apply `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor.
2. Configure `backend/.env.example` values in your shell/IDE, then run `cd backend && mvn spring-boot:run` (Java 25, Maven 3.9+).
3. Copy `frontend/.env.example` to `frontend/.env.local`, then run `cd frontend && npm install && npm run dev` (Node 22+).
4. Open http://localhost:3000. Backend health: http://localhost:8080/api/health.

## Security

Never commit secrets. Passwords must be BCrypt hashes; production sessions must use random opaque tokens in HTTP-only, Secure, SameSite cookies. Never expose Supabase service-role credentials in the browser. Review `docs/ARCHITECTURE.md` before production deployment.

## Status

This commit establishes the repo structure, landing/auth/dashboard UI foundations, Spring Boot service skeleton, and initial SQL schema. Authentication persistence, OAuth, feeds, search, media upload and social graph remain implementation milestones; placeholder availability endpoints do not query the database yet.
