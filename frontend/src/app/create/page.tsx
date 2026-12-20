"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowDown, ArrowUp, Code2, ImagePlus, LoaderCircle, Send, Trash2, Type } from "lucide-react";
import { apiFetch } from "@/lib/api";

type TextBlock = { id: string; type: "text"; text: string };
type CodeBlock = { id: string; type: "code"; language: string; code: string };
type ImageBlock = { id: string; type: "image"; url: string; alt: string };
type Block = TextBlock | CodeBlock | ImageBlock;
type CurrentUser = { id: string; name: string; username: string; email: string; avatarUrl: string | null; bio: string | null; authMode: string };
const languages = ["text", "java", "javascript", "typescript", "python", "c", "cpp", "sql", "json", "bash"];
const newId = () => crypto.randomUUID();

export default function CreatePage() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([{ id: newId(), type: "text", text: "" }]);
  const [uploading, setUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<CurrentUser>("/api/auth/me")
      .then(data => { if (active) setUser(data); })
      .catch(() => { if (active) router.replace("/login?next=/create"); });
    return () => { active = false; };
  }, [router]);

  function update(id: string, patch: Partial<TextBlock> | Partial<CodeBlock> | Partial<ImageBlock>) {
    setBlocks(current => current.map(block => block.id === id ? { ...block, ...patch } as Block : block));
  }
  function move(id: string, delta: number) {
    setBlocks(current => {
      const index = current.findIndex(block => block.id === id), target = index + delta;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current]; [next[index], next[target]] = [next[target], next[index]]; return next;
    });
  }

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    const remaining = 3 - blocks.filter(block => block.type === "image").length;
    const selected = Array.from(files).slice(0, Math.max(0, remaining));
    if (!selected.length) { setError("A post can contain at most 3 images."); return; }
    setError(""); setUploading(true);
    try {
      const uploaded: ImageBlock[] = [];
      for (const file of selected) {
        if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name} is larger than 5 MB.`);
        if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) throw new Error(`${file.name}: use JPG, PNG, WEBP or GIF.`);
        const data = new FormData(); data.append("file", file);
        const result = await apiFetch<{ url: string }>("/api/posts/media", { method: "POST", body: data });
        uploaded.push({ id: newId(), type: "image", url: result.url, alt: file.name });
      }
      setBlocks(current => [...current, ...uploaded]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Image upload failed.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function publish() {
    setError(""); setSuccess("");
    const content = blocks.filter(block => block.type === "image" || (block.type === "text" ? block.text.trim() : block.code.trim()));
    if (!content.length) { setError("Add some text, code or an image before publishing."); return; }
    if (content.length > 20) { setError("A post can contain at most 20 blocks."); return; }
    setPublishing(true);
    try {
      await apiFetch("/api/posts", {
        method: "POST",
        body: JSON.stringify({ content: content.map(block => {
          if (block.type === "text") return { type: block.type, text: block.text };
          if (block.type === "code") return { type: block.type, language: block.language, code: block.code };
          return { type: block.type, url: block.url, alt: block.alt };
        }) }),
      });
      setSuccess("Your post is live on spaZy.");
      setBlocks([{ id: newId(), type: "text", text: "" }]);
      router.push("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not publish your post.");
    } finally {
      setPublishing(false);
    }
  }

  if (!user) return <main className="grid min-h-screen place-items-center text-sm font-semibold text-[#77736f]">Preparing your composer…</main>;
  const imageCount = blocks.filter(block => block.type === "image").length;

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-4 pb-12 pt-6 text-[#171717] sm:px-6">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#77736f]"><ArrowLeft size={17}/> Back</Link>
          <span className="text-2xl font-black tracking-[-.08em]">spaZy<span className="text-[#ff6848]">.</span></span><span className="w-16"/>
        </header>
        <section className="mt-8">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#ff6848]">Create something</p>
          <h1 className="mt-2 text-4xl font-black tracking-[-.07em] sm:text-5xl">Put it out there.</h1>
          <p className="mt-3 text-sm text-[#77736f]">A thought, a snippet, a photo — build your post one block at a time.</p>
        </section>
        <section className="mt-8 rounded-[2rem] border border-black/5 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex items-center gap-3 border-b border-black/5 pb-5">
            {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-11 w-11 rounded-full object-cover"/> : <div className="grid h-11 w-11 place-items-center rounded-full bg-[#d9d1ff] font-black text-[#51458b]">{user.name.slice(0,1).toUpperCase()}</div>}
            <div><p className="text-sm font-bold">{user.name}</p><p className="text-xs text-[#99938d]">@{user.username}</p></div>
            <span className="ml-auto rounded-full bg-[#f4f0e9] px-3 py-1 text-[10px] font-bold uppercase tracking-wider">Draft</span>
          </div>
          <div className="mt-6 space-y-4">
            {blocks.map((block, index) => (
              <article key={block.id} className="rounded-2xl border border-black/10 bg-[#fdfcf9] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[.18em] text-[#99938d]">{block.type === "text" ? "Text block" : block.type === "code" ? "Code block" : "Image"} · {index + 1}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" title="Move up" disabled={index === 0} onClick={() => move(block.id, -1)} className="rounded-lg p-2 text-[#77736f] hover:bg-black/5 disabled:opacity-30"><ArrowUp size={15}/></button>
                    <button type="button" title="Move down" disabled={index === blocks.length - 1} onClick={() => move(block.id, 1)} className="rounded-lg p-2 text-[#77736f] hover:bg-black/5 disabled:opacity-30"><ArrowDown size={15}/></button>
                    <button type="button" title="Remove block" onClick={() => setBlocks(current => current.filter(item => item.id !== block.id))} className="rounded-lg p-2 text-[#b54b36] hover:bg-red-50"><Trash2 size={15}/></button>
                  </div>
                </div>
                {block.type === "text" && <textarea value={block.text} onChange={event => update(block.id, { text: event.target.value })} maxLength={10000} rows={5} placeholder="Write something worth sharing…" className="w-full resize-y rounded-xl border border-black/10 bg-white p-4 text-sm leading-7 outline-none focus:border-[#ff6848]"/>}
                {block.type === "code" && <><div className="mb-2 flex items-center gap-2"><Code2 size={15}/><select value={block.language} onChange={event => update(block.id, { language: event.target.value })} className="rounded-lg border border-black/10 bg-white px-3 py-2 text-xs font-semibold">{languages.map(language => <option key={language}>{language}</option>)}</select></div><textarea spellCheck={false} value={block.code} onChange={event => update(block.id, { code: event.target.value })} maxLength={20000} rows={8} placeholder="// Your code goes here" className="w-full resize-y rounded-xl bg-[#191919] p-4 font-mono text-xs leading-6 text-[#e9e7e2] outline-none"/></>}
                {block.type === "image" && <div><img src={block.url} alt={block.alt} className="max-h-[28rem] w-full rounded-xl bg-[#f4f0e9] object-contain"/><p className="mt-2 truncate text-xs text-[#77736f]">{block.alt}</p></div>}
              </article>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => setBlocks(current => [...current, { id: newId(), type: "text", text: "" }])} className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2.5 text-xs font-bold"><Type size={15}/> Add text</button>
            <button type="button" onClick={() => setBlocks(current => [...current, { id: newId(), type: "code", language: "javascript", code: "" }])} className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2.5 text-xs font-bold"><Code2 size={15}/> Add code</button>
            <button type="button" disabled={imageCount >= 3 || uploading} onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2.5 text-xs font-bold disabled:opacity-40"><ImagePlus size={15}/> Add image ({imageCount}/3)</button>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="hidden" onChange={event => uploadFiles(event.target.files)}/>
          </div>
          {uploading && <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#77736f]"><LoaderCircle size={15} className="animate-spin"/> Uploading to Supabase Storage…</p>}
          {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="mt-5 rounded-xl bg-[#eff8d5] p-3 text-sm font-semibold text-[#52651c]">{success}</p>}
          <div className="mt-7 flex flex-col-reverse justify-between gap-3 border-t border-black/5 pt-5 sm:flex-row sm:items-center">
            <p className="text-xs text-[#99938d]">Up to 20 blocks · 3 images · 5 MB each</p>
            <button type="button" onClick={publish} disabled={publishing || uploading} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#171717] px-7 py-3.5 text-sm font-bold text-white hover:bg-[#ff6848] disabled:opacity-50">{publishing ? <LoaderCircle size={17} className="animate-spin"/> : <Send size={17}/>} {publishing ? "Publishing…" : "Publish post"}</button>
          </div>
        </section>
      </div>
    </main>
  );
}