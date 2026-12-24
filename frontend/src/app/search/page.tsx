"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Compass, LoaderCircle, Search as SearchIcon, Users, FileText, UserPlus, UserCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PostCard, { type FeedPost } from "@/components/PostCard";

type Filter = "ALL" | "PEOPLE" | "POSTS";
type Person = {
  id: string; name: string; username: string; avatarUrl: string | null;
  bio: string | null; following: boolean; followerCount: number;
};
type SearchResponse = {
  people: Person[]; posts: FeedPost[]; peopleCount: number; postsCount: number;
  page: number; size: number;
};
type Suggestions = { people: Person[]; posts: FeedPost[] };

function Avatar({ person, size = "h-12 w-12" }: { person: Person; size?: string }) {
  return person.avatarUrl
    ? <img src={person.avatarUrl} alt="" className={`${size} shrink-0 rounded-full object-cover`}/>
    : <div className={`${size} grid shrink-0 place-items-center rounded-full bg-[#d9d1ff] font-black text-[#51458b]`}>{person.name.slice(0, 1).toUpperCase()}</div>;
}

function PersonCard({ person: initialPerson }: { person: Person }) {
  const [person, setPerson] = useState(initialPerson);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggleFollow() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const result = await apiFetch<{ following: boolean; followerCount: number }>(
        `/api/social/users/${encodeURIComponent(person.username)}/follow`,
        { method: person.following ? "DELETE" : "POST" },
      );
      setPerson(current => ({ ...current, following: result.following, followerCount: result.followerCount }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update follow status.");
    } finally { setBusy(false); }
  }

  return (
    <article className="rounded-2xl border border-black/5 bg-white p-4">
      <div className="flex items-center gap-3">
        <Link href={`/u/${encodeURIComponent(person.username)}`}><Avatar person={person}/></Link>
        <div className="min-w-0 flex-1">
          <Link href={`/u/${encodeURIComponent(person.username)}`} className="block truncate text-sm font-bold hover:text-[#ff6848]">{person.name}</Link>
          <p className="truncate text-xs text-[#99938d]">@{person.username} · {person.followerCount} followers</p>
        </div>
        <button type="button" onClick={toggleFollow} disabled={busy}
          className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-bold disabled:opacity-50 ${person.following ? "border border-black/10 text-[#77736f]" : "bg-[#171717] text-white"}`}>
          {busy ? <LoaderCircle size={14} className="animate-spin"/> : person.following ? <UserCheck size={14}/> : <UserPlus size={14}/>}
          <span className="hidden sm:inline">{person.following ? "Following" : "Follow"}</span>
        </button>
      </div>
      {person.bio && <p className="mt-3 line-clamp-2 text-xs leading-5 text-[#77736f]">{person.bio}</p>}
      {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
    </article>
  );
}

export default function SearchPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [people, setPeople] = useState<Person[]>([]);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [peopleCount, setPeopleCount] = useState(0);
  const [postsCount, setPostsCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestions>({ people: [], posts: [] });
  const [suggestionsLoading, setSuggestionsLoading] = useState(true);

  const runSearch = useCallback(async (term: string, selected: Filter, nextPage: number, append: boolean) => {
    const params = new URLSearchParams({ q: term, type: selected, page: String(nextPage), size: "10" });
    const result = await apiFetch<SearchResponse>(`/api/search?${params.toString()}`);
    setPeople(current => append ? [...current, ...result.people] : result.people);
    setPosts(current => append ? [...current, ...result.posts] : result.posts);
    setPeopleCount(result.peopleCount);
    setPostsCount(result.postsCount);
    setPage(nextPage);
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<Suggestions>("/api/search/suggestions")
      .then(result => { if (active) setSuggestions(result); })
      .catch(cause => {
        if (active) {
          const message = cause instanceof Error ? cause.message : "Could not load discovery.";
          if (message.includes("401") || message.toLowerCase().includes("unauthorized")) router.replace("/login?next=/search");
          else setError(message);
        }
      })
      .finally(() => { if (active) setSuggestionsLoading(false); });
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    const term = query.trim();
    if (!term) {
      setPeople([]); setPosts([]); setPeopleCount(0); setPostsCount(0); setPage(0);
      setError(""); setLoading(false);
      return;
    }
    let active = true;
    setLoading(true); setError("");
    const timer = window.setTimeout(() => {
      runSearch(term, filter, 0, false)
        .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Search failed."); })
        .finally(() => { if (active) setLoading(false); });
    }, 300);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, filter, runSearch]);

  async function loadMore() {
    if (loadingMore) return;
    setLoadingMore(true); setError("");
    try { await runSearch(query.trim(), filter, page + 1, true); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load more results."); }
    finally { setLoadingMore(false); }
  }

  const hasMore = filter === "PEOPLE"
    ? people.length < peopleCount
    : filter === "POSTS" ? posts.length < postsCount
      : people.length < peopleCount || posts.length < postsCount;

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-5 py-8 text-[#171717]">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between gap-4">
          <div>
            <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#77736f]"><ArrowLeft size={16}/> Back to feed</Link>
            <p className="mt-7 text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">Explore spaZy</p>
            <h1 className="mt-1 text-4xl font-black tracking-[-.07em]">Find your people.</h1>
            <p className="mt-2 text-sm text-[#77736f]">Discover people, ideas and conversations.</p>
          </div>
          <Link href="/dashboard" className="hidden text-2xl font-black tracking-[-.09em] sm:block">spaZy<span className="text-[#ff6848]">.</span></Link>
        </header>

        <div className="mt-8 flex items-center gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3 shadow-sm focus-within:border-[#ff6848]">
          <SearchIcon size={20} className="shrink-0 text-[#99938d]"/>
          <input value={query} onChange={event => setQuery(event.target.value)} maxLength={100}
            placeholder="Search people, posts, topics or code…" aria-label="Search spaZy"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#aaa39c]"/>
          {query && <button type="button" onClick={() => setQuery("")} className="text-xs font-bold text-[#77736f]">Clear</button>}
        </div>

        {query.trim() ? (
          <>
            <div className="mt-6 flex items-center gap-2 border-b border-black/10">
              {(["ALL", "PEOPLE", "POSTS"] as Filter[]).map(value => {
                const count = value === "PEOPLE" ? peopleCount : value === "POSTS" ? postsCount : peopleCount + postsCount;
                return <button key={value} type="button" onClick={() => setFilter(value)}
                  className={`border-b-2 px-3 pb-3 text-sm font-bold ${filter === value ? "border-[#ff6848] text-[#171717]" : "border-transparent text-[#99938d]"}`}>
                  {value === "ALL" ? "All" : value === "PEOPLE" ? "People" : "Posts"}
                  {!loading && <span className="ml-1.5 text-xs font-normal text-[#aaa39c]">{count}</span>}
                </button>;
              })}
            </div>
            {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {loading && <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#99938d]"><LoaderCircle size={17} className="animate-spin"/> Searching…</div>}
            {!loading && filter !== "POSTS" && (
              <section className="mt-6">
                {filter === "ALL" && <h2 className="mb-3 text-lg font-black">People</h2>}
                <div className="grid gap-3 sm:grid-cols-2">
                  {people.map(person => <PersonCard key={person.id} person={person}/>)}
                </div>
                {people.length === 0 && filter === "PEOPLE" && <p className="rounded-2xl bg-white p-6 text-sm text-[#77736f]">No people matched “{query}”. Try a name or username.</p>}
              </section>
            )}
            {!loading && filter === "ALL" && people.length === 0 && posts.length === 0 && !error && (
              <p className="mt-6 rounded-2xl bg-white p-6 text-sm text-[#77736f]">No results matched “{query}”. Try a different name, keyword or code snippet.</p>
            )}
            {!loading && filter !== "PEOPLE" && (
              <section className="mt-7">
                {filter === "ALL" && <h2 className="mb-3 text-lg font-black">Posts</h2>}
                <div className="space-y-4">
                  {posts.map(post => <PostCard key={post.id} initialPost={post}/>)}
                </div>
                {posts.length === 0 && filter === "POSTS" && <p className="rounded-2xl bg-white p-6 text-sm text-[#77736f]">No posts matched “{query}”. Try another keyword.</p>}
              </section>
            )}
            {!loading && hasMore && <button type="button" onClick={loadMore} disabled={loadingMore} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-black/10 bg-white py-3 text-sm font-bold disabled:opacity-50">
              {loadingMore && <LoaderCircle size={16} className="animate-spin"/>}Load more results
            </button>}
          </>
        ) : (
          <div className="mt-8 space-y-9">
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <section>
              <div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 text-xl font-black"><Users size={19}/> People to discover</h2><span className="text-xs text-[#99938d]">Suggested accounts</span></div>
              {suggestionsLoading ? <div className="flex justify-center py-8 text-[#99938d]"><LoaderCircle className="animate-spin"/></div>
                : suggestions.people.length ? <div className="grid gap-3 sm:grid-cols-2">{suggestions.people.map(person => <PersonCard key={person.id} person={person}/>)}</div>
                : <p className="rounded-2xl bg-white p-5 text-sm text-[#77736f]">New people will show up here as the community grows.</p>}
            </section>
            <section>
              <div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 text-xl font-black"><Compass size={19}/> Explore posts</h2><span className="text-xs text-[#99938d]">Latest from spaZy</span></div>
              {suggestionsLoading ? <div className="flex justify-center py-8 text-[#99938d]"><LoaderCircle className="animate-spin"/></div>
                : suggestions.posts.length ? <div className="space-y-4">{suggestions.posts.map(post => <PostCard key={post.id} initialPost={post}/>)}</div>
                : <p className="rounded-2xl bg-white p-5 text-sm text-[#77736f]">No posts to explore yet. Be the first to share something.</p>}
            </section>
          </div>
        )}

        <div className="mt-10 flex items-center justify-center gap-2 text-xs text-[#aaa39c]"><FileText size={14}/> Search across public profiles, text posts and code snippets.</div>
      </div>
    </main>
  );
}
