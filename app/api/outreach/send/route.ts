import { NextResponse } from "next/server";
import type { RankedLead, OutreachChannel, OutreachLanguage } from "@/lib/types";
import { buildOutreach } from "@/lib/outreach";
import { outreachCol } from "@/lib/db";
import { sendOutreachEmail } from "@/lib/mailer";
import { sendWhatsAppMessage, whatsappConfigured } from "@/lib/whatsapp";
import { broadcast } from "@/lib/events";
import { getSession } from "@/lib/auth";

const FOLLOWUP_DAYS = 3;

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { lead, channel, lang } = (await req.json()) as {
    lead: RankedLead;
    channel: OutreachChannel;
    lang: OutreachLanguage;
  };

  if (!lead) return NextResponse.json({ error: "lead is required" }, { status: 400 });

  const { first, followUp } = buildOutreach(lead, channel, lang);
  let autoSent = false;
  let autoSendError: string | undefined;

  if (channel === "email") {
    if (!lead.email) {
      return NextResponse.json({ error: "This lead has no email address" }, { status: 400 });
    }
    try {
      await sendOutreachEmail(lead.email, first);
      autoSent = true;
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 502 });
    }
  } else if (channel === "whatsapp" && whatsappConfigured()) {
    // Automated via WhatsApp Cloud API when credentials are configured.
    // Soft-fail on error (e.g. outside the 24h session window / no approved
    // template) rather than blocking — the client falls back to the manual
    // wa.me hand-off link so outreach never gets stuck.
    if (lead.whatsapp) {
      try {
        await sendWhatsAppMessage(lead.whatsapp, first);
        autoSent = true;
      } catch (e) {
        autoSendError = (e as Error).message;
        broadcast({ type: "scrape_error", message: `WhatsApp auto-send to ${lead.name} failed, falling back to manual: ${autoSendError}` });
      }
    }
  }
  // Instagram (and WhatsApp without configured credentials) stay manual,
  // opened via the Instagram / wa.me hand-off link in the UI.

  const now = new Date();
  const followupScheduledAt = new Date(now.getTime() + FOLLOWUP_DAYS * 24 * 60 * 60 * 1000);

  const col = await outreachCol();
  await col.updateOne(
    { leadId: lead.id, channel },
    {
      $set: {
        leadId: lead.id,
        channel,
        lang,
        firstMessage: first,
        followUpMessage: followUp,
        sentAt: now,
        followupScheduledAt,
        followupSent: false,
        replied: false,
        sentBy: session.email,
        autoSent,
      },
    },
    { upsert: true },
  );

  if (autoSent) {
    broadcast({ type: "outreach_sent", leadName: lead.name, channel });
  }

  return NextResponse.json({
    ok: true,
    message: first,
    followUp,
    autoSent,
    autoSendError,
    followupScheduledAt,
  });
}
