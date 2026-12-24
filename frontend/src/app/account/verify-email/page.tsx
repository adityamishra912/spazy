"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";

type State = "loading" | "success" | "error";

export default function VerifyEmailPage() {
  const params = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState<State>("loading");
  const [message, setMessage] = useState("Verifying your new email address…");

  useEffect(() => {
    const token = params.get("token");
    if (!token) {
      setState("error");
      setMessage("This verification link is missing its token.");
      return;
    }
    let active = true;
    apiFetch<void>("/api/account/email-change/confirm", {
      method: "POST",
      body: JSON.stringify({ token }),
    }).then(() => {
      if (!active) return;
      setState("success");
      setMessage("Your email address has been changed. Please sign in again with your new email.");
    }).catch(cause => {
      if (!active) return;
      setState("error");
      setMessage(cause instanceof Error ? cause.message : "This verification link is invalid or expired.");
    });
    return () => { active = false; };
  }, [params]);

  return (
    <main className="grid min-h-screen place-items-center bg-[#fbfaf7] px-5 py-10 text-[#171717]">
      <section className="w-full max-w-md rounded-[2rem] border border-black/5 bg-white p-8 text-center shadow-sm">
        <Link href="/" className="text-3xl font-black tracking-[-.09em]">spaZy<span className="text-[#ff6848]">.</span></Link>
        <div className="mt-10 flex justify-center">
          {state === "loading" ? <LoaderCircle size={42} className="animate-spin text-[#ff6848]"/>
            : state === "success" ? <CheckCircle2 size={42} className="text-green-600"/>
              : <XCircle size={42} className="text-red-600"/>}
        </div>
        <h1 className="mt-5 text-2xl font-black">{state === "success" ? "Email updated" : state === "error" ? "Verification failed" : "One moment…"}</h1>
        <p role="status" className="mt-3 text-sm leading-6 text-[#77736f]">{message}</p>
        {state !== "loading" && <Link href="/login" className="mt-7 inline-flex rounded-full bg-[#171717] px-6 py-3 text-sm font-bold text-white">Go to login</Link>}
      </section>
    </main>
  );
}
