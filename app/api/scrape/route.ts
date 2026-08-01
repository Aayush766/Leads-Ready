import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Lead, ScrapeInput } from "@/lib/types";
import { leadsCol } from "@/lib/db";
import { broadcast } from "@/lib/events";

const APIFY_TOKEN = process.env.APIFY_TOKEN;
const APIFY_ACTOR = process.env.APIFY_ACTOR ?? "compass~crawler-google-places";

async function loadSeed(): Promise<{ leads: Lead[] }> {
  const p = path.join(process.cwd(), "data", "leads-seed.json");
  const raw = await fs.readFile(p, "utf-8");
  const json = JSON.parse(raw);
  return { leads: json.leads as Lead[] };
}

/**
 * Runs the actual scrape (seed fallback or live Apify call) and persists
 * any new leads to MongoDB, deduping on name+address. Shared by the manual
 * "Scrape leads" button and the scheduled auto-scrape cron job.
 */
export async function runScrapeAndPersist(
  input: ScrapeInput,
): Promise<{ source: string; leads: Lead[]; newCount: number; error?: string }> {
  let source = "seed";
  let leads: Lead[] = [];
  let error: string | undefined;

  if (!APIFY_TOKEN) {
    const seed = await loadSeed();
    leads = seed.leads.slice(0, Math.max(1, Math.min(input.count, seed.leads.length)));
  } else {
    try {
      const runRes = await fetch(
        `https://api.apify.com/v2/acts/${APIFY_ACTOR}/run-sync-get-dataset-items?token=${APIFY_TOKEN}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            searchStringsArray: [`${input.niche} in ${input.city}`],
            maxCrawledPlacesPerSearch: input.count,
            language: "en",
          }),
        },
      );
      if (!runRes.ok) throw new Error(`Apify ${runRes.status}`);
      const items = (await runRes.json()) as Array<Record<string, unknown>>;

      leads = items.slice(0, input.count).map((it, i) => ({
        id: `live-${Date.now()}-${String(i + 1).padStart(2, "0")}`,
        name: String(it.title ?? it.name ?? "Unknown"),
        category: String(it.categoryName ?? input.niche),
        address: String(it.address ?? ""),
        city: input.city,
        phone: it.phone ? String(it.phone) : undefined,
        whatsapp: it.phone ? String(it.phone) : undefined,
        email: undefined,
        website: it.website ? String(it.website) : undefined,
        rating: typeof it.totalScore === "number" ? (it.totalScore as number) : undefined,
        reviewsCount: typeof it.reviewsCount === "number" ? (it.reviewsCount as number) : undefined,
        lat: typeof (it.location as { lat?: number })?.lat === "number" ? (it.location as { lat: number }).lat : 19.06,
        lng: typeof (it.location as { lng?: number })?.lng === "number" ? (it.location as { lng: number }).lng : 72.83,
        photosCount: typeof it.imagesCount === "number" ? (it.imagesCount as number) : undefined,
      }));
      source = "apify";
    } catch (e) {
      error = (e as Error).message;
      const seed = await loadSeed();
      leads = seed.leads.slice(0, input.count);
      source = "seed-fallback";
    }
  }

  // Persist, deduping on name+address so re-scrapes don't create duplicates.
  const col = await leadsCol();
  let newCount = 0;
  for (const lead of leads) {
    const res = await col.updateOne(
      { name: lead.name, address: lead.address },
      { $setOnInsert: { ...lead, createdAt: new Date(), source: source as "seed" | "apify" | "seed-fallback" } },
      { upsert: true },
    );
    if (res.upsertedCount > 0) newCount += 1;
  }

  if (newCount > 0) {
    broadcast({ type: "leads_scraped", count: newCount, source });
  }

  return { source, leads, newCount, error };
}

export async function POST(req: Request) {
  const input = (await req.json()) as ScrapeInput;
  const result = await runScrapeAndPersist(input);
  return NextResponse.json(result);
}
