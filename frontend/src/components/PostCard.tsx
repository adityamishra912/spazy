"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, MessageCircle, Send, Reply, LoaderCircle, ChevronDown, ChevronUp } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PeopleModal from "@/components/PeopleModal";

export type FeedPost = {
  id: string; userId: string; authorName: string; authorUsername: string;
  authorAvatarUrl: string | null; content: Array<Record<string, unknown>>;
  createdAt: string; likeCount: number; commentCount: number; likedByMe: boolean;
};

type Comment = {
  id: string; body: string; createdAt: string; userId: string;
  name: string; username: string; avatarUrl: string | null;
  parentId: string | null; replyCount: number;
};

function Avatar({ name, url, size = "h-10 w-10" }: { name: string; url: string | null; size?: string }) {
  return url ? <img src={url} alt="" className={`${size} shrink-0 rounded-full object-cover`}/> :
    <div className={`${size} grid shrink-0 place-items-center rounded-full bg-[#d9d1ff] font-black text-[#51458b]`}>{name.slice(0,1).toUpperCase()}</div>;
}

function CommentThread({ comment, postId, onReplyAdded }: {
  comment: Comment; postId: string; onReplyAdded: (parentId: string) => void;
}) {
  const [replies, setReplies] = useState<Comment[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(comment.replyCount > 0);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [error, setError] = useState("");

  async function loadReplies(nextPage = 0) {
    setLoading(true); setError("");
    try {
      const result = await apiFetch<Comment[]>(`/api/social/posts/${postId}/comments/${comment.id}/replies?page=${nextPage}&size=10`);
      setReplies(current => nextPage === 0 ? result : [...current, ...result]);
      setPage(nextPage); setHasMore(result.length === 10);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load replies."); }
    finally { setLoading(false); }
  }

  async function sendReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = replyText.trim();
    if (!body || replying) return;
    setReplying(true); setError("");
    try {
      const created = await apiFetch<Comment>(`/api/social/posts/${postId}/comments`, {
        method: "POST", body: JSON.stringify({ body, parentCommentId: comment.id }),
      });
      setReplies(current => [...current, created]);
      setReplyText(""); setOpen(true); onReplyAdded(comment.id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not send reply."); }
    finally { setReplying(false); }
  }

  return (
    <div className="min-w-0">
      <div className="flex gap-3">
        <Link href={`/u/${encodeURIComponent(comment.username)}`}><Avatar name={comment.name} url={comment.avatarUrl} size="h-8 w-8"/></Link>
        <div className="min-w-0 flex-1 rounded-2xl bg-white px-3 py-2">
          <Link href={`/u/${encodeURIComponent(comment.username)}`} className="text-xs font-bold">{comment.name} <span className="font-normal text-[#99938d]">@{comment.username}</span></Link>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{comment.body}</p>
          <div className="mt-2 flex items-center gap-4">
            <button onClick={() => { const next = !open; setOpen(next); if (next && replies.length === 0 && comment.replyCount > 0) void loadReplies(0); }} className="inline-flex items-center gap-1 text-[11px] font-bold text-[#77736f]"><Reply size={13}/> Reply</button>
            {comment.replyCount > 0 && <button onClick={() => { const next = !open; setOpen(next); if (next && replies.length === 0) void loadReplies(0); }} className="inline-flex items-center gap-1 text-[11px] font-bold text-[#ff6848]">{open ? <ChevronUp size={13}/> : <ChevronDown size={13}/>} {comment.replyCount} {comment.replyCount === 1 ? "reply" : "replies"}</button>}
          </div>
        </div>
      </div>
      {open && <div className="ml-10 mt-3 border-l-2 border-[#eee9e1] pl-3">
        <div className="space-y-3">
          {replies.map(reply => <div key={reply.id} className="flex gap-2">
            <Link href={`/u/${encodeURIComponent(reply.username)}`}><Avatar name={reply.name} url={reply.avatarUrl} size="h-7 w-7"/></Link>
            <div className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2">
              <Link href={`/u/${encodeURIComponent(reply.username)}`} className="text-xs font-bold">{reply.name} <span className="font-normal text-[#99938d]">@{reply.username}</span></Link>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm">{reply.body}</p>
            </div>
          </div>)}
        </div>
        {loading && <p className="py-2 text-xs text-[#99938d]"><LoaderCircle size={13} className="inline animate-spin"/> Loading replies…</p>}
        {hasMore && !loading && replies.length > 0 && <button onClick={() => void loadReplies(page+1)} className="mt-2 text-xs font-bold text-[#ff6848]">Load more replies</button>}
        <form onSubmit={sendReply} className="mt-3 flex gap-2">
          <input value={replyText} onChange={event => setReplyText(event.target.value)} maxLength={2000} placeholder="Write a reply…" className="min-w-0 flex-1 rounded-full border border-black/10 bg-white px-3 py-2 text-xs outline-none focus:border-[#ff6848]"/>
          <button type="submit" disabled={!replyText.trim() || replying} className="rounded-full bg-[#171717] px-3 text-xs font-bold text-white disabled:opacity-40">{replying ? "…" : "Reply"}</button>
        </form>
        {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
      </div>}
    </div>
  );
}

export default function PostCard({ initialPost, compact = true }: { initialPost: FeedPost; compact?: boolean }) {
  const [post, setPost] = useState(initialPost);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentsPage, setCommentsPage] = useState(0);
  const [commentsMore, setCommentsMore] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [likesOpen, setLikesOpen] = useState(false);

  const textLength = post.content.reduce((total, block) => total + (block.type === "text" ? String(block.text ?? "").length : 0), 0);
  const codeLines = post.content.reduce((total, block) => total + (block.type === "code" ? String(block.code ?? "").split("\n").length : 0), 0);
  const longPost = textLength > 650 || codeLines > 14 || post.content.filter(block => block.type === "image").length > 1;
  const clipped = compact && longPost;
  const detailUrl = `/post/${encodeURIComponent(post.id)}`;

  async function toggleLike() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const result = await apiFetch<{ liked: boolean; likeCount: number }>(`/api/social/posts/${post.id}/like`, { method: "POST" });
      setPost(current => ({ ...current, likedByMe: result.liked, likeCount: result.likeCount }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update your like."); }
    finally { setBusy(false); }
  }

  async function toggleComments() {
    const next = !commentsOpen; setCommentsOpen(next); setError("");
    if (next && !commentsLoaded) await loadComments(0, false);
  }

  async function loadComments(nextPage: number, append: boolean) {
    setBusy(true);
    try {
      const result = await apiFetch<Comment[]>(`/api/social/posts/${post.id}/comments?page=${nextPage}&size=10`);
      setComments(current => append ? [...current, ...result] : result);
      setCommentsPage(nextPage); setCommentsMore(result.length === 10); setCommentsLoaded(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load comments."); }
    finally { setBusy(false); }
  }

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = commentText.trim();
    if (!body || busy) return;
    setBusy(true); setError("");
    try {
      const created = await apiFetch<Comment>(`/api/social/posts/${post.id}/comments`, { method: "POST", body: JSON.stringify({ body }) });
      setComments(current => [...current, created]); setCommentsLoaded(true);
      setCommentText(""); setPost(current => ({ ...current, commentCount: current.commentCount + 1 }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not add your comment."); }
    finally { setBusy(false); }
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

      <div className={`relative px-5 py-5 ${clipped ? "max-h-[420px] overflow-hidden" : ""}`}>
        <div className="space-y-4">
          {post.content.map((block, index) => {
            if (block.type === "text") return <Link key={index} href={compact ? detailUrl : "#"} onClick={event => { if (!compact) event.preventDefault(); }} className="block"><p className="whitespace-pre-wrap break-words text-sm leading-7">{String(block.text ?? "")}</p></Link>;
            if (block.type === "code") return <Link key={index} href={compact ? detailUrl : "#"} onClick={event => { if (!compact) event.preventDefault(); }} className="block overflow-hidden rounded-2xl bg-[#191919]">
              <div className="border-b border-white/10 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-white/50">{String(block.language ?? "text")}</div>
              <pre className="overflow-x-auto p-4 text-xs leading-6 text-[#e9e7e2]"><code>{String(block.code ?? "")}</code></pre>
            </Link>;
            if (block.type === "image") return compact ? <Link key={index} href={detailUrl} className="block"><img src={String(block.url ?? "")} alt={String(block.alt ?? "Post image")} loading="lazy" className="max-h-[38rem] w-full rounded-2xl bg-[#f4f0e9] object-contain"/></Link> : <img key={index} src={String(block.url ?? "")} alt={String(block.alt ?? "Post image")} loading="lazy" className="max-h-[38rem] w-full rounded-2xl bg-[#f4f0e9] object-contain"/>;
            return null;
          })}
        </div>
        {clipped && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-b from-transparent via-white/80 to-white"/>}
      </div>
      {clipped && <div className="-mt-2 px-5 pb-4"><Link href={detailUrl} className="text-sm font-black text-[#ff6848] hover:underline">View more →</Link></div>}

      {post.likeCount > 0 && <div className="border-t border-black/5 px-5 pt-3">
        <button type="button" onClick={() => setLikesOpen(true)} className="text-xs font-semibold text-[#77736f] hover:text-[#ff6848]">
          Liked by <span className="font-black text-[#171717]">{post.likeCount} {post.likeCount === 1 ? "person" : "people"}</span>
        </button>
      </div>}
      <div className="flex items-center gap-5 px-5 py-3">
        <button type="button" onClick={toggleLike} disabled={busy} aria-pressed={post.likedByMe} className={`inline-flex items-center gap-2 text-sm font-semibold ${post.likedByMe ? "text-[#e34d63]" : "text-[#77736f] hover:text-[#e34d63]"}`}>
          <Heart size={20} fill={post.likedByMe ? "currentColor" : "none"}/>Like
        </button>
        <button type="button" onClick={toggleComments} className="inline-flex items-center gap-2 text-sm font-semibold text-[#77736f] hover:text-[#171717]"><MessageCircle size={20}/>Comment{post.commentCount > 0 ? ` · ${post.commentCount}` : ""}</button>
        {compact && <Link href={detailUrl} className="ml-auto text-xs font-bold text-[#99938d] hover:text-[#ff6848]">Open post</Link>}
      </div>

      {error && <p role="alert" className="px-5 pb-3 text-xs text-red-600">{error}</p>}
      {commentsOpen && <section className="border-t border-black/5 bg-[#fdfcf9] px-5 py-4">
        <div className="space-y-4">
          {comments.map(comment => <CommentThread key={comment.id} comment={comment} postId={post.id} onReplyAdded={parentId => { setPost(current => ({...current, commentCount: current.commentCount+1})); setComments(current => current.map(item => item.id === parentId ? {...item, replyCount: item.replyCount+1} : item)); }}/>)}
          {commentsLoaded && comments.length === 0 && <p className="text-xs text-[#99938d]">No comments yet. Start the conversation.</p>}
        </div>
        {commentsMore && <button onClick={() => void loadComments(commentsPage+1,true)} disabled={busy} className="mt-4 text-xs font-bold text-[#ff6848] disabled:opacity-50">{busy ? "Loading…" : "Load more comments"}</button>}
        <form onSubmit={submitComment} className="mt-4 flex gap-2">
          <input value={commentText} onChange={event => setCommentText(event.target.value)} maxLength={2000} placeholder="Write a comment…" className="min-w-0 flex-1 rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#ff6848]"/>
          <button type="submit" disabled={!commentText.trim() || busy} aria-label="Send comment" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#171717] text-white disabled:opacity-40"><Send size={16}/></button>
        </form>
      </section>}
      <PeopleModal open={likesOpen} onClose={() => setLikesOpen(false)} title="Liked by" endpoint={`/api/social/posts/${post.id}/likes`}/>
    </article>
  );
}
