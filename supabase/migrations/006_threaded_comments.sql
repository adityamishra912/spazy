-- Threaded comments: replies attach to a top-level comment on the same post.
alter table public.post_comments
    add column if not exists parent_comment_id uuid
    references public.post_comments(id) on delete cascade;

create index if not exists post_comments_parent_created_idx
    on public.post_comments(parent_comment_id, created_at asc)
    where parent_comment_id is not null;
