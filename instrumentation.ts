export async function register() {
  // Only run in the real Node server process (not the edge runtime, and not
  // during `next build`).
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.DISABLE_CRON === "true") return;

  const cron = await import("node-cron");
  const { runAutoScrapeJob, runFollowupJob } = await import("@/lib/cronJobs");

  // Auto-scrape: once a day at 4am UTC. (Fine-grained per-hour config lives
  // in the auto-scrape settings doc; this just ticks daily and the job
  // itself checks whether it's enabled.)
  cron.schedule("0 4 * * *", async () => {
    try {
      await runAutoScrapeJob();
    } catch (e) {
      console.error("[cron] auto-scrape failed:", e);
    }
  });

  // Day-3 follow-ups: check every hour so sends land close to the 3-day mark
  // without needing second-level precision.
  cron.schedule("0 * * * *", async () => {
    try {
      await runFollowupJob();
    } catch (e) {
      console.error("[cron] follow-up job failed:", e);
    }
  });

  console.log("[instrumentation] Cron jobs registered: auto-scrape (daily), follow-ups (hourly)");
}
