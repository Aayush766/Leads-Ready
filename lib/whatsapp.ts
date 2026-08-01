// WhatsApp Cloud API sender (https://developers.facebook.com/docs/whatsapp/cloud-api).
// Optional: without WHATSAPP_TOKEN + WHATSAPP_PHONE_ID set, outreach falls back
// to the manual wa.me hand-off link in the UI, which always works.
//
// IMPORTANT real-world constraint: Meta only allows freeform text messages like
// the ones this app drafts within an open 24-hour customer service window
// (i.e. the lead messaged you first). A business-initiated *first* message to
// someone who has never contacted you needs a pre-approved message template.
// This integration is best used for day-3 follow-ups / replies within an
// open window; first-touch sends will be rejected by Meta unless you've set
// up a template and swap the payload below to use it.

const WA_TOKEN = process.env.WHATSAPP_TOKEN;
const WA_PHONE_ID = process.env.WHATSAPP_PHONE_ID;
const WA_VERSION = process.env.WHATSAPP_API_VERSION ?? "v21.0";

export function whatsappConfigured(): boolean {
  return !!WA_TOKEN && !!WA_PHONE_ID;
}

export async function sendWhatsAppMessage(to: string, text: string): Promise<void> {
  if (!whatsappConfigured()) {
    throw new Error("WhatsApp Business API is not configured.");
  }
  const digits = to.replace(/\D/g, "");
  const res = await fetch(`https://graph.facebook.com/${WA_VERSION}/${WA_PHONE_ID}/messages`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${WA_TOKEN}`,
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: digits,
      type: "text",
      text: { body: text, preview_url: false },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`WhatsApp send failed (${res.status}): ${body.slice(0, 200)}`);
  }
}
