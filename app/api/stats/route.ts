import { NextResponse } from "next/server";
import { leadsCol, auditsCol, outreachCol, configCol } from "@/lib/db";

export async function GET() {
  const [leads, audits, outreachDocs, autoConfig] = await Promise.all([
    (await leadsCol()).find({}).toArray(),
    (await auditsCol()).find({}).toArray(),
    (await outreachCol()).find({}).toArray(),
    (await configCol()).findOne({ key: "auto_scrape" } as never),
  ]);

  const auditedIds = new Set(audits.map((a) => a.leadId));
  const sentCount = outreachDocs.length;
  const repliedCount = outreachDocs.filter((o) => o.replied).length;
  const followupSentCount = outreachDocs.filter((o) => o.followupSent).length;
  const pendingFollowups = outreachDocs.filter((o) => !o.followupSent && !o.replied).length;

  const totalOpportunity = audits.reduce((sum, a) => sum + (a.estLostRevenuePerMonth || 0), 0);
  const noWebsiteCount = audits.filter((a) => !a.hasWebsite).length;
  const avgScore = audits.length
    ? Math.round(audits.reduce((sum, a) => sum + (a.score ?? 0), 0) / audits.length)
    : 0;

  const byCity: Record<string, number> = {};
  for (const l of leads) byCity[l.city] = (byCity[l.city] ?? 0) + 1;

  const byChannel: Record<string, number> = {};
  for (const o of outreachDocs) byChannel[o.channel] = (byChannel[o.channel] ?? 0) + 1;

  const leadById = new Map(leads.map((l) => [l.id, l]));
  const topOpportunities = [...audits]
    .sort((a, b) => (b.estLostRevenuePerMonth || 0) - (a.estLostRevenuePerMonth || 0))
    .slice(0, 6)
    .map((a) => ({
      leadId: a.leadId,
      name: leadById.get(a.leadId)?.name ?? "Unknown",
      city: leadById.get(a.leadId)?.city ?? "",
      value: a.estLostRevenuePerMonth,
      biggestGap: a.biggestGap,
    }));

  return NextResponse.json({
    funnel: {
      scraped: leads.length,
      audited: auditedIds.size,
      outreachSent: sentCount,
      replied: repliedCount,
    },
    totalOpportunity,
    avgScore,
    noWebsiteCount,
    replyRate: sentCount > 0 ? repliedCount / sentCount : 0,
    followupSentCount,
    pendingFollowups,
    byCity,
    byChannel,
    topOpportunities,
    autoScrape: autoConfig
      ? {
          enabled: autoConfig.enabled,
          niche: autoConfig.niche,
          city: autoConfig.city,
          hourUtc: autoConfig.hourUtc,
          lastRunAt: autoConfig.lastRunAt ?? null,
        }
      : null,
  });
}
