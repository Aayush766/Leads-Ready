"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  FileSearch,
  Send,
  MessageSquareReply,
  IndianRupee,
  Zap,
  ZapOff,
  Radio,
  ArrowRight,
  Sparkles,
  MapPin,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Stats = {
  funnel: { scraped: number; audited: number; outreachSent: number; replied: number };
  totalOpportunity: number;
  avgScore: number;
  noWebsiteCount: number;
  replyRate: number;
  followupSentCount: number;
  pendingFollowups: number;
  byCity: Record<string, number>;
  byChannel: Record<string, number>;
  topOpportunities: { leadId: string; name: string; city: string; value: number; biggestGap: string }[];
  autoScrape: { enabled: boolean; niche: string; city: string; hourUtc: number; lastRunAt: string | null } | null;
};

export type ActivityEvent = { id: string; label: string; detail: string; time: number; kind: "scrape" | "outreach" | "followup" | "error" };

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function Overview({
  activity,
  live,
  onStart,
  onOpenFollowups,
}: {
  activity: ActivityEvent[];
  live: boolean;
  onStart: () => void;
  onOpenFollowups: () => void;
}) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/stats")
      .then((r) => r.json())
      .then((d) => !cancelled && setStats(d))
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // Re-pull whenever new live activity arrives so numbers stay current.
  }, [activity.length]);

  const funnelStages = useMemo(() => {
    const f = stats?.funnel ?? { scraped: 0, audited: 0, outreachSent: 0, replied: 0 };
    const max = Math.max(1, f.scraped);
    return [
      { label: "Scraped", value: f.scraped, icon: Search, pct: 100 },
      { label: "Audited", value: f.audited, icon: FileSearch, pct: Math.round((f.audited / max) * 100) },
      { label: "Outreach sent", value: f.outreachSent, icon: Send, pct: Math.round((f.outreachSent / max) * 100) },
      { label: "Replied", value: f.replied, icon: MessageSquareReply, pct: Math.round((f.replied / max) * 100) },
    ];
  }, [stats]);

  const cityRows = useMemo(() => {
    const entries = Object.entries(stats?.byCity ?? {}).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...entries.map(([, v]) => v));
    return entries.slice(0, 6).map(([city, count]) => ({ city, count, pct: Math.round((count / max) * 100) }));
  }, [stats]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="max-w-7xl mx-auto px-4 sm:px-6 pb-24"
    >
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground flex items-center gap-1.5">
            <Radio className={cn("h-3 w-3", live ? "text-[color:var(--chart-2)]" : "text-muted-foreground")} />
            {live ? "Live pipeline" : "Connecting"}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl text-foreground leading-[1.05] mt-1">Command center</h1>
          <p className="text-muted-foreground mt-3 text-base max-w-2xl leading-relaxed">
            Everything the pipeline has scraped, audited, and reached out to — updating itself while auto-scrape and follow-ups run in the background.
          </p>
        </div>
        <Button onClick={onStart} className="h-11 px-5 transition-transform duration-150 active:scale-[0.98]">
          Start a new run <ArrowRight className="h-4 w-4 ml-1.5" strokeWidth={1.75} />
        </Button>
      </header>

      {stats && stats.pendingFollowups > 0 && (
        <button
          type="button"
          onClick={onOpenFollowups}
          className="w-full mb-6 flex items-center justify-between gap-3 rounded-xl border border-accent bg-accent/40 px-4 py-3 text-left transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="text-sm">
            <span className="font-medium">{stats.pendingFollowups}</span> follow-up{stats.pendingFollowups === 1 ? "" : "s"} waiting on a reply or due soon.
          </span>
          <span className="text-xs uppercase tracking-[0.12em] text-muted-foreground flex items-center gap-1">
            View log <ArrowRight className="h-3 w-3" />
          </span>
        </button>
      )}

      {loading && !stats ? (
        <div className="grid md:grid-cols-5 gap-4 mb-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <Kpi icon={Search} label="Leads scraped" value={String(stats?.funnel.scraped ?? 0)} />
          <Kpi icon={FileSearch} label="Audited" value={String(stats?.funnel.audited ?? 0)} sub={`avg score ${stats?.avgScore ?? 0}`} />
          <Kpi icon={Send} label="Outreach sent" value={String(stats?.funnel.outreachSent ?? 0)} sub={`${stats?.pendingFollowups ?? 0} follow-ups pending`} />
          <Kpi icon={MessageSquareReply} label="Reply rate" value={`${Math.round((stats?.replyRate ?? 0) * 100)}%`} sub={`${stats?.funnel.replied ?? 0} replied`} />
          <Kpi icon={IndianRupee} label="Revenue opportunity" value={inr(stats?.totalOpportunity ?? 0)} sub="est. / month across audited leads" accent />
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4 mb-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Pipeline funnel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3">
              {funnelStages.map((stage, i) => (
                <div key={stage.label} className="flex items-center gap-3">
                  <div className="w-32 shrink-0 flex items-center gap-2 text-sm text-muted-foreground">
                    <stage.icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {stage.label}
                  </div>
                  <div className="flex-1 h-8 rounded-md bg-muted overflow-hidden relative">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(3, stage.pct)}%` }}
                      transition={{ duration: 0.7, ease: "easeOut", delay: i * 0.08 }}
                      className={cn(
                        "h-full rounded-md flex items-center justify-end px-2.5",
                        i === 0 ? "bg-primary" : i === funnelStages.length - 1 ? "bg-[color:var(--chart-2)]" : "bg-primary/70",
                      )}
                    >
                      <span className="font-mono text-xs tabular-nums text-primary-foreground">{stage.value}</span>
                    </motion.div>
                  </div>
                </div>
              ))}
            </div>
            {stats && stats.funnel.scraped === 0 && (
              <div className="text-center py-8 text-sm text-muted-foreground">No leads yet — start a run to populate the pipeline.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Auto-pilot</CardTitle>
            {stats?.autoScrape?.enabled ? (
              <Badge variant="secondary" className="gap-1"><Zap className="h-3 w-3" /> On</Badge>
            ) : (
              <Badge variant="outline" className="gap-1 text-muted-foreground"><ZapOff className="h-3 w-3" /> Off</Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {stats?.autoScrape?.enabled ? (
              <>
                <div className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 mt-0.5 text-muted-foreground" />
                  <span>
                    <span className="font-medium">{stats.autoScrape.niche}</span> in {stats.autoScrape.city}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="h-3.5 w-3.5 mt-0.5 text-muted-foreground" />
                  <span>
                    Runs daily at {String(stats.autoScrape.hourUtc).padStart(2, "0")}:00 UTC
                    {stats.autoScrape.lastRunAt && (
                      <> · last ran {new Date(stats.autoScrape.lastRunAt).toLocaleString()}</>
                    )}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Sparkles className="h-3.5 w-3.5 mt-0.5 text-muted-foreground" />
                  <span>Day-3 follow-ups checked hourly — sent automatically unless a lead replies.</span>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground">
                Auto-scrape is off. Turn it on from Phase 1 to keep new leads flowing in daily without clicking anything.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mb-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Biggest revenue opportunities</CardTitle>
          </CardHeader>
          <CardContent>
            {stats && stats.topOpportunities.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.topOpportunities} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--muted)" }}
                      contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                      formatter={(v) => [inr(Number(v)), "Est. lost revenue / mo"]}
                    />
                    <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={22}>
                      {stats.topOpportunities.map((_, i) => (
                        <Cell key={i} fill={i === 0 ? "var(--primary)" : "var(--chart-1)"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="text-center py-12 text-sm text-muted-foreground">Audit some leads to surface revenue opportunities here.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Leads by city</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {cityRows.length > 0 ? (
              cityRows.map((row) => (
                <div key={row.city} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-foreground">{row.city}</span>
                    <span className="font-mono tabular-nums text-muted-foreground">{row.count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${row.pct}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="h-full rounded-full bg-[color:var(--chart-3)]"
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-sm text-muted-foreground">No cities yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          {activity.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">
              Nothing yet — this feed fills in live as leads get scraped, audited, and reached out to.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {activity.map((e) => (
                <li key={e.id} className="flex items-start gap-3 py-2.5 text-sm">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full mt-2 shrink-0",
                      e.kind === "error" ? "bg-[color:var(--destructive)]" : e.kind === "followup" ? "bg-[color:var(--chart-3)]" : "bg-[color:var(--chart-2)]",
                    )}
                  />
                  <div className="flex-1">
                    <span className="font-medium">{e.label}</span>{" "}
                    <span className="text-muted-foreground">{e.detail}</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                    {new Date(e.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: typeof Search;
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <Card className={cn(accent && "ring-primary/25 bg-gradient-to-br from-card to-accent/30")}>
      <CardContent className="pt-2">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
          <Icon className="h-3 w-3" strokeWidth={1.75} />
          {label}
        </div>
        <div className="font-display text-2xl sm:text-3xl mt-1.5 tabular-nums leading-none">{value}</div>
        {sub && <div className="text-[11px] text-muted-foreground mt-1.5">{sub}</div>}
      </CardContent>
    </Card>
  );
}
