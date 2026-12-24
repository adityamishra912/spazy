-- Social interactions and feed relationships.
create table if not exists public.post_likes (
    post_id uuid not null references public.posts(id) on delete cascade,
    user_id uuid not null references public.users(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (post_id, user_id)
);
create index if not exists post_likes_user_idx on public.post_likes(user_id, created_at desc);

create table if not exists public.post_comments (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null references public.posts(id) on delete cascade,
    user_id uuid not null references public.users(id) on delete cascade,
    body varchar(2000) not null,
    created_at timestamptz not null default now(),
    constraint post_comments_body_nonempty check (length(trim(body)) > 0)
);
create index if not exists post_comments_post_created_idx on public.post_comments(post_id, created_at asc);

create table if not exists public.user_follows (
    follower_id uuid not null references public.users(id) on delete cascade,
    following_id uuid not null references public.users(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (follower_id, following_id),
    constraint user_follows_no_self check (follower_id <> following_id)
);
create index if not exists user_follows_following_idx on public.user_follows(following_id, created_at desc);
