"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleHelp, LogOut, Settings, ShieldCheck, UserRound, LoaderCircle, ChevronRight } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function MorePage() {
  const router = useRouter();
  const [username, setUsername] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<{ username: string }>("/api/auth/me")
      .then(user => { if (active) setUsername(user.username); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const options = [
    { label: "Profile", description: "View your public profile and posts.", href: username ? `/u/${encodeURIComponent(username)}` : "/profile", icon: UserRound },
    { label: "Account", description: "Edit your profile information and account security.", href: "/profile", icon: ShieldCheck },
    { label: "Help", description: "Find guidance on using spaZy.", href: "/help", icon: CircleHelp },
    { label: "Settings", description: "Manage your account preferences.", href: "/settings", icon: Settings },
  ];

  async function logout() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      await apiFetch<void>("/api/auth/logout", { method: "POST" });
      router.replace("/login");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not log out.");
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-5 py-10 text-[#171717] sm:px-8">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">Your space</p>
        <h1 className="mt-2 text-4xl font-black tracking-[-.06em]">More.</h1>
        <p className="mt-3 text-sm text-[#77736f]">Your profile, account and everything else in one place.</p>
        <div className="mt-8 space-y-3">
          {options.map(({label,description,href,icon:Icon}) => <Link key={label} href={href} className="group flex items-center gap-4 rounded-2xl border border-black/5 bg-white p-5 transition hover:border-[#ff6848]/40 hover:shadow-sm">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f4f0e9] text-[#55514d]"><Icon size={20}/></span>
            <span className="min-w-0 flex-1"><span className="block font-black">{label}</span><span className="mt-1 block text-sm text-[#99938d]">{description}</span></span>
            <ChevronRight size={18} className="shrink-0 text-[#aaa39c]"/>
          </Link>)}
          <button type="button" onClick={logout} disabled={busy} className="flex w-full items-center gap-4 rounded-2xl border border-red-100 bg-white p-5 text-left transition hover:bg-red-50 disabled:opacity-60">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-[#b54b36]"><LogOut size={20}/></span>
            <span className="flex-1"><span className="block font-black text-[#b54b36]">{busy ? "Logging out…" : "Logout"}</span><span className="mt-1 block text-sm text-[#99938d]">Sign out of your spaZy account.</span></span>
            {busy ? <LoaderCircle size={18} className="animate-spin"/> : <ChevronRight size={18} className="text-[#aaa39c]"/>}
          </button>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        </div>
      </div>
    </main>
  );
}
