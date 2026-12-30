import { apiMember, denied } from "@/lib/api-auth";
import { subscribe } from "@/lib/bus";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Server-Sent Events: satu koneksi searah per tab, cukup lewat Nginx biasa tanpa pengaturan WebSocket. */
export async function GET(req: Request) {
  const me = await apiMember();
  if (!me) return denied();
  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (s: string) => {
        try { controller.enqueue(encoder.encode(s)); } catch { cleanup(); }
      };
      const unsubscribe = subscribe(me.id, { send: (e) => write(`data: ${JSON.stringify(e)}\n\n`), close: () => cleanup() });
      // Detak menjaga koneksi melewati proxy sekaligus memutus akun yang diblokir atau sesi yang dicabut.
      const beat = setInterval(async () => {
        const u = await db.user.findUnique({ where: { id: me.id }, select: { status: true, sessionVersion: true } }).catch(() => undefined);
        if (u === null || (u && (u.status !== "APPROVED" || u.sessionVersion !== me.sessionVersion))) cleanup();
        else write(": detak\n\n");
      }, 25_000);
      cleanup = () => {
        cleanup = () => {};
        clearInterval(beat);
        unsubscribe();
        try { controller.close(); } catch { /* sudah tertutup */ }
      };
      req.signal.addEventListener("abort", () => cleanup());
      write("retry: 3000\n\n");
    },
    cancel() { cleanup(); },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
}
