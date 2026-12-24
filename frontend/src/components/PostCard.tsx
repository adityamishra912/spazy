"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, MessageCircle, Send } from "lucide-react";
import { apiFetch } from "@/lib/api";

export type FeedPost = {
  id: string;
  userId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string | null;
  content: Array<Record<string, unknown>>;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

type Comment = {
  id: string; body: string; createdAt: string;
  userId: string; name: string; username: string; avatarUrl: string | null;
};

function Avatar({ name, url, size = "h-10 w-10" }: { name: string; url: string | null; size?: string }) {
  return url
    ? <img src={url} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
    : <div className={`${size} grid shrink-0 place-items-center rounded-full bg-[#d9d1ff] font-black text-[#51458b]`}>{name.slice(0, 1).toUpperCase()}</div>;
}

export default function PostCard({ initialPost }: { initialPost: FeedPost }) {
  const [post, setPost] = useState(initialPost);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggleLike() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const result = await apiFetch<{ liked: boolean; likeCount: number }>(`/api/social/posts/${post.id}/like`, { method: "POST" });
      setPost(current => ({ ...current, likedByMe: result.liked, likeCount: result.likeCount }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your like.");
    } finally { setBusy(false); }
  }

  async function toggleComments() {
    const next = !commentsOpen;
    setCommentsOpen(next);
    setError("");
    if (next && !commentsLoaded) {
      try {
        const result = await apiFetch<Comment[]>(`/api/social/posts/${post.id}/comments`);
        setComments(result); setCommentsLoaded(true);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not load comments.");
      }
    }
  }

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = commentText.trim();
    if (!body || busy) return;
    setBusy(true); setError("");
    try {
      const created = await apiFetch<Comment>(`/api/social/posts/${post.id}/comments`, {
        method: "POST", body: JSON.stringify({ body }),
      });
      setComments(current => [...current, created]);
      setCommentsLoaded(true);
      setCommentText("");
      setPost(current => ({ ...current, commentCount: current.commentCount + 1 }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add your comment.");
    } finally { setBusy(false); }
  }

  return (
    <article className="overflow-hidden rounded-3xl border border-black/5 bg-white">
      <div className="flex items-center gap-3 px-5 pt-5">
        <Link href={`/u/${encodeURIComponent(post.authorUsername)}`}><Avatar name={post.authorName} url={post.authorAvatarUrl}/></Link>
        <div className="min-w-0 flex-1">
          <Link href={`/u/${encodeURIComponent(post.authorUsername)}`} className="block truncate text-sm font-bold hover:text-[#ff6848]">{post.authorName}</Link>
          <p className="text-xs text-[#99938d]">@{post.authorUsername} · {new Date(post.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</p>
        </div>
      </div>

      <div className="space-y-4 px-5 py-5">
        {post.content.map((block, index) => {
          if (block.type === "text") return <p key={index} className="whitespace-pre-wrap break-words text-sm leading-7">{String(block.text ?? "")}</p>;
          if (block.type === "code") return (
            <div key={index} className="overflow-hidden rounded-2xl bg-[#191919]">
              <div className="border-b border-white/10 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-white/50">{String(block.language ?? "text")}</div>
              <pre className="overflow-x-auto p-4 text-xs leading-6 text-[#e9e7e2]"><code>{String(block.code ?? "")}</code></pre>
            </div>
          );
          if (block.type === "image") return <img key={index} src={String(block.url ?? "")} alt={String(block.alt ?? "Post image")} loading="lazy" className="max-h-[38rem] w-full rounded-2xl bg-[#f4f0e9] object-contain"/>;
          return null;
        })}
      </div>

      <div className="flex items-center gap-5 border-t border-black/5 px-5 py-3">
        <button type="button" onClick={toggleLike} disabled={busy} aria-pressed={post.likedByMe} className={`inline-flex items-center gap-2 text-sm font-semibold ${post.likedByMe ? "text-[#e34d63]" : "text-[#77736f] hover:text-[#e34d63]"}`}>
          <Heart size={19} fill={post.likedByMe ? "currentColor" : "none"}/>{post.likeCount}
        </button>
        <button type="button" onClick={toggleComments} className="inline-flex items-center gap-2 text-sm font-semibold text-[#77736f] hover:text-[#171717]">
          <MessageCircle size={19}/>{post.commentCount} <span className="hidden sm:inline">Comments</span>
        </button>
      </div>

      {error && <p role="alert" className="px-5 pb-3 text-xs text-red-600">{error}</p>}
      {commentsOpen && (
        <section className="border-t border-black/5 bg-[#fdfcf9] px-5 py-4">
          <div className="space-y-4">
            {comments.map(comment => (
              <div key={comment.id} className="flex gap-3">
                <Link href={`/u/${encodeURIComponent(comment.username)}`}><Avatar name={comment.name} url={comment.avatarUrl} size="h-8 w-8"/></Link>
                <div className="min-w-0 flex-1 rounded-2xl bg-white px-3 py-2">
                  <Link href={`/u/${encodeURIComponent(comment.username)}`} className="text-xs font-bold">{comment.name} <span className="font-normal text-[#99938d]">@{comment.username}</span></Link>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm">{comment.body}</p>
                </div>
              </div>
            ))}
            {commentsLoaded && comments.length === 0 && <p className="text-xs text-[#99938d]">No comments yet. Start the conversation.</p>}
          </div>
          <form onSubmit={submitComment} className="mt-4 flex gap-2">
            <input value={commentText} onChange={event => setCommentText(event.target.value)} maxLength={2000} placeholder="Write a comment…" className="min-w-0 flex-1 rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#ff6848]"/>
            <button type="submit" disabled={!commentText.trim() || busy} aria-label="Send comment" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#171717] text-white disabled:opacity-40"><Send size={16}/></button>
          </form>
        </section>
      )}
    </article>
  );
}
