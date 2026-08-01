import { NextResponse } from "next/server";
import { outreachCol, leadsCol } from "@/lib/db";

export async function GET() {
  const [outreachDocs, leads] = await Promise.all([
    (await outreachCol()).find({}).sort({ sentAt: -1 }).toArray(),
    (await leadsCol()).find({}).toArray(),
  ]);

  const leadById = new Map(leads.map((l) => [l.id, l]));
  const now = Date.now();

  const items = outreachDocs.map((o) => {
    const lead = leadById.get(o.leadId);
    const dueAt = new Date(o.followupScheduledAt).getTime();
    const isDue = !o.followupSent && !o.replied && dueAt <= now;
    return {
      id: String(o._id),
      leadId: o.leadId,
      leadName: lead?.name ?? "Unknown lead",
      phone: lead?.phone ?? null,
      whatsapp: lead?.whatsapp ?? null,
      email: lead?.email ?? null,
      channel: o.channel,
      lang: o.lang,
      autoSent: o.autoSent ?? false,
      sentAt: o.sentAt,
      followupScheduledAt: o.followupScheduledAt,
      followupSent: o.followupSent,
      followupSentAt: o.followupSentAt ?? null,
      replied: o.replied,
      followUpMessage: o.followUpMessage,
      isDue,
    };
  });

  return NextResponse.json({ items });
}
