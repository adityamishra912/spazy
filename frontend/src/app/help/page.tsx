import Link from "next/link";
import { CircleHelp, ShieldCheck, UserRound } from "lucide-react";

export default function HelpPage() {
  return (
    <main className="min-h-screen bg-[#fbfaf7] px-5 py-10 text-[#171717]">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">spaZy support</p>
        <h1 className="mt-2 text-4xl font-black tracking-[-.06em]">How can we help?</h1>
        <p className="mt-3 text-sm text-[#77736f]">Quick guidance for using your space.</p>
        <div className="mt-8 space-y-4">
          <section className="rounded-2xl border border-black/5 bg-white p-5"><h2 className="flex items-center gap-2 font-black"><UserRound size={18}/> Your profile</h2><p className="mt-2 text-sm leading-6 text-[#77736f]">Visit Account to update your name, username, bio and profile photo.</p><Link href="/profile" className="mt-3 inline-block text-sm font-bold text-[#ff6848]">Open account</Link></section>
          <section className="rounded-2xl border border-black/5 bg-white p-5"><h2 className="flex items-center gap-2 font-black"><ShieldCheck size={18}/> Sign-in and security</h2><p className="mt-2 text-sm leading-6 text-[#77736f]">Email and password controls are available from your account page. Google sign-in credentials are managed by Google.</p><Link href="/profile" className="mt-3 inline-block text-sm font-bold text-[#ff6848]">Manage account</Link></section>
          <section className="rounded-2xl border border-black/5 bg-white p-5"><h2 className="flex items-center gap-2 font-black"><CircleHelp size={18}/> Posting and conversations</h2><p className="mt-2 text-sm leading-6 text-[#77736f]">Create a post from the navigation. Open a post to read the full content, like it, comment and reply in threads.</p><Link href="/create" className="mt-3 inline-block text-sm font-bold text-[#ff6848]">Create a post</Link></section>
        </div>
      </div>
    </main>
  );
}
