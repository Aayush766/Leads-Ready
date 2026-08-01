import { NextResponse } from "next/server";
import { outreachCol } from "@/lib/db";
import type { OutreachChannel } from "@/lib/types";

export async function POST(req: Request) {
  const { leadId, channel } = (await req.json()) as { leadId?: string; channel?: OutreachChannel };
  if (!leadId || !channel) {
    return NextResponse.json({ error: "leadId and channel are required" }, { status: 400 });
  }
  const col = await outreachCol();
  await col.updateOne({ leadId, channel }, { $set: { followupSent: true, followupSentAt: new Date() } });
  return NextResponse.json({ ok: true });
}
