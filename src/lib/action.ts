import { z } from "zod";
import { UploadError } from "./upload";

export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fields?: Record<string, string>;
  redirectTo?: string;
};

export const fail = (error: string, fields?: Record<string, string>): ActionState => ({ error, fields });

export function parseForm<T extends z.ZodType>(schema: T, form: FormData) {
  const raw = Object.fromEntries([...form].filter(([, v]) => typeof v === "string"));
  const r = schema.safeParse(raw);
  if (r.success) return { data: r.data as z.infer<T>, state: null };
  const fields: Record<string, string> = {};
  for (const i of r.error.issues) fields[String(i.path[0])] ??= i.message;
  return { data: null, state: fail("Periksa kembali isian yang ditandai.", fields) };
}

/** Kesalahan unggah menjadi pesan di formulir; kesalahan lain tetap dilempar. */
export async function withUpload(run: () => Promise<ActionState>, field = "photo"): Promise<ActionState> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof UploadError) return fail(e.message, { [field]: e.message });
    throw e;
  }
}
