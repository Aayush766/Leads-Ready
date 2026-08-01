import { configCol, leadsCol, outreachCol } from "@/lib/db";
import { runScrapeAndPersist } from "@/app/api/scrape/route";
import { sendOutreachEmail } from "@/lib/mailer";
import { sendWhatsAppMessage, whatsappConfigured } from "@/lib/whatsapp";
import { broadcast } from "@/lib/events";

export async function runAutoScrapeJob() {
  const col = await configCol();
  const config = await col.findOne({ key: "auto_scrape" });

  if (!config?.enabled) return { ran: false, reason: "disabled" };

  const result = await runScrapeAndPersist({
    niche: config.niche,
    city: config.city,
    count: config.count,
  });

  await col.updateOne({ key: "auto_scrape" }, { $set: { lastRunAt: new Date() } });

  return { ran: true, ...result };
}

export async function runFollowupJob() {
  const col = await outreachCol();
  const now = new Date();

  const channels: Array<"email" | "whatsapp"> = whatsappConfigured() ? ["email", "whatsapp"] : ["email"];

  const due = await col
    .find({
      channel: { $in: channels },
      autoSent: true, // only threads we actually auto-sent get an auto follow-up
      followupSent: false,
      replied: false,
      followupScheduledAt: { $lte: now },
    })
    .toArray();

  if (due.length === 0) return { sent: 0 };

  const leads = await leadsCol();
  let sent = 0;

  for (const outreach of due) {
    const lead = await leads.findOne({ id: outreach.leadId });
    if (!lead) continue;

    try {
      if (outreach.channel === "email") {
        if (!lead.email) continue;
        await sendOutreachEmail(lead.email, outreach.followUpMessage);
      } else {
        if (!lead.whatsapp) continue;
        await sendWhatsAppMessage(lead.whatsapp, outreach.followUpMessage);
      }
      await col.updateOne(
        { _id: outreach._id },
        { $set: { followupSent: true, followupSentAt: now } },
      );
      broadcast({ type: "followup_sent", leadName: lead.name });
      sent += 1;
    } catch (e) {
      broadcast({ type: "scrape_error", message: `Follow-up to ${lead.name} failed: ${(e as Error).message}` });
    }
  }

  return { sent };
}
