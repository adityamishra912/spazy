-- Apply only if the original 001 migration was already run with auth_mode as a PostgreSQL enum.
alter table public.users alter column auth_mode drop default;
alter table public.users alter column auth_mode type varchar(16) using auth_mode::text;
alter table public.users alter column auth_mode set default 'EMAIL';
alter table public.users add constraint users_auth_mode_check check(auth_mode in ('EMAIL','GOOGLE'));
drop type if exists public.auth_mode;