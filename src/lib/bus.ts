import type { ChatEvent } from "./chat-types";

/**
 * Penyalur event di memori proses. globalThis dipakai karena route handler dan server action
 * dibundel terpisah. Berlaku untuk satu proses Node; mode cluster memerlukan Redis pub/sub.
 */
type Listener = { send: (e: ChatEvent) => void; close: () => void };
const store = globalThis as unknown as { chatBus?: Map<string, Set<Listener>> };
const bus = (store.chatBus ??= new Map());

const MAX_TABS = 8;

export function subscribe(userId: string, listener: Listener) {
  const set = bus.get(userId) ?? new Set<Listener>();
  bus.set(userId, set);
  if (set.size >= MAX_TABS) [...set][0].close();
  set.add(listener);
  return () => {
    set.delete(listener);
    if (!set.size && bus.get(userId) === set) bus.delete(userId);
  };
}

export function publish(userIds: Iterable<string>, event: ChatEvent) {
  for (const id of new Set(userIds)) for (const l of [...(bus.get(id) ?? [])]) l.send(event);
}
