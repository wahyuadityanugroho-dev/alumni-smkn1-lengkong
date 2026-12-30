import { ExternalLink, MapPin, MessageCircle, Wallet } from "lucide-react";
import { notFound } from "next/navigation";
import { deleteJob, setJobOpen } from "@/actions/jobs";
import { ActionButton } from "@/components/action-button";
import { BackLink } from "@/components/back-link";
import { PersonRow, Prose, Tag } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { JOB_TYPES } from "@/lib/constants";
import { db } from "@/lib/db";
import { personSelect } from "@/lib/feed";
import { dateShort, salaryRange, waLink } from "@/lib/format";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember();
  const job = await db.job.findUnique({ where: { id: (await params).id }, include: { poster: { select: personSelect } } });
  const manage = job && (job.posterId === me.id || me.role === "ADMIN");
  if (!job || (job.hidden && !manage)) notFound();
  const pay = salaryRange(job.salaryMin, job.salaryMax);
  return (
    <div className="max-w-2xl space-y-4">
      <BackLink href="/lowongan">Bursa kerja</BackLink>
      <article className="panel space-y-5 p-5">
        <div>
          <div className="mb-3 flex gap-2"><Tag tone="biru">{JOB_TYPES[job.type]}</Tag>{!job.isOpen && <Tag tone="merah">Sudah ditutup</Tag>}{job.hidden && <Tag tone="merah">Disembunyikan admin</Tag>}</div>
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight">{job.title}</h1>
          <p className="mt-1 text-lg">{job.company}</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex gap-2"><MapPin className="size-5 text-abu" aria-hidden />{job.location}</li>
            {pay && <li className="flex gap-2"><Wallet className="size-5 text-abu" aria-hidden />{pay} per bulan atau proyek</li>}
          </ul>
        </div>
        <Prose text={job.description} />
        {job.isOpen && (
          <div className="flex flex-wrap gap-2">
            {job.applyWhatsapp && <a className="btn btn-wa" target="_blank" rel="noopener noreferrer" href={waLink(job.applyWhatsapp, `Halo, saya alumni SMKN 1 Lengkong dan tertarik dengan lowongan ${job.title} di ${job.company}.`)}><MessageCircle className="size-5" aria-hidden />Lamar lewat WhatsApp</a>}
            {job.applyUrl && <a className="btn btn-primary" target="_blank" rel="noopener noreferrer nofollow" href={job.applyUrl}><ExternalLink className="size-5" aria-hidden />Buka tautan lamaran</a>}
          </div>
        )}
        <div className="border-t border-garis pt-4">
          <p className="mb-3 text-sm text-abu">Dipasang {dateShort(job.createdAt)} oleh</p>
          <PersonRow person={job.poster} />
        </div>
      </article>
      {manage && (
        <div className="flex flex-wrap gap-2 px-4 sm:px-0">
          <ActionButton action={setJobOpen.bind(null, job.id, !job.isOpen)}>{job.isOpen ? "Tutup lowongan" : "Buka kembali"}</ActionButton>
          <DeleteJob id={job.id} />
        </div>
      )}
    </div>
  );
}

function DeleteJob({ id }: { id: string }) {
  const remove = async () => {
    "use server";
    const r = await deleteJob(id);
    return r.ok ? { ...r, redirectTo: "/lowongan" } : r;
  };
  return <ActionButton action={remove} className="btn btn-danger" confirm={{ title: "Hapus lowongan ini?", body: "Lowongan tidak bisa dikembalikan setelah dihapus.", button: "Hapus" }}>Hapus</ActionButton>;
}
