import { NextResponse } from "next/server";
import { configCol } from "@/lib/db";

export async function GET() {
  const col = await configCol();
  const doc = await col.findOne({ key: "auto_scrape" } as never);
  return NextResponse.json({
    config: doc ?? { enabled: false, niche: "Dentist", city: "Bandra, Mumbai", count: 12, hourUtc: 4 },
  });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    enabled: boolean;
    niche: string;
    city: string;
    count: number;
    hourUtc: number;
  };

  const col = await configCol();
  await col.updateOne(
    { key: "auto_scrape" } as never,
    { $set: { key: "auto_scrape", ...body } } as never,
    { upsert: true },
  );

  return NextResponse.json({ ok: true });
}
