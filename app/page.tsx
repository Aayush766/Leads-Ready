"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Stepper } from "@/components/Stepper";
import { Overview, type ActivityEvent } from "@/components/Overview";
import { OutreachLog } from "@/components/OutreachLog";
import { Phase1Scrape } from "@/components/Phase1Scrape";
import { Phase2Audit } from "@/components/Phase2Audit";
import { Phase3Rank } from "@/components/Phase3Rank";
import { Phase4Build } from "@/components/Phase4Build";
import { Phase5Outreach } from "@/components/Phase5Outreach";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { scoreLead } from "@/lib/scoring";
import type { Lead, AuditResult } from "@/lib/types";
import { 
  Sparkles, 
  LogOut, 
  Wifi, 
  WifiOff, 
  LayoutDashboard, 
  Bell, 
  ChevronRight,
  UserCheck,
  Building2
} from "lucide-react";
import { toast } from "sonner";

export default function Page() {
  const router = useRouter();
  const [phase, setPhase] = useState(0);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [audits, setAudits] = useState<Record<string, AuditResult>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [followupsDue, setFollowupsDue] = useState(0);

  // Hydrate user session & persisted leads from server
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setUserName(d.user?.name ?? d.user?.email ?? null))
      .catch(() => router.replace("/login"));

    fetch("/api/leads")
      .then((r) => r.json())
      .then((d) => {
        if (d.leads?.length) setLeads(d.leads);
        if (d.audits) setAudits(d.audits);
      })
      .catch(() => {});
  }, [router]);

  // Real-time EventSource listener
  useEffect(() => {
    const es = new EventSource("/api/events");
    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false);
    es.onmessage = (msg) => {
      try {
        const event = JSON.parse(msg.data);
        const pushActivity = (entry: Omit<ActivityEvent, "id" | "time">) =>
          setActivity((prev) => [{ ...entry, id: `${Date.now()}-${Math.random()}`, time: Date.now() }, ...prev].slice(0, 30));

        if (event.type === "leads_scraped") {
          toast.success(`${event.count} new lead${event.count === 1 ? "" : "s"} scraped (${event.source})`);
          pushActivity({ label: "Leads scraped", detail: `${event.count} new from ${event.source}`, kind: "scrape" });
          fetch("/api/leads")
            .then((r) => r.json())
            .then((d) => {
              if (d.leads) setLeads(d.leads);
              if (d.audits) setAudits(d.audits);
            });
        } else if (event.type === "outreach_sent") {
          toast.success(`Outreach sent to ${event.leadName} (${event.channel})`);
          pushActivity({ label: "Outreach sent", detail: `to ${event.leadName} via ${event.channel}`, kind: "outreach" });
        } else if (event.type === "followup_sent") {
          toast.info(`Day-3 follow-up auto-sent to ${event.leadName}`);
          pushActivity({ label: "Follow-up sent", detail: `to ${event.leadName}`, kind: "followup" });
        } else if (event.type === "scrape_error") {
          toast.error(event.message);
          pushActivity({ label: "Error", detail: event.message, kind: "error" });
        }
      } catch {
        // Heartbeat / ping events
      }
    };
    return () => es.close();
  }, []);

  // Poll for due follow-ups
  useEffect(() => {
    function refresh() {
      fetch("/api/outreach")
        .then((r) => r.json())
        .then((d) => setFollowupsDue((d.items ?? []).filter((i: { isDue: boolean }) => i.isDue).length))
        .catch(() => {});
    }
    refresh();
    const id = setInterval(refresh, 60_000);
    return () => clearInterval(id);
  }, [activity.length]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  const completed = useMemo(() => {
    const s = new Set<number>();
    if (leads.length > 0) s.add(1);
    if (Object.keys(audits).length > 0) s.add(2);
    if (selectedId) {
      s.add(3);
      s.add(4);
    }
    return s;
  }, [leads, audits, selectedId]);

  const selectedRanked = useMemo(() => {
    if (!selectedId) return null;
    const lead = leads.find((l) => l.id === selectedId);
    const audit = audits[selectedId];
    if (!lead || !audit) return null;
    return scoreLead(lead, audit);
  }, [selectedId, leads, audits]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/20">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-primary focus:text-primary-foreground focus:px-4 focus:py-2 focus:rounded-md focus:shadow-lg focus:text-sm font-medium transition-all"
      >
        Skip to content
      </a>

      {/* Top Application Header */}
      <header className="border-b border-border/60 bg-background/80 backdrop-blur-md sticky top-0 z-40 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          
          {/* App Branding */}
          <button
            type="button"
            onClick={() => setPhase(0)}
            className="group flex items-center gap-3 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 p-1 -ml-1 transition-all"
            aria-label="Go to main dashboard"
          >
            <div className="h-9 w-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-200">
              <Sparkles className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <div className="font-display text-base font-semibold leading-none tracking-tight flex items-center gap-1.5">
                LeadLaunch
                <Badge variant="outline" className="text-[10px] font-mono font-normal py-0 px-1.5 h-4 border-border">v2.4</Badge>
              </div>
              <div className="text-[10px] text-muted-foreground leading-tight tracking-wider uppercase font-medium mt-1">
                Automation Pipeline Engine
              </div>
            </div>
          </button>

          {/* Controls & User Context */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live SSE Network Badge */}
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted/50 border border-border/50 text-[11px] font-medium text-muted-foreground">
              {live ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <Wifi className="h-3 w-3 text-emerald-500 ml-0.5" />
                  <span className="text-foreground">Live Stream</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 text-muted-foreground" />
                  <span>Connecting...</span>
                </>
              )}
            </div>

            {userName && (
              <div className="hidden sm:flex items-center gap-2 pl-2 pr-1 border-l border-border/60 text-xs text-muted-foreground">
                <span className="font-medium text-foreground max-w-[120px] truncate">{userName}</span>
              </div>
            )}

            {/* View Switching Navigation */}
            <div className="flex items-center gap-1 border-l border-border/60 pl-2">
              <Button 
                variant={phase === 0 ? "secondary" : "ghost"} 
                size="sm" 
                onClick={() => setPhase(0)}
                className="h-8 text-xs gap-1.5 font-medium"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Overview</span>
              </Button>

              <Button 
                variant={phase === 6 ? "secondary" : "ghost"} 
                size="sm" 
                onClick={() => setPhase(6)} 
                className="relative h-8 text-xs gap-1.5 font-medium"
              >
                <Bell className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Follow-ups</span>
                {followupsDue > 0 && (
                  <span className="ml-0.5 h-4 min-w-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] leading-4 text-center font-mono font-semibold tabular-nums">
                    {followupsDue}
                  </span>
                )}
              </Button>

              <Button 
                variant="ghost" 
                size="sm" 
                onClick={logout}
                className="h-8 w-8 sm:w-auto px-0 sm:px-2.5 text-xs text-muted-foreground hover:text-foreground"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5 sm:mr-1.5" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Pipeline Stepper Navigation */}
        {phase > 0 && (
          <div className="border-t border-border/40 bg-muted/20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5">
              <Stepper current={phase} completed={completed} onJump={(n) => setPhase(n)} />
            </div>
          </div>
        )}

        {/* Selected Prospect Ribbon Bar for Phase 3 - Phase 5 */}
        {phase >= 3 && phase <= 5 && selectedRanked && (
          <div className="border-t border-border/40 bg-primary/5 py-1.5 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 truncate">
                <span className="text-muted-foreground font-medium uppercase tracking-wider text-[10px]">Active Prospect:</span>
                <span className="font-semibold text-foreground flex items-center gap-1">
                  <Building2 className="h-3 w-3 text-primary" />
                  {selectedRanked.name}
                </span>
                <Badge variant="outline" className="text-[10px] py-0 h-4 bg-background border-primary/30">
                  Score: {selectedRanked.score}/100
                </Badge>
              </div>
              <Button 
                variant="link" 
                size="sm" 
                onClick={() => setPhase(3)} 
                className="h-auto p-0 text-xs text-primary font-medium hover:underline flex items-center gap-1"
              >
                Change lead
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Workspace */}
      <main id="main" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6" tabIndex={-1}>
        <AnimatePresence mode="wait">
          <motion.div
            key={phase}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="w-full h-full"
          >
            {phase === 0 && (
              <Overview 
                key="overview" 
                activity={activity} 
                live={live} 
                onStart={() => setPhase(1)} 
                onOpenFollowups={() => setPhase(6)} 
              />
            )}
            {phase === 6 && (
              <OutreachLog key="followups" onPrev={() => setPhase(0)} />
            )}
            {phase === 1 && (
              <Phase1Scrape
                key="p1"
                leads={leads}
                setLeads={setLeads}
                onNext={() => setPhase(2)}
              />
            )}
            {phase === 2 && (
              <Phase2Audit
                key="p2"
                leads={leads}
                audits={audits}
                setAudits={setAudits}
                onNext={() => setPhase(3)}
                onPrev={() => setPhase(1)}
              />
            )}
            {phase === 3 && (
              <Phase3Rank
                key="p3"
                leads={leads}
                audits={audits}
                selectedId={selectedId}
                setSelectedId={setSelectedId}
                onNext={() => setPhase(4)}
                onPrev={() => setPhase(2)}
              />
            )}
            {phase === 4 && (
              <Phase4Build
                key="p4"
                selected={selectedRanked}
                onNext={() => setPhase(5)}
                onPrev={() => setPhase(3)}
              />
            )}
            {phase === 5 && (
              <Phase5Outreach
                key="p5"
                selected={selectedRanked}
                onPrev={() => setPhase(4)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}