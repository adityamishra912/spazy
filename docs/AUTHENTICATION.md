# Authentication setup
Implemented: POST /api/check/email, POST /api/check/username, POST /api/auth/signup, POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me, GET /api/auth/google/pending, POST /api/auth/google/complete and GET /oauth2/authorization/google.
## Setup
1. For a fresh Supabase database run supabase/migrations/001_initial_schema.sql. If the old enum-based 001 migration has already been applied, run 002_auth_mode_varchar.sql instead.
2. Set DB_URL, DB_USERNAME and DB_PASSWORD from your Supabase PostgreSQL connection details in backend environment variables.
3. Create a Google OAuth Web client in Google Cloud Console. Add http://localhost:8080/login/oauth2/code/google as an authorized redirect URI; set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.
4. Run backend using Java 25 and Maven. Set NEXT_PUBLIC_API_BASE_URL=http://localhost:8080 in frontend/.env.local and run Next.js.
5. Production: use HTTPS, COOKIE_SECURE=true, exact FRONTEND_ORIGIN/FRONTEND_URL, and configure the production callback URL in Google Cloud Console. For cross-site frontend/API hosting use SESSION_COOKIE_SAME_SITE=none with COOKIE_SECURE=true.
## Security limitations before public launch
CSRF is currently disabled for the JSON API and must be enabled with a CSRF token strategy before production. Servlet-container sessions are in-memory and disappear on restart; use Spring Session with a shared store before scaling. Add rate limiting, email verification, password reset and account recovery before public launch. Never commit credentials.