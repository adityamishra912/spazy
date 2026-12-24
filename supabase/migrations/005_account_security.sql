create table if not exists public.email_change_tokens (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.users(id) on delete cascade,
    new_email varchar(320) not null,
    token_hash char(64) not null unique,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null,
    used_at timestamptz,
    constraint email_change_token_expiry check (expires_at > created_at)
);

create index if not exists email_change_tokens_user_created_idx
    on public.email_change_tokens(user_id, created_at desc);

create index if not exists email_change_tokens_expiry_idx
    on public.email_change_tokens(expires_at)
    where used_at is null;
