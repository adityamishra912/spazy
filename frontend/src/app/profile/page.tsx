"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ExternalLink, KeyRound, LogOut, Mail, Save, ShieldCheck, UserRound } from "lucide-react";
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

  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMessage, setEmailMessage] = useState("");
  const [emailError, setEmailError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState("");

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

  async function requestEmailChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setEmailBusy(true); setEmailMessage(""); setEmailError("");
    try {
      await apiFetch<void>("/api/account/email-change/request", {
        method: "POST",
        body: JSON.stringify({ newEmail, currentPassword: emailPassword }),
      });
      setEmailMessage("Verification email sent. Your current email remains active until you verify the new address. The link expires in 30 minutes.");
      setNewEmail(""); setEmailPassword("");
    } catch (cause) {
      setEmailError(cause instanceof Error ? cause.message : "Could not send the verification email.");
    } finally { setEmailBusy(false); }
  }

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPasswordError("");
    if (newPassword !== confirmPassword) { setPasswordError("The new passwords do not match."); return; }
    setPasswordBusy(true);
    try {
      await apiFetch<void>("/api/account/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      router.replace("/login?passwordChanged=1");
    } catch (cause) {
      setPasswordError(cause instanceof Error ? cause.message : "Could not change your password.");
      setPasswordBusy(false);
    }
  }

  async function logout() {
    try { await apiFetch<void>("/api/auth/logout", { method: "POST" }); router.replace("/login"); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not log out."); }
  }

  if (loading || !profile) return <main className="grid min-h-screen place-items-center bg-[#fbfaf7] text-sm font-semibold text-[#77736f]">Loading your profile…</main>;

  const emailAccount = profile.authMode === "EMAIL";

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-5 py-8 text-[#171717]">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#77736f]"><ArrowLeft size={17} /> Back to home</Link>
          <Link href={`/u/${encodeURIComponent(profile.username)}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#ff6848]">View public profile <ExternalLink size={15} /></Link>
        </header>
        <div className="mt-10">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">Your space, your story</p>
          <h1 className="mt-2 text-4xl font-black tracking-[-.06em]">Account settings.</h1>
          <p className="mt-3 text-sm text-[#77736f]">Manage your profile, sign-in details and account security.</p>
        </div>

        <section className="mt-8 rounded-[2rem] border border-black/5 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-4 border-b border-black/5 pb-6">
            {avatarUrl
              ? <div className="h-16 w-16 shrink-0 rounded-full bg-cover bg-center" style={{ backgroundImage: `url("${avatarUrl}")` }} />
              : <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#d9d1ff] text-2xl font-black text-[#51458b]">{name.slice(0, 1).toUpperCase()}</div>}
            <div className="min-w-0"><p className="truncate font-bold">{profile.email}</p><p className="mt-1 text-xs text-[#99938d]">Signed in with {profile.authMode === "GOOGLE" ? "Google" : "email and password"}</p></div>
          </div>

          <form onSubmit={save} className="mt-6 space-y-5">
            <h2 className="text-lg font-black">Public profile</h2>
            <label className="block text-sm font-bold">Full name<input required maxLength={80} value={name} onChange={event => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]" /></label>
            <label className="block text-sm font-bold">Username<div className="mt-2 flex items-center rounded-xl border border-black/10 bg-[#fbfaf7] px-4 focus-within:border-[#ff6848]"><span className="text-[#99938d]">@</span><input required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_.]+" value={username} onChange={event => setUsername(event.target.value)} className="w-full bg-transparent px-2 py-3 font-normal outline-none" /></div><span className="mt-1 block text-xs font-normal text-[#99938d]">3–24 characters. Letters, numbers, underscores and periods.</span></label>
            <label className="block text-sm font-bold">Bio <span className="font-normal text-[#99938d]">({bio.length}/280)</span><textarea maxLength={280} rows={4} value={bio} onChange={event => setBio(event.target.value)} placeholder="A little about you…" className="mt-2 w-full resize-y rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]" /></label>
            <label className="block text-sm font-bold">Profile photo URL<input type="url" value={avatarUrl} onChange={event => setAvatarUrl(event.target.value)} placeholder="https://example.com/your-photo.jpg" className="mt-2 w-full rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]" /><span className="mt-1 block text-xs font-normal text-[#99938d]">Use a publicly accessible HTTPS image URL.</span></label>
            {message && <p role="status" className="flex items-center gap-2 rounded-xl bg-[#eff8d7] p-3 text-sm text-[#435a1c]"><Check size={16} />{message}</p>}
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-[#ff6848] px-6 py-3 text-sm font-bold text-white disabled:opacity-60"><Save size={16} />{busy ? "Saving…" : "Save profile"}</button>
          </form>
        </section>

        <section className="mt-6 rounded-[2rem] border border-black/5 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3"><ShieldCheck size={21}/><div><h2 className="text-lg font-black">Email address</h2><p className="text-xs text-[#99938d]">Your current sign-in email is {profile.email}.</p></div></div>
          {emailAccount ? (
            <form onSubmit={requestEmailChange} className="mt-6 space-y-4">
              <label className="block text-sm font-bold">New email address<input type="email" required maxLength={320} value={newEmail} onChange={event => setNewEmail(event.target.value)} placeholder="new-address@example.com" className="mt-2 w-full rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]"/></label>
              <label className="block text-sm font-bold">Current password<input type="password" required value={emailPassword} onChange={event => setEmailPassword(event.target.value)} autoComplete="current-password" className="mt-2 w-full rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]"/></label>
              <p className="text-xs leading-5 text-[#99938d]">We’ll send a one-time verification link to the new address. Your account email changes only after verification. Links expire after 30 minutes.</p>
              {emailMessage && <p role="status" className="rounded-xl bg-[#eff8d7] p-3 text-sm text-[#435a1c]">{emailMessage}</p>}
              {emailError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{emailError}</p>}
              <button disabled={emailBusy} className="inline-flex items-center gap-2 rounded-full bg-[#171717] px-5 py-3 text-sm font-bold text-white disabled:opacity-60"><Mail size={16}/>{emailBusy ? "Sending…" : "Send verification email"}</button>
            </form>
          ) : (
            <p className="mt-5 rounded-xl bg-[#f4f0e9] p-4 text-sm leading-6 text-[#77736f]">This account signs in with Google. Change its email address in your Google Account settings.</p>
          )}
        </section>

        <section className="mt-6 rounded-[2rem] border border-black/5 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3"><KeyRound size={21}/><div><h2 className="text-lg font-black">Password</h2><p className="text-xs text-[#99938d]">Use a strong, unique password.</p></div></div>
          {emailAccount ? (
            <form onSubmit={changePassword} className="mt-6 space-y-4">
              <label className="block text-sm font-bold">Current password<input type="password" required autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]"/></label>
              <label className="block text-sm font-bold">New password<input type="password" required minLength={10} maxLength={100} autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]"/><span className="mt-1 block text-xs font-normal text-[#99938d]">10–100 characters, including uppercase, lowercase and a number.</span></label>
              <label className="block text-sm font-bold">Confirm new password<input type="password" required minLength={10} maxLength={100} autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#fbfaf7] px-4 py-3 font-normal outline-none focus:border-[#ff6848]"/></label>
              {passwordError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{passwordError}</p>}
              <button disabled={passwordBusy} className="inline-flex items-center gap-2 rounded-full bg-[#171717] px-5 py-3 text-sm font-bold text-white disabled:opacity-60"><KeyRound size={16}/>{passwordBusy ? "Updating…" : "Change password"}</button>
              <p className="text-xs leading-5 text-[#99938d]">After changing your password, this session will be signed out and you’ll need to log in again.</p>
            </form>
          ) : (
            <p className="mt-5 rounded-xl bg-[#f4f0e9] p-4 text-sm leading-6 text-[#77736f]">Password management is handled by Google for this account.</p>
          )}
        </section>

        <section className="mt-6 flex items-center justify-between rounded-2xl border border-black/5 bg-white p-5">
          <div className="flex items-center gap-3"><UserRound size={19} className="text-[#77736f]" /><div><p className="text-sm font-bold">Account</p><p className="text-xs text-[#99938d]">Signed in as @{profile.username}</p></div></div>
          <button onClick={logout} className="inline-flex items-center gap-2 text-sm font-bold text-[#b54b36]"><LogOut size={16} /> Log out</button>
        </section>
      </div>
    </main>
  );
}
