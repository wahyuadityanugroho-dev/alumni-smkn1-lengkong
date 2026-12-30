"use client";
import { Heart, LoaderCircle, MessageCircle, SendHorizontal, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { addComment, createPost, deleteComment, deletePost, listComments, loadPosts, setLike } from "@/actions/feed";
import { POST_CATEGORIES } from "@/lib/constants";
import type { FeedComment, FeedPage, FeedPost } from "@/lib/feed";
import { fileUrl, timeAgo } from "@/lib/format";
import { ActionButton } from "./action-button";
import { ActionForm, PhotoInput, Submit } from "./form";
import { useToast } from "./toast";
import { Photo } from "./photo";
import { Avatar, Patch, PersonRow, Tag, type Person } from "./ui";

type Me = Person & { admin: boolean };

export function Composer({ me }: { me: Me }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="panel group flex w-full items-center gap-3 p-4 text-left text-abu">
        <Avatar name={me.name} photo={me.photo} year={me.graduationYear} />
        <span className="flex min-h-12 flex-1 items-center rounded-full bg-lantai px-5 transition-colors group-hover:bg-wear-soft">Tulis kabar untuk teman alumni</span>
      </button>
    );
  return (
    <ActionForm action={createPost} onDone={() => setOpen(false)} className="panel animate-muncul space-y-3 p-4">
      <textarea name="content" autoFocus rows={4} maxLength={3000} aria-label="Isi postingan" placeholder="Apa kabar terbaru Anda?" className="input" />
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Kategori postingan</legend>
        {Object.entries(POST_CATEGORIES).map(([key, label], i) => (
          <label key={key} className="tab cursor-pointer !bg-lantai has-checked:!bg-tinta has-checked:bg-tinta has-checked:text-kartu has-focus-visible:outline-3 has-focus-visible:outline-marka">
            <input type="radio" name="category" value={key} defaultChecked={i === 0} className="sr-only" />
            {label}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PhotoInput compact label="Foto" />
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>Batal</button>
          <Submit>Terbitkan</Submit>
        </div>
      </div>
    </ActionForm>
  );
}

export function Feed({ initial, me, category, authorId, empty, expanded }: {
  initial: FeedPage; me: Me; category?: string; authorId?: string; empty: React.ReactNode; expanded?: boolean;
}) {
  const [extra, setExtra] = useState<FeedPost[]>([]);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [removed, setRemoved] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const more = useCallback(async () => {
    if (!cursor || busy.current) return;
    busy.current = true;
    setFailed(false);
    try {
      const page = await loadPosts({ category, authorId, cursor });
      setExtra((x) => [...x, ...page.posts]);
      setCursor(page.nextCursor);
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
    }
  }, [cursor, category, authorId]);

  useEffect(() => {
    if (!sentinel.current || failed) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && more(), { rootMargin: "600px" });
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, [more, failed]);

  const seen = new Set(removed);
  const posts = [...initial.posts, ...extra].filter((p) => !seen.has(p.id) && seen.add(p.id));
  if (!posts.length) return empty;
  return (
    <div className="space-y-3">
      {posts.map((p) => <PostCard key={p.id} post={p} me={me} expanded={expanded} onRemoved={() => setRemoved((r) => [...r, p.id])} />)}
      {cursor && (
        <div ref={sentinel} className="flex justify-center py-4">
          {failed ? <button className="btn btn-quiet" onClick={more}>Gagal memuat. Coba lagi</button> : <LoaderCircle className="size-6 animate-spin text-abu" aria-label="Memuat postingan" />}
        </div>
      )}
      {!cursor && posts.length > 5 && <p className="py-4 text-center text-sm text-abu">Anda sudah melihat semua postingan.</p>}
    </div>
  );
}

function PostCard({ post, me, expanded = false, onRemoved }: { post: FeedPost; me: Me; expanded?: boolean; onRemoved: () => void }) {
  const [liked, setLiked] = useState(post.liked);
  const [open, setOpen] = useState(expanded);
  const [count, setCount] = useState(post.commentCount);
  const [full, setFull] = useState(expanded);
  const toast = useToast();
  const likes = post.likeCount + Number(liked) - Number(post.liked);
  const long = post.content.length > 420;

  const like = async () => {
    const next = !liked;
    setLiked(next);
    const r = await setLike(post.id, next).catch(() => ({ ok: false }));
    if (!r.ok) {
      setLiked(!next);
      toast({ text: "Suka gagal disimpan. Periksa koneksi internet.", bad: true });
    }
  };

  return (
    <article className="panel">
      <div className="flex items-start justify-between gap-2 px-4 pt-4">
        <PersonRow person={post.author} />
        {(post.author.id === me.id || me.admin) && (
          <ActionButton
            action={async () => {
              const r = await deletePost(post.id);
              if (r.ok) onRemoved();
              return r;
            }}
            className="icon-btn -mr-2 -mt-1"
            confirm={{ title: "Hapus postingan ini?", body: "Suka dan komentarnya ikut terhapus dan tidak bisa dikembalikan.", button: "Hapus" }}
          >
            <Trash2 className="size-5" aria-label="Hapus postingan" />
          </ActionButton>
        )}
      </div>
      <div className="flex items-center gap-2 px-4 pt-3 text-xs text-abu">
        <Tag tone={post.category === "BISNIS" ? "kuning" : post.category === "DISKUSI" ? "biru" : "netral"}>{POST_CATEGORIES[post.category]}</Tag>
        <Link href={`/postingan/${post.id}`} className="hover:underline"><time dateTime={post.createdAt.toISOString()} suppressHydrationWarning>{timeAgo(post.createdAt)}</time></Link>
      </div>
      <p className="whitespace-pre-line px-4 py-3 leading-relaxed [overflow-wrap:anywhere]">
        {long && !full ? post.content.slice(0, 360).trimEnd() + "… " : post.content}
        {long && !full && <button className="link" onClick={() => setFull(true)}>Baca selengkapnya</button>}
      </p>
      {post.image && <Photo src={fileUrl(post.image)} alt={`Foto dari ${post.author.name}`} className="max-h-[36rem] w-full bg-lantai object-contain" />}
      <div className="flex gap-1 px-2 pb-2 pt-1">
        <button onClick={like} aria-pressed={liked} aria-label={`Suka, ${likes}`} className={`flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold transition-[background-color,transform] hover:bg-lantai active:scale-90 ${liked ? "text-merah" : "text-abu"}`}>
          <Heart key={String(liked)} className={`size-5 ${liked ? "animate-pop fill-current" : ""}`} aria-hidden /> {likes > 0 && likes} Suka
        </button>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-abu transition-[background-color,transform] hover:bg-lantai active:scale-90">
          <MessageCircle className="size-5" aria-hidden /> {count > 0 && count} Komentar
        </button>
      </div>
      {open && <Comments postId={post.id} me={me} onCount={setCount} />}
    </article>
  );
}

function Comments({ postId, me, onCount }: { postId: string; me: Me; onCount: (n: number) => void }) {
  const [items, setItems] = useState<FeedComment[] | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  useEffect(() => {
    let live = true;
    listComments(postId)
      .then((c) => live && setItems(c))
      .catch(() => live && setError("Komentar gagal dimuat. Tutup lalu buka kembali."));
    return () => { live = false; };
  }, [postId]);

  const update = (next: FeedComment[]) => { setItems(next); onCount(next.length); };
  const send = () =>
    start(async () => {
      const r = await addComment(postId, text).catch(() => ({ error: "Komentar gagal terkirim. Periksa koneksi internet.", comment: undefined }));
      if (r.comment) { update([...(items ?? []), r.comment]); setText(""); setError(undefined); }
      else setError(r.error);
    });

  return (
    <div className="animate-muncul space-y-4 px-4 pb-4">
      {!items && !error && <div role="status" aria-label="Memuat komentar" className="skeleton h-10 w-3/4" />}
      {items?.map((c) => (
        <div key={c.id} className="flex gap-2.5">
          <Avatar name={c.author.name} photo={c.author.photo} year={c.author.graduationYear} size={34} />
          <div className="min-w-0 flex-1">
            <div className="rounded-2xl rounded-tl-md bg-lantai px-3.5 py-2.5">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <Link href={`/direktori/${c.author.id}`} className="font-bold">{c.author.name}</Link>
                <Patch code={c.author.major.code} year={c.author.graduationYear} className="!text-xs" />
              </p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed [overflow-wrap:anywhere]">{c.content}</p>
            </div>
            <p className="mt-1 flex items-center gap-3 px-1 text-xs text-abu">
              <span suppressHydrationWarning>{timeAgo(c.createdAt)}</span>
              {(c.author.id === me.id || me.admin) && (
                <button className="min-h-6 font-semibold hover:text-merah" onClick={async () => {
                  const r = await deleteComment(c.id).catch(() => ({ ok: false }));
                  if (r.ok) update(items.filter((x) => x.id !== c.id));
                  else setError("Komentar gagal dihapus. Coba lagi.");
                }}>Hapus</button>
              )}
            </p>
          </div>
        </div>
      ))}
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim() && !pending) send(); }}>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={1000} aria-label="Tulis komentar" placeholder="Tulis komentar" className="input field-sizing-content max-h-40 resize-none" />
        <button className="btn btn-primary !px-3" disabled={pending || !text.trim()} aria-label="Kirim komentar"><SendHorizontal className="size-5" /></button>
      </form>
      {error && <p role="alert" className="text-sm font-semibold text-merah">{error}</p>}
    </div>
  );
}
