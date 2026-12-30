import type { Metadata } from "next";
import { AdminNav } from "@/components/nav";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Panel admin" };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <div className="space-y-5"><AdminNav />{children}</div>;
}
