"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, Search, PlusSquare, MoreHorizontal, UserRound, Settings, CircleHelp, LogOut } from "lucide-react";
import { apiFetch } from "@/lib/api";

type CurrentUser = { name: string; username: string; avatarUrl: string | null };

const authPages = ["/login", "/signup", "/signup/google", "/account/verify-email"];
const nav = [
  { label: "Home", href: "/dashboard", icon: Home },
  { label: "Search", href: "/search", icon: Search },
  { label: "Create", href: "/create", icon: PlusSquare },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const enabled = !authPages.some(path => pathname === path || pathname.startsWith(path + "/")) && pathname !== "/";
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    apiFetch<CurrentUser>("/api/auth/me").then(value => { if (active) setUser(value); })
      .catch(() => { if (active) setUser(null); });
    return () => { active = false; };
  }, [enabled, pathname]);

  async function logout() {
    setLogoutBusy(true); setLogoutError("");
    try { await apiFetch<void>("/api/auth/logout", { method: "POST" }); router.replace("/login"); }
    catch (cause) { setLogoutError(cause instanceof Error ? cause.message : "Could not log out."); setLogoutBusy(false); }
  }

  if (!enabled || !user) return <>{children}</>;

  const items = [
    { label: "Profile", href: `/u/${encodeURIComponent(user.username)}`, icon: UserRound },
    { label: "Account", href: "/profile", icon: UserRound },
    { label: "Help", href: "/help", icon: CircleHelp },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-black/5 bg-white px-7 py-8 lg:flex">
        <Link href="/" className="text-3xl font-black tracking-[-.09em]">spaZy<span className="text-[#ff6848]">.</span></Link>
        <nav className="mt-16 space-y-3">
          {nav.map(({label,href,icon:Icon}) => <Link key={label} href={href} className={`flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold ${pathname === href ? "bg-[#f4f0e9]" : "text-[#77736f] hover:bg-[#f4f0e9]"}`}><Icon size={19}/>{label}</Link>)}
          <div className="relative">
            <button type="button" onClick={() => setMoreOpen(value => !value)} aria-expanded={moreOpen} className={`flex w-full items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold ${moreOpen ? "bg-[#f4f0e9]" : "text-[#77736f] hover:bg-[#f4f0e9]"}`}><MoreHorizontal size={19}/>More</button>
            {moreOpen && <div className="absolute bottom-full left-0 mb-2 w-56 rounded-2xl border border-black/5 bg-white p-2 shadow-xl">
              {items.map(({label,href,icon:Icon}) => <Link key={label} href={href} onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#55514d] hover:bg-[#f4f0e9]"><Icon size={17}/>{label}</Link>)}
              <button onClick={logout} disabled={logoutBusy} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#b54b36] hover:bg-red-50"><LogOut size={17}/>{logoutBusy ? "Logging out…" : "Logout"}</button>
            </div>}
          </div>
        </nav>
        {logoutError && <p role="alert" className="mt-3 text-xs text-red-600">{logoutError}</p>}
        <div className="mt-auto rounded-2xl bg-[#d9f27a] p-4"><p className="text-sm font-bold">Your corner of the internet.</p><p className="mt-1 text-xs opacity-65">Make something worth sharing.</p></div>
      </aside>
      <div className="min-h-screen pb-24 lg:pb-0 lg:pl-64">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t border-black/5 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        {nav.map(({label,href,icon:Icon}) => <Link key={label} href={href} className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${pathname === href ? "text-[#ff6848]" : "text-[#77736f]"}`}><Icon size={21}/>{label}</Link>)}
        <div className="relative">
          <button onClick={() => setMoreOpen(value => !value)} className="flex flex-col items-center gap-1 text-[10px] font-semibold text-[#77736f]"><MoreHorizontal size={21}/>More</button>
          {moreOpen && <div className="absolute bottom-12 right-0 w-52 rounded-2xl border border-black/5 bg-white p-2 shadow-xl">
            {items.map(({label,href,icon:Icon}) => <Link key={label} href={href} onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-[#f4f0e9]"><Icon size={17}/>{label}</Link>)}
            <button onClick={logout} disabled={logoutBusy} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#b54b36]"><LogOut size={17}/>Logout</button>
          </div>}
        </div>
      </nav>
    </>
  );
}
