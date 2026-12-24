"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { X, LoaderCircle, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";

type Person = { id: string; name: string; username: string; avatarUrl: string | null };

export default function PeopleModal({ open, onClose, title, endpoint }: {
  open: boolean; onClose: () => void; title: string; endpoint: string;
}) {
  const [people, setPeople] = useState<Person[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setPeople([]); setPage(0); setHasMore(true); setError("");
    void load(0, false);
    // endpoint identifies the modal's data source.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, endpoint]);

  async function load(nextPage: number, append: boolean) {
    setLoading(true); setError("");
    try {
      const separator = endpoint.includes("?") ? "&" : "?";
      const result = await apiFetch<Person[]>(`${endpoint}${separator}page=${nextPage}&size=20`);
      setPeople(current => append ? [...current, ...result] : result);
      setPage(nextPage); setHasMore(result.length === 20);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load this list.");
    } finally { setLoading(false); }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/45 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-label={title} className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-black/5 px-5 py-4">
          <h2 className="flex items-center gap-2 font-black"><Users size={18}/>{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-black/5"><X size={18}/></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {people.map(person => (
              <Link key={person.id} href={`/u/${encodeURIComponent(person.username)}`} onClick={onClose} className="flex items-center gap-3 rounded-xl p-2 hover:bg-[#fbfaf7]">
                {person.avatarUrl ? <img src={person.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover"/> : <div className="grid h-10 w-10 place-items-center rounded-full bg-[#d9d1ff] font-black text-[#51458b]">{person.name.slice(0,1).toUpperCase()}</div>}
                <div className="min-w-0"><p className="truncate text-sm font-bold">{person.name}</p><p className="truncate text-xs text-[#99938d]">@{person.username}</p></div>
              </Link>
            ))}
          </div>
          {error && <p role="alert" className="p-3 text-sm text-red-600">{error}</p>}
          {loading && <div className="flex justify-center py-5 text-[#99938d]"><LoaderCircle className="animate-spin"/></div>}
          {!loading && people.length === 0 && !error && <p className="py-8 text-center text-sm text-[#99938d]">No people to show yet.</p>}
          {!loading && hasMore && people.length > 0 && <button onClick={() => void load(page+1,true)} className="mt-3 w-full rounded-full border border-black/10 py-2.5 text-sm font-bold">Load more</button>}
        </div>
      </section>
    </div>
  );
}
