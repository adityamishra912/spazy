"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, Search, PlusSquare, MoreHorizontal, UserRound } from "lucide-react";
import { apiFetch } from "@/lib/api";

type CurrentUser = { name: string; username: string; email: string; avatarUrl: string | null };

const authPages = ["/login", "/signup", "/signup/google", "/account/verify-email"];
const nav = [
  { label: "Home", href: "/dashboard", icon: Home },
  { label: "Search", href: "/search", icon: Search },
  { label: "Create", href: "/create", icon: PlusSquare },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const enabled = !authPages.some(path => pathname === path || pathname.startsWith(path + "/")) && pathname !== "/";

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    apiFetch<CurrentUser>("/api/auth/me")
      .then(value => { if (active) setUser(value); })
      .catch(() => { if (active) setUser(null); });
    return () => { active = false; };
  }, [enabled, pathname]);

  if (!enabled || !user) return <>{children}</>;

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-black/5 bg-white px-7 py-8 lg:flex">
        <Link href="/" className="text-3xl font-black tracking-[-.09em]">spaZy<span className="text-[#ff6848]">.</span></Link>
        <nav className="mt-16 space-y-3">
          {nav.map(({label,href,icon:Icon}) => <Link key={label} href={href} className={`flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold ${pathname === href ? "bg-[#f4f0e9]" : "text-[#77736f] hover:bg-[#f4f0e9]"}`}><Icon size={19}/>{label}</Link>)}
          <Link href="/more" className={`flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold ${pathname === "/more" ? "bg-[#f4f0e9]" : "text-[#77736f] hover:bg-[#f4f0e9]"}`}><MoreHorizontal size={19}/>More</Link>
        </nav>
        <Link href="/profile" className="mt-auto flex items-center gap-3 rounded-2xl border border-black/5 bg-[#fbfaf7] p-3 transition hover:border-[#ff6848]/40 hover:bg-white">
          {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover"/> : <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#d9d1ff] font-black text-[#51458b]">{user.name.slice(0,1).toUpperCase()}</div>}
          <span className="min-w-0 text-left"><span className="block truncate text-sm font-black text-[#171717]">{user.name}</span><span className="mt-0.5 block truncate text-xs text-[#99938d]">{user.email}</span></span>
          <UserRound size={16} className="ml-auto shrink-0 text-[#99938d]"/>
        </Link>
      </aside>
      <div className="min-h-screen pb-24 lg:pb-0 lg:pl-64">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t border-black/5 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        {nav.map(({label,href,icon:Icon}) => <Link key={label} href={href} className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${pathname === href ? "text-[#ff6848]" : "text-[#77736f]"}`}><Icon size={21}/>{label}</Link>)}
        <Link href="/more" className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${pathname === "/more" ? "text-[#ff6848]" : "text-[#77736f]"}`}><MoreHorizontal size={21}/>More</Link>
      </nav>
    </>
  );
}
