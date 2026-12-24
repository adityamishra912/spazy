"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Home, Search, PlusSquare, MoreHorizontal, Sparkles, LogOut, UserRound, LoaderCircle, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PostCard, { type FeedPost } from "@/components/PostCard";

type CurrentUser = {
  id: string; name: string; username: string; email: string;
  avatarUrl: string | null; bio: string | null; authMode: string;
};
type FeedType = "TRENDING" | "FOLLOWING" | "RECENT";
const nav = [
  { label: "Home", href: "/dashboard", icon: Home },
  { label: "Search", href: "/search", icon: Search },
  { label: "Create", href: "/create", icon: PlusSquare },
  { label: "More", href: "/profile", icon: MoreHorizontal },
];

function Avatar({ user, size = "h-11 w-11" }: { user: CurrentUser; size?: string }) {
  return user.avatarUrl
    ? <img src={user.avatarUrl} alt="" className={`${size} shrink-0 rounded-full object-cover ring-2 ring-white`} />
    : <div className={`${size} grid shrink-0 place-items-center rounded-full bg-[#d9d1ff] font-black text-[#51458b] ring-2 ring-white`}>{user.name.slice(0, 1).toUpperCase()}</div>;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [feedType, setFeedType] = useState<FeedType>("TRENDING");
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [feedError, setFeedError] = useState("");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<CurrentUser>("/api/auth/me")
      .then(data => { if (active) setUser(data); })
      .catch(() => { if (active) router.replace("/login?next=/dashboard"); })
      .finally(() => { if (active) setLoadingUser(false); });
    return () => { active = false; };
  }, [router]);

  async function loadFeed(type: FeedType, nextPage = 0) {
    setLoadingFeed(true); setFeedError("");
    try {
      const result = await apiFetch<FeedPost[]>(`/api/social/feed?type=${type}&page=${nextPage}&size=20`);
      setPosts(current => nextPage === 0 ? result : [...current, ...result]);
      setPage(nextPage);
      setHasMore(result.length === 20);
    } catch (cause) {
      setFeedError(cause instanceof Error ? cause.message : "Could not load the feed.");
    } finally { setLoadingFeed(false); }
  }

  useEffect(() => {
    if (user) {
      setPosts([]);
      setPage(0);
      setHasMore(true);
      void loadFeed(feedType, 0);
    }
    // loadFeed is intentionally invoked when the selected feed changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedType, user]);

  async function logout() {
    setLogoutError("");
    try {
      await apiFetch<void>("/api/auth/logout", { method: "POST" });
      router.replace("/login");
    } catch (cause) {
      setLogoutError(cause instanceof Error ? cause.message : "Could not log out.");
    }
  }

  if (loadingUser || !user) {
    return <main className="grid min-h-screen place-items-center bg-[#fbfaf7] text-sm font-semibold text-[#77736f]">Getting your space ready…</main>;
  }

  return (
    <main className="min-h-screen bg-[#fbfaf7] text-[#171717]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-black/5 bg-white px-7 py-8 lg:flex">
        <Link href="/" className="text-3xl font-black tracking-[-.09em]">spaZy<span className="text-[#ff6848]">.</span></Link>
        <nav className="mt-16 space-y-3">
          {nav.map(({ label, href, icon: Icon }) => <Link key={label} href={href} className={`flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold ${label === "Home" ? "bg-[#f4f0e9]" : "text-[#77736f] hover:bg-[#f4f0e9]"}`}><Icon size={19}/>{label}</Link>)}
        </nav>
        <div className="mt-auto rounded-2xl bg-[#d9f27a] p-4"><Sparkles size={20}/><p className="mt-3 text-sm font-bold">Your corner of the internet.</p><p className="mt-1 text-xs opacity-65">Make something worth sharing.</p></div>
      </aside>

      <div className="mx-auto max-w-3xl px-5 pb-28 pt-8 lg:ml-[17rem] lg:px-10">
        <header className="flex items-center justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">Your feed</p><h1 className="mt-1 text-3xl font-black tracking-[-.06em]">Hey, {user.name.split(" ")[0]} ✳</h1><p className="mt-1 text-sm text-[#77736f]">A little space that feels like yours.</p></div>
          <Link href={`/u/${encodeURIComponent(user.username)}`} aria-label="Open your profile"><Avatar user={user}/></Link>
        </header>

        {logoutError && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{logoutError}</p>}

        <section className="mt-8 rounded-2xl border border-black/5 bg-white p-5">
          <div className="flex items-center gap-3"><Avatar user={user} size="h-9 w-9"/><div><p className="text-sm font-bold">{user.name}</p><p className="text-xs text-[#99938d]">@{user.username}</p></div></div>
          <p className="mt-4 text-sm font-semibold">What’s on your mind?</p>
          <div className="mt-4 flex items-center justify-between gap-3"><span className="text-xs text-[#99938d]">A thought, a photo, a tiny win…</span><Link href="/create" className="rounded-full bg-[#171717] px-5 py-2.5 text-xs font-bold text-white">Create post +</Link></div>
        </section>

        <div className="mt-8 flex items-center justify-between gap-4 border-b border-black/10">
          <div className="flex gap-6 text-sm font-semibold">
            {(["TRENDING", "FOLLOWING", "RECENT"] as FeedType[]).map(type => (
              <button key={type} onClick={() => setFeedType(type)} className={`border-b-2 pb-3 ${feedType === type ? "border-[#ff6848] text-[#171717]" : "border-transparent text-[#99938d] hover:text-[#171717]"}`}>{type.charAt(0) + type.slice(1).toLowerCase()}</button>
            ))}
          </div>
          <button onClick={() => void loadFeed(feedType, 0)} aria-label="Refresh feed" className="mb-2 rounded-full p-2 text-[#77736f] hover:bg-black/5"><RefreshCw size={16}/></button>
        </div>

        <section className="mt-6 space-y-5">
          {feedError && <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{feedError}<button onClick={() => void loadFeed(feedType, 0)} className="ml-2 font-bold underline">Try again</button></div>}
          {loadingFeed && posts.length === 0 && <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#99938d]"><LoaderCircle size={17} className="animate-spin"/> Loading posts…</div>}
          {!loadingFeed && !feedError && posts.length === 0 && (
            <div className="rounded-3xl border border-dashed border-black/10 bg-white px-6 py-12 text-center">
              <p className="text-xl font-black">{feedType === "FOLLOWING" ? "Your following feed is quiet." : "It's a little quiet here."}</p>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#77736f]">{feedType === "FOLLOWING" ? "Follow people from their profiles and their new posts will show up here." : "Be the first to share something with the spaZy community."}</p>
              <Link href="/create" className="mt-5 inline-flex rounded-full bg-[#ff6848] px-5 py-3 text-xs font-bold text-white">Create your first post</Link>
            </div>
          )}
          {posts.map(post => <PostCard key={post.id} initialPost={post}/>)}
          {hasMore && posts.length > 0 && <button disabled={loadingFeed} onClick={() => void loadFeed(feedType, page + 1)} className="flex w-full items-center justify-center gap-2 rounded-full border border-black/10 bg-white py-3 text-sm font-bold disabled:opacity-50">{loadingFeed && <LoaderCircle size={16} className="animate-spin"/>}Load more</button>}
          {!hasMore && posts.length > 0 && <p className="py-4 text-center text-xs text-[#aaa39c]">You&apos;re all caught up.</p>}
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/5 bg-white p-4">
          <Link href="/profile" className="flex items-center gap-2 text-sm font-semibold text-[#77736f]"><UserRound size={17}/> Profile & account</Link>
          <button onClick={logout} className="flex items-center gap-2 text-sm font-semibold text-[#b54b36]"><LogOut size={17}/> Log out</button>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-black/5 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        {nav.map(({ label, href, icon: Icon }) => <Link key={label} href={href} className="flex flex-col items-center gap-1 text-[10px] font-semibold"><Icon size={21}/>{label}</Link>)}
      </nav>
    </main>
  );
}
