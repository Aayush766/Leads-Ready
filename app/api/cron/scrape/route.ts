import { NextResponse } from "next/server";
import { runAutoScrapeJob } from "@/lib/cronJobs";

export async function POST(req: Request) {
  const secret = req.headers.get("x-cron-secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await runAutoScrapeJob();
  return NextResponse.json(result);
}
