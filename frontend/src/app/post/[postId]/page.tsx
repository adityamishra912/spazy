"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import PostCard, { type FeedPost } from "@/components/PostCard";
import { apiFetch } from "@/lib/api";

export default function PostDetailPage() {
  const params = useParams<{ postId: string }>();
  const [post, setPost] = useState<FeedPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<FeedPost>(`/api/social/posts/${encodeURIComponent(params.postId)}`)
      .then(result => { if (active) setPost(result); })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Could not load this post."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.postId]);

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-4 py-8 text-[#171717] sm:px-6">
      <div className="mx-auto max-w-3xl">
        <header className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">spaZy / Post</p>
          <h1 className="mt-2 text-3xl font-black tracking-[-.06em]">The full conversation.</h1>
        </header>
        {loading && <div className="flex justify-center py-20 text-[#99938d]"><LoaderCircle className="animate-spin"/></div>}
        {error && <section className="rounded-2xl bg-white p-6"><h2 className="font-black">Post unavailable</h2><p className="mt-2 text-sm text-[#77736f]">{error}</p><Link href="/dashboard" className="mt-4 inline-block text-sm font-bold text-[#ff6848]">Go to home</Link></section>}
        {post && <PostCard initialPost={post} compact={false}/>}
      </div>
    </main>
  );
}
