"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarDays, LoaderCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PostCard, { type FeedPost } from "@/components/PostCard";
import PeopleModal from "@/components/PeopleModal";

type PublicProfile = {
  id: string; name: string; username: string;
  avatarUrl: string | null; bio: string | null; createdAt: string;
  postCount: number; followerCount: number; followingCount: number; following: boolean;
};
type Viewer = { username: string };

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [followBusy, setFollowBusy] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [connections, setConnections] = useState<"followers" | "following" | null>(null);

  useEffect(() => {
    let active = true;
    const username = params.username;
    Promise.all([
      apiFetch<PublicProfile>(`/api/profiles/${encodeURIComponent(username)}`),
      apiFetch<Viewer>("/api/auth/me").catch(() => null),
      apiFetch<FeedPost[]>(`/api/social/profiles/${encodeURIComponent(username)}/posts`).catch(() => []),
    ]).then(([data, current, userPosts]) => {
      if (!active) return;
      setProfile(data); setViewer(current); setPosts(userPosts);
    }).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : "Profile not found.");
    }).finally(() => {
      if (active) { setLoading(false); setPostsLoading(false); }
    });
    return () => { active = false; };
  }, [params.username]);

  async function toggleFollow() {
    if (!profile || followBusy) return;
    if (!viewer) { router.push(`/login?next=${encodeURIComponent(`/u/${profile.username}`)}`); return; }
    setFollowBusy(true); setActionError("");
    try {
      const result = profile.following
        ? await apiFetch<{ following: boolean; followerCount: number }>(`/api/social/users/${encodeURIComponent(profile.username)}/follow`, { method: "DELETE" })
        : await apiFetch<{ following: boolean; followerCount: number }>(`/api/social/users/${encodeURIComponent(profile.username)}/follow`, { method: "POST" });
      setProfile(current => current ? { ...current, following: result.following, followerCount: result.followerCount } : current);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not update follow status.");
    } finally { setFollowBusy(false); }
  }

  const isOwnProfile = !!viewer && !!profile && viewer.username.toLowerCase() === profile.username.toLowerCase();

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-5 py-8 text-[#171717]">
      <div className="mx-auto max-w-2xl">
        {loading ? <p className="mt-16 text-sm text-[#77736f]">Finding this corner of spaZy…</p> : error || !profile ? (
          <section className="mt-10 rounded-3xl border border-black/5 bg-white p-8"><h1 className="text-2xl font-black">Profile not found</h1><p className="mt-2 text-sm text-[#77736f]">{error || "This profile may have moved."}</p></section>
        ) : (
          <>
            <section className="mt-10 overflow-hidden rounded-[2rem] border border-black/5 bg-white">
              <div className="h-32 bg-[#d9d1ff]"/>
              <div className="px-7 pb-8">
                <div className="-mt-12 grid h-24 w-24 place-items-center overflow-hidden rounded-full border-4 border-white bg-[#d9f27a] text-3xl font-black text-[#51458b]">
                  {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover"/> : profile.name.slice(0,1).toUpperCase()}
                </div>
                <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
                  <div><h1 className="text-3xl font-black tracking-[-.06em]">{profile.name}</h1><p className="mt-1 text-sm text-[#77736f]">@{profile.username}</p></div>
                  {isOwnProfile
                    ? <Link href="/profile" className="rounded-full border border-black/10 px-5 py-2.5 text-xs font-bold">Edit profile</Link>
                    : <button onClick={toggleFollow} disabled={followBusy} className={`rounded-full px-5 py-2.5 text-xs font-bold disabled:opacity-50 ${profile.following ? "border border-black/10 bg-white" : "bg-[#171717] text-white"}`}>{followBusy ? "Please wait…" : profile.following ? "Following" : "Follow"}</button>}
                </div>
                <p className="mt-6 whitespace-pre-wrap text-sm leading-7">{profile.bio || "This person hasn't added a bio yet."}</p>
                <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-[#fdfcf9] p-4 text-center">
                  <div><p className="text-xl font-black tabular-nums">{profile.postCount}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#99938d]">Posts</p></div>
                  <button type="button" onClick={() => setConnections("followers")} className="rounded-xl hover:bg-white"><p className="text-xl font-black tabular-nums">{profile.followerCount}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#99938d]">Followers</p></button>
                  <button type="button" onClick={() => setConnections("following")} className="rounded-xl hover:bg-white"><p className="text-xl font-black tabular-nums">{profile.followingCount}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#99938d]">Following</p></button>
                </div>
                <div className="mt-6 flex items-center gap-2 border-t border-black/5 pt-5 text-xs text-[#99938d]"><CalendarDays size={15}/> Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</div>
                {actionError && <p role="alert" className="mt-4 text-xs text-red-600">{actionError}</p>}
              </div>
            </section>

            <section className="mt-8">
              <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black tracking-tight">Posts</h2><span className="text-xs text-[#99938d]">{posts.length} loaded</span></div>
              {postsLoading ? <div className="flex justify-center py-10 text-[#99938d]"><LoaderCircle className="animate-spin"/></div>
                : posts.length ? <div className="space-y-5">{posts.map(post => <PostCard key={post.id} initialPost={post}/>)}</div>
                : <div className="rounded-3xl border border-dashed border-black/10 bg-white px-6 py-10 text-center"><p className="font-bold">No posts yet</p><p className="mt-2 text-sm text-[#77736f]">When {isOwnProfile ? "you share something" : "they share something"}, it will appear here.</p></div>}
            </section>
          </>
        )}
        {profile && <PeopleModal open={connections !== null} onClose={() => setConnections(null)} title={connections === "followers" ? "Followers" : "Following"} endpoint={`/api/social/users/${encodeURIComponent(profile.username)}/connections?type=${connections ?? "followers"}`}/> }
      </div>
    </main>
  );
}
