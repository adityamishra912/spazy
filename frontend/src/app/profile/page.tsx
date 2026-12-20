"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ExternalLink, LogOut, Save, UserRound } from "lucide-react";
import { apiFetch } from "@/lib/api";

type Profile = {
  id: string; name: string; username: string; email: string;
  avatarUrl: string | null; bio: string | null; authMode: string; createdAt?: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<Profile>("/api/users/me")
      .then(data => {
        if (!active) return;
        setProfile(data); setName(data.name); setUsername(data.username);
        setBio(data.bio ?? ""); setAvatarUrl(data.avatarUrl ?? "");
      })
      .catch(() => { if (active) router.replace("/login?next=/profile"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const updated = await apiFetch<Profile>("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({ name, username, bio, avatarUrl }),
      });
      setProfile(updated); setName(updated.name); setUsername(updated.username);
      setBio(updated.bio ?? ""); setAvatarUrl(updated.avatarUrl ?? "");
      setMessage("Your profile has been updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your profile.");
    } finally { setBusy(false); }
  }

  async function logout() {
    try { await apiFetch<void>("/api/auth/logout", { method: "POST" }); router.replace("/login"); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not log out."); }
  }

  if (loading || !profile) return <main className="grid min-h-screen place-items-center bg-[#fbfaf7] text-sm font-semibold text-[#77736f]">Loading your profile…</main>;

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-5 py-8 text-[#171717]">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#77736f]"><ArrowLeft size={17} /> Back to home</Link>
          <Link href={`/u/${encodeURIComponent(profile.username)}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#ff6848]">View public profile <ExternalLink size={15} /></Link>
        </header>
        <div className="mt-10">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">Your space, your story</p>
          <h1 className="mt-2 text-4xl font-black tracking-[-.06em]">Edit profile.</h1>
          <p className="mt-3 text-sm text-[#77736f]">Shape how people see you on spaZy.</p>
        </div>

        <section className="mt-8 rounded-[2rem] border border-black/5 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-4 border-b border-black/5 pb-6">
            {avatarUrl
              ? <div className="h-16 w-16 shrink-0 rounded-full bg-cover bg-center" style={{ backgroundImage: `url("${avatarUrl}")` }} />
              : <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#d9d1ff] text-2xl font-black text-[#51458b]">{name.slice(0, 1).toUpperCase()}</div>}
            <div className="min-w-0"><p className="truncate font-bold">{profile.email}</p><p className="mt-1 text-xs text-[#99938d]">Signed in with {profile.authMode === "GOOGLE" ? "Google" : "email and password"}</p></div>
          </div>

          <form onSubmit={save} className="mt-6 space-y-5">
            <label className="block text-sm font-bold">Full name<input required maxLength={80} value={name} onChange={event => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]" /></label>
            <label className="block text-sm font-bold">Username<div className="mt-2 flex items-center rounded-xl border border-black/10 bg-[#fbfaf7] px-4 focus-within:border-[#ff6848]"><span className="text-[#99938d]">@</span><input required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_.]+" value={username} onChange={event => setUsername(event.target.value)} className="w-full bg-transparent px-2 py-3 font-normal outline-none" /></div><span className="mt-1 block text-xs font-normal text-[#99938d]">3–24 characters. Letters, numbers, underscores and periods.</span></label>
            <label className="block text-sm font-bold">Bio <span className="font-normal text-[#99938d]">({bio.length}/280)</span><textarea maxLength={280} rows={4} value={bio} onChange={event => setBio(event.target.value)} placeholder="A little about you…" className="mt-2 w-full resize-y rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]" /></label>
            <label className="block text-sm font-bold">Profile photo URL<input type="url" value={avatarUrl} onChange={event => setAvatarUrl(event.target.value)} placeholder="https://example.com/your-photo.jpg" className="mt-2 w-full rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]" /><span className="mt-1 block text-xs font-normal text-[#99938d]">Use a publicly accessible HTTPS image URL. Image uploads will be added with Supabase Storage integration.</span></label>

            {message && <p role="status" className="flex items-center gap-2 rounded-xl bg-[#eff8d7] p-3 text-sm text-[#435a1c]"><Check size={16} />{message}</p>}
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="flex flex-wrap gap-3 pt-2"><button disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-[#ff6848] px-6 py-3 text-sm font-bold text-white disabled:opacity-60"><Save size={16} />{busy ? "Saving…" : "Save changes"}</button><Link href="/dashboard" className="rounded-full border border-black/10 px-6 py-3 text-sm font-bold">Cancel</Link></div>
          </form>
        </section>

        <section className="mt-6 flex items-center justify-between rounded-2xl border border-black/5 bg-white p-5">
          <div className="flex items-center gap-3"><UserRound size={19} className="text-[#77736f]" /><div><p className="text-sm font-bold">Account</p><p className="text-xs text-[#99938d]">Signed in as @{profile.username}</p></div></div>
          <button onClick={logout} className="inline-flex items-center gap-2 text-sm font-bold text-[#b54b36]"><LogOut size={16} /> Log out</button>
        </section>
      </div>
    </main>
  );
}
