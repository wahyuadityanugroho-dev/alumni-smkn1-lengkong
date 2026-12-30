import "server-only";
import { db } from "./db";

export async function getCampaigns(where: { id?: string } = {}) {
  const [campaigns, sums] = await Promise.all([
    db.campaign.findMany({ where, orderBy: [{ isOpen: "desc" }, { createdAt: "desc" }] }),
    db.donation.groupBy({
      by: ["campaignId"],
      where: { status: "VERIFIED", ...(where.id && { campaignId: where.id }) },
      _sum: { amount: true },
      _count: true,
    }),
  ]);
  return campaigns.map((c) => {
    const s = sums.find((x) => x.campaignId === c.id);
    return {
      ...c,
      collected: s?._sum.amount ?? 0,
      donorCount: s?._count ?? 0,
      accepting: c.isOpen && (!c.deadline || c.deadline > new Date()),
    };
  });
}
export type CampaignSummary = Awaited<ReturnType<typeof getCampaigns>>[number];
