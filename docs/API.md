# spaZy API

## Authentication
- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/auth/me`, `GET /api/auth/csrf`
- `GET /api/check/email?email=...`, `GET /api/check/username?username=...`
- Google OAuth completion: `GET /api/auth/google/pending`, `POST /api/auth/google/complete`

## Profiles
- `GET /api/users/me`, `PATCH /api/users/me`
- `GET /api/profiles/{username}` — public profile without email.

## Posts
- `POST /api/posts/media` — authenticated multipart upload; form field `file`; JPG, PNG, WEBP and GIF, max 5 MB. Returns a public Supabase Storage URL.
- `POST /api/posts` — authenticated create; accepts ordered content blocks (max 20):
  - Text: `{"type":"text","text":"..."}`
  - Code: `{"type":"code","language":"java","code":"..."}`
  - Image: `{"type":"image","url":"uploaded storage URL","alt":"..."}`

Run `supabase/migrations/003_post_media_storage.sql` in the Supabase SQL editor. Configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the backend environment. Keep the service-role key server-side only.