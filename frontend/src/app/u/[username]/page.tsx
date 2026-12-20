"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, UserRound } from "lucide-react";
import { apiFetch } from "@/lib/api";

type PublicProfile = {
  id: string; name: string; username: string;
  avatarUrl: string | null; bio: string | null; createdAt: string;
};

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<PublicProfile>(`/api/profiles/${encodeURIComponent(params.username)}`)
      .then(data => { if (active) setProfile(data); })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Profile not found."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.username]);

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-5 py-8 text-[#171717]">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-3xl font-black tracking-[-.09em]">spaZy<span className="text-[#ff6848]">.</span></Link>
        <Link href="/dashboard" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#77736f]"><ArrowLeft size={16} /> Back to spaZy</Link>
        {loading ? <p className="mt-16 text-sm text-[#77736f]">Finding this corner of spaZy…</p> : error || !profile ? (
          <section className="mt-10 rounded-3xl border border-black/5 bg-white p-8"><h1 className="text-2xl font-black">Profile not found</h1><p className="mt-2 text-sm text-[#77736f]">{error || "This profile may have moved."}</p></section>
        ) : (
          <section className="mt-10 overflow-hidden rounded-[2rem] border border-black/5 bg-white">
            <div className="h-32 bg-[#d9d1ff]" />
            <div className="px-7 pb-8">
              <div className="-mt-12 grid h-24 w-24 place-items-center overflow-hidden rounded-full border-4 border-white bg-[#d9f27a] text-3xl font-black text-[#51458b]">
                {profile.avatarUrl ? <div className="h-full w-full bg-cover bg-center" style={{ backgroundImage: `url("${profile.avatarUrl}")` }} /> : profile.name.slice(0, 1).toUpperCase()}
              </div>
              <h1 className="mt-5 text-3xl font-black tracking-[-.06em]">{profile.name}</h1>
              <p className="mt-1 text-sm text-[#77736f]">@{profile.username}</p>
              <p className="mt-6 whitespace-pre-wrap text-sm leading-7">{profile.bio || "This person hasn't added a bio yet."}</p>
              <div className="mt-7 flex items-center gap-2 border-t border-black/5 pt-5 text-xs text-[#99938d]"><CalendarDays size={15} /> Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</div>
            </div>
          </section>
        )}
        <p className="mt-8 flex items-center justify-center gap-2 text-xs text-[#aaa39c]"><UserRound size={14} /> A little corner of the internet.</p>
      </div>
    </main>
  );
}
