"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Home, UserRound } from "lucide-react";
import { apiFetch } from "@/lib/api";

type Props = { title: string; description: string };

export default function ProtectedPlaceholder({ title, description }: Props) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch("/api/auth/me")
      .catch(() => { if (active) router.replace("/login"); })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [router]);

  if (checking) return <main className="grid min-h-screen place-items-center bg-[#fbfaf7] text-sm text-[#77736f]">Checking your session…</main>;

  return (
    <main className="grid min-h-screen place-items-center bg-[#fbfaf7] px-5 py-10 text-[#171717]">
      <section className="w-full max-w-lg rounded-[2rem] border border-black/5 bg-white p-8 sm:p-10">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#77736f]"><ArrowLeft size={16} /> Back to home</Link>
        <p className="mt-10 text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">Coming up on spaZy</p>
        <h1 className="mt-2 text-4xl font-black tracking-[-.06em]">{title}</h1>
        <p className="mt-4 text-sm leading-6 text-[#77736f]">{description}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full bg-[#171717] px-5 py-3 text-sm font-bold text-white"><Home size={16} /> Dashboard</Link>
          <Link href="/profile" className="inline-flex items-center gap-2 rounded-full border border-black/10 px-5 py-3 text-sm font-bold"><UserRound size={16} /> Your profile</Link>
        </div>
      </section>
    </main>
  );
}
