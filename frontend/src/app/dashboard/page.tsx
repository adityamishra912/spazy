"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Home, Search, PlusSquare, MoreHorizontal, Heart, MessageCircle, Bookmark, Sparkles, LogOut, UserRound, Settings } from "lucide-react";
import { apiFetch } from "@/lib/api";

type CurrentUser = {
  id: string; name: string; username: string; email: string;
  avatarUrl: string | null; bio: string | null; authMode: string;
};

const nav = [
  { label: "Home", href: "/dashboard", icon: Home },
  { label: "Search", href: "/search", icon: Search },
  { label: "Create", href: "/create", icon: PlusSquare },
  { label: "More", href: "/profile", icon: MoreHorizontal },
];

function Avatar({ user, size = "h-11 w-11" }: { user: CurrentUser; size?: string }) {
  return user.avatarUrl
    ? <div className={`${size} shrink-0 rounded-full bg-cover bg-center ring-2 ring-white`} style={{ backgroundImage: `url("${user.avatarUrl}")` }} />
    : <div className={`${size} grid shrink-0 place-items-center rounded-full bg-[#d9d1ff] font-black text-[#51458b] ring-2 ring-white`}>{user.name.slice(0, 1).toUpperCase()}</div>;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<CurrentUser>("/api/auth/me")
      .then(data => { if (active) setUser(data); })
      .catch(() => { if (active) router.replace("/login?next=/dashboard"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function logout() {
    setError("");
    try {
      await apiFetch<void>("/api/auth/logout", { method: "POST" });
      router.replace("/login");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not log out.");
    }
  }

  if (loading || !user) {
    return <main className="grid min-h-screen place-items-center bg-[#fbfaf7] text-sm font-semibold text-[#77736f]">Getting your space ready…</main>;
  }

  return (
    <main className="min-h-screen bg-[#fbfaf7] text-[#171717]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-black/5 bg-white px-7 py-8 lg:flex">
        <Link href="/" className="text-3xl font-black tracking-[-.09em]">spaZy<span className="text-[#ff6848]">.</span></Link>
        <nav className="mt-16 space-y-3">
          {nav.map(({ label, href, icon: Icon }) => <Link key={label} href={href} className={`flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold ${label === "Home" ? "bg-[#f4f0e9]" : "text-[#77736f] hover:bg-[#f4f0e9]"}`}><Icon size={19} />{label}</Link>)}
        </nav>
        <div className="mt-auto rounded-2xl bg-[#d9f27a] p-4">
          <Sparkles size={20} /><p className="mt-3 text-sm font-bold">Your corner of the internet.</p>
          <p className="mt-1 text-xs opacity-65">Make something worth sharing.</p>
        </div>
      </aside>

      <div className="mx-auto max-w-3xl px-5 pb-28 pt-8 lg:ml-[17rem] lg:px-10">
        <header className="flex items-center justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">Your feed</p><h1 className="mt-1 text-3xl font-black tracking-[-.06em]">Hey, {user.name.split(" ")[0]} ✳</h1><p className="mt-1 text-sm text-[#77736f]">A little space that feels like yours.</p></div>
          <Link href="/profile" aria-label="Open your profile"><Avatar user={user} /></Link>
        </header>

        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <div className="mt-8 flex gap-6 border-b border-black/10 text-sm font-semibold">
          <button className="border-b-2 border-[#ff6848] pb-3">Trending</button>
          <button disabled className="pb-3 text-[#99938d]">Following</button>
          <button disabled className="pb-3 text-[#99938d]">Recent</button>
        </div>

        <section className="mt-6 rounded-2xl border border-black/5 bg-white p-5">
          <div className="flex items-center gap-3"><Avatar user={user} size="h-9 w-9" /><div><p className="text-sm font-bold">{user.name}</p><p className="text-xs text-[#99938d]">@{user.username}</p></div></div>
          <p className="mt-4 text-sm font-semibold">What’s on your mind?</p>
          <div className="mt-4 flex items-center justify-between gap-3"><span className="text-xs text-[#99938d]">A thought, a photo, a tiny win…</span><Link href="/create" className="rounded-full bg-[#171717] px-5 py-2.5 text-xs font-bold text-white">Create post +</Link></div>
        </section>

        <section className="mt-6 rounded-3xl border border-black/5 bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">Your profile</p>
          <div className="mt-4 flex items-center gap-4"><Avatar user={user} size="h-16 w-16" /><div className="min-w-0"><h2 className="truncate text-xl font-black">{user.name}</h2><p className="text-sm text-[#77736f]">@{user.username}</p></div></div>
          <p className="mt-4 text-sm leading-6 text-[#77736f]">{user.bio || "Your bio is a blank canvas. Add a little introduction to your profile."}</p>
          <div className="mt-5 flex flex-wrap gap-3"><Link href="/profile" className="rounded-full bg-[#ff6848] px-5 py-3 text-xs font-bold text-white">Edit profile</Link><Link href={`/u/${encodeURIComponent(user.username)}`} className="rounded-full border border-black/10 px-5 py-3 text-xs font-bold">View public profile</Link></div>
        </section>

        <section className="mt-6 rounded-3xl bg-[#d9d1ff] p-6">
          <p className="text-xs font-bold uppercase tracking-[.2em]">A little nudge</p>
          <p className="mt-3 text-2xl font-black">The best conversations start with a hello.</p>
          <p className="mt-2 text-sm opacity-70">Your feed will come alive as people and posts join spaZy.</p>
        </section>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/5 bg-white p-4">
          <Link href="/profile" className="flex items-center gap-2 text-sm font-semibold text-[#77736f]"><UserRound size={17} /> Profile & account</Link>
          <button onClick={logout} className="flex items-center gap-2 text-sm font-semibold text-[#b54b36]"><LogOut size={17} /> Log out</button>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-black/5 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        {nav.map(({ label, href, icon: Icon }) => <Link key={label} href={href} className="flex flex-col items-center gap-1 text-[10px] font-semibold"><Icon size={21} />{label}</Link>)}
      </nav>
    </main>
  );
}
