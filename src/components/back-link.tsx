import { ArrowLeft } from "lucide-react";
import Link from "next/link";
export const BackLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="inline-flex min-h-11 items-center gap-2 px-4 text-sm font-semibold text-abu hover:text-tinta sm:px-0"><ArrowLeft className="size-5" aria-hidden />{children}</Link>
);
