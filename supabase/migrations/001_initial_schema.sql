create extension if not exists pgcrypto;
create type public.auth_mode as enum ('EMAIL','GOOGLE');
create table public.users (
 id uuid primary key default gen_random_uuid(),
 name varchar(80) not null,
 username varchar(24) not null,
 email varchar(320) not null,
 password_hash text,
 auth_mode public.auth_mode not null default 'EMAIL',
 avatar_url text,
 bio varchar(280),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint users_username_format check (username ~ '^[a-zA-Z0-9_.]{3,24}$'),
 constraint users_email_lowercase check (email = lower(email)),
 constraint users_auth_credentials check ((auth_mode='EMAIL' and password_hash is not null) or (auth_mode='GOOGLE' and password_hash is null))
);
create unique index users_email_unique on public.users(lower(email));
create unique index users_username_unique on public.users(lower(username));
create table public.posts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.users(id) on delete cascade,
 content jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint posts_content_is_array check(jsonb_typeof(content)='array')
);
create index posts_created_at_idx on public.posts(created_at desc);
create index posts_user_created_at_idx on public.posts(user_id,created_at desc);
create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
create trigger users_set_updated_at before update on public.users for each row execute function public.set_updated_at();
create trigger posts_set_updated_at before update on public.posts for each row execute function public.set_updated_at();
-- Storage bucket and RLS policies are intentionally deferred until the public/private media policy is decided.
