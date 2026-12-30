import { pushPublicKey, removePushSubscription, savePushSubscription } from "@/actions/notifications";

const OFF = "notifikasi-dimatikan";
export type PushState = "memuat" | "tidak-didukung" | "pasang-dulu" | "ditolak" | "mati" | "aktif";

const registration = () =>
  Promise.race([navigator.serviceWorker.ready, new Promise<null>((r) => setTimeout(() => r(null), 5000))]);
const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export async function pushState(): Promise<PushState> {
  if (!supported()) return /iphone|ipad/i.test(navigator.userAgent) ? "pasang-dulu" : "tidak-didukung";
  if (Notification.permission === "denied") return "ditolak";
  const reg = await registration();
  if (!reg) return "tidak-didukung";
  return Notification.permission === "granted" && (await reg.pushManager.getSubscription()) ? "aktif" : "mati";
}

const decode = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function subscribe() {
  const reg = await registration();
  if (!reg) throw new Error("Aplikasi belum siap. Muat ulang halaman lalu coba lagi.");
  const key = decode(await pushPublicKey());
  let sub = await reg.pushManager.getSubscription();
  const old = sub?.options.applicationServerKey && new Uint8Array(sub.options.applicationServerKey);
  // Kunci server berganti (misalnya database baru): langganan lama tidak berlaku lagi.
  if (sub && old && old.some((v, i) => v !== key[i])) { await sub.unsubscribe(); sub = null; }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const r = await savePushSubscription(JSON.parse(JSON.stringify(sub)));
  if (!r.ok) { await sub.unsubscribe(); throw new Error(r.error); }
}

/** Harus dipanggil langsung dari ketukan pengguna, karena browser hanya mengizinkan permintaan izin saat itu. */
export async function enablePush() {
  if ((await Notification.requestPermission()) !== "granted") return false;
  localStorage.removeItem(OFF);
  await subscribe();
  return true;
}

export async function disablePush(remember = true) {
  if (remember) localStorage.setItem(OFF, "1");
  if (!supported()) return;
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  if (!sub) return;
  await removePushSubscription(sub.endpoint).catch(() => {});
  await sub.unsubscribe();
}

export async function syncPush() {
  if (supported() && Notification.permission === "granted" && !localStorage.getItem(OFF)) await subscribe();
}
