-- spaZy post media. The backend uploads with the service-role key; never expose it in the browser.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('spazy-posts', 'spazy-posts', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Public reads use Supabase's public object endpoint. No client upload policy is needed:
-- uploads are accepted only by the authenticated Spring Boot API using its service-role credential.