import Link from "next/link";
import { SlidersHorizontal, ShieldCheck, UserRound } from "lucide-react";

export default function SettingsPage() {
  return (
    <main className="min-h-screen bg-[#fbfaf7] px-5 py-10 text-[#171717]">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">Personalize</p>
        <h1 className="mt-2 text-4xl font-black tracking-[-.06em]">Settings.</h1>
        <p className="mt-3 text-sm text-[#77736f]">Manage your account preferences and security.</p>
        <div className="mt-8 space-y-3">
          <Link href="/profile" className="flex items-center gap-4 rounded-2xl border border-black/5 bg-white p-5 hover:border-[#ff6848]/40"><UserRound/><div><p className="font-bold">Profile and account</p><p className="mt-1 text-xs text-[#99938d]">Edit your public information and account details.</p></div></Link>
          <Link href="/profile#security" className="flex items-center gap-4 rounded-2xl border border-black/5 bg-white p-5 hover:border-[#ff6848]/40"><ShieldCheck/><div><p className="font-bold">Security</p><p className="mt-1 text-xs text-[#99938d]">Change your password or email address.</p></div></Link>
          <Link href="/profile" className="flex items-center gap-4 rounded-2xl border border-black/5 bg-white p-5 hover:border-[#ff6848]/40"><SlidersHorizontal/><div><p className="font-bold">Account preferences</p><p className="mt-1 text-xs text-[#99938d]">Review your account settings.</p></div></Link>
        </div>
      </div>
    </main>
  );
}
