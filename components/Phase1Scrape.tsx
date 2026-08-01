"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { PhaseShell } from "./PhaseShell";
import { 
  Loader2, 
  MapPin, 
  Phone, 
  Star, 
  Globe, 
  MessageCircle, 
  Mail, 
  Clock, 
  Sparkles,
  ExternalLink,
  Target,
  Zap,
  TrendingUp,
  AlertTriangle,
  Sliders,
  Compass,
  Search,
  Layers,
  CheckCircle2
} from "lucide-react";
import type { Lead, ScrapeInput } from "@/lib/types";
import { toast } from "sonner";

const LeadMap = dynamic(() => import("./LeadMap"), { ssr: false });

export function Phase1Scrape({
  leads,
  setLeads,
  onNext,
  onPrev,
}: {
  leads: Lead[];
  setLeads: (l: Lead[]) => void;
  onNext: () => void;
  onPrev?: () => void;
}) {
  const [input, setInput] = useState<ScrapeInput>({ niche: "Dentist", city: "Bandra, Mumbai", count: 12 });
  const [loading, setLoading] = useState(false);
  const [autoScrape, setAutoScrape] = useState({ enabled: false, hourUtc: 4 });
  const [savingAuto, setSavingAuto] = useState(false);

  useEffect(() => {
    fetch("/api/settings/auto-scrape")
      .then((r) => r.json())
      .then((d) => {
        if (d.config) {
          setInput({ niche: d.config.niche, city: d.config.city, count: d.config.count });
          setAutoScrape({ enabled: d.config.enabled, hourUtc: d.config.hourUtc ?? 4 });
        }
      })
      .catch(() => {});
  }, []);

  async function saveAutoScrape(nextEnabled: boolean) {
    setSavingAuto(true);
    try {
      await fetch("/api/settings/auto-scrape", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...input, enabled: nextEnabled, hourUtc: autoScrape.hourUtc }),
      });
      setAutoScrape((s) => ({ ...s, enabled: nextEnabled }));
      toast.success(nextEnabled ? "Daily scraping automation enabled" : "Scraping automation disabled");
    } catch {
      toast.error("Failed to update auto-scrape schedule");
    } finally {
      setSavingAuto(false);
    }
  }

  async function runScrape() {
    setLoading(true);
    setLeads([]);
    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Scrape failed");
      
      for (let i = 0; i < data.leads.length; i++) {
        await new Promise((r) => setTimeout(r, 80));
        setLeads(data.leads.slice(0, i + 1));
      }
      toast.success(`Successfully discovered ${data.leads.length} leads in ${input.city}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const leadsWithPhone = leads.filter((l) => l.phone).length;
  const leadsNoWebsite = leads.filter((l) => !l.website).length;

  return (
    <PhaseShell
      title="Phase 1 — Scrape Leads"
      subtitle="Extract verified business prospects directly from Google Maps. Intelligence includes phone, email, reviews, and website coverage."
      onPrev={onPrev}
      onNext={onNext}
      nextDisabled={leads.length === 0}
      nextLabel="Audit these leads"
    >
      <div className="space-y-8">
        {/* Top Control Grid */}
        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Scraping Parameters Card */}
          <Card className="lg:col-span-5 relative overflow-hidden border-border/60 bg-card/60 backdrop-blur-xl shadow-2xl shadow-primary/5 transition-all duration-300 flex flex-col justify-between">
            {/* Decorative Background Glows */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -ml-10 -mb-10 pointer-events-none" />
            
            <div>
              <CardHeader className="pb-5 border-b border-border/40 bg-muted/20">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold flex items-center gap-2.5">
                    <div className="p-1.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                      <Target className="h-4 w-4" />
                    </div>
                    Targeting Engine
                  </CardTitle>
                  <Badge variant="outline" className="text-[10px] tracking-wider uppercase font-mono border-primary/30 bg-primary/10 text-primary px-2 py-0.5 shadow-sm">
                    Google Maps API
                  </Badge>
                </div>
                <CardDescription className="text-xs text-muted-foreground mt-1">
                  Configure search scope to extract high-intent localized prospects.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 pt-5">
                <div className="space-y-1.5">
                  <Label htmlFor="niche" className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wider">
                    <Sliders className="h-3 w-3 text-primary" /> Niche / Industry
                  </Label>
                  <Input
                    id="niche"
                    autoComplete="off"
                    value={input.niche}
                    onChange={(e) => setInput({ ...input, niche: e.target.value })}
                    placeholder="e.g. Dentist, HVAC, Law Firm"
                    className="h-10 bg-background/60 border-border/80 text-sm focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:border-primary transition-all shadow-inner"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="city" className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wider">
                    <Compass className="h-3 w-3 text-primary" /> Target Location
                  </Label>
                  <Input
                    id="city"
                    autoComplete="off"
                    value={input.city}
                    onChange={(e) => setInput({ ...input, city: e.target.value })}
                    placeholder="e.g. Bandra, Mumbai or Austin, TX"
                    className="h-10 bg-background/60 border-border/80 text-sm focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:border-primary transition-all shadow-inner"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="count" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Target Lead Volume
                    </Label>
                    <span className="text-[10px] text-muted-foreground/80 font-mono bg-muted px-1.5 py-0.5 rounded border border-border/50">
                      Limit: 25 / run
                    </span>
                  </div>
                  <Input
                    id="count"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={50}
                    value={input.count}
                    onChange={(e) => setInput({ ...input, count: Number(e.target.value) })}
                    className="h-10 bg-background/60 border-border/80 text-sm font-mono focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:border-primary transition-all shadow-inner"
                  />
                </div>

                <Button
                  onClick={runScrape}
                  disabled={loading}
                  className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg shadow-primary/25 hover:shadow-primary/35 transition-all duration-200 active:scale-[0.98] mt-2 group relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Gathering Intelligence...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2 fill-primary-foreground/20 group-hover:rotate-12 transition-transform" /> Start Lead Scraping
                    </>
                  )}
                </Button>
              </CardContent>
            </div>

            {/* KPI Mini-Cards */}
            <div className="px-6 pb-6 pt-2">
              <div className="grid grid-cols-3 gap-2 pt-4 border-t border-border/40">
                <SaaSStat 
                  label="Total Found" 
                  value={leads.length} 
                  icon={TrendingUp}
                  badgeText="Live" 
                />
                <SaaSStat 
                  label="Phone Leads" 
                  value={leadsWithPhone} 
                  icon={Phone} 
                  active={leadsWithPhone > 0} 
                />
                <SaaSStat 
                  label="No Website" 
                  value={leadsNoWebsite} 
                  icon={AlertTriangle} 
                  variant={leadsNoWebsite > 0 ? "warning" : "default"} 
                />
              </div>
            </div>
          </Card>

          {/* Live Map & Recurring Automation Card */}
          <Card className="lg:col-span-7 flex flex-col border-border/60 bg-card/60 backdrop-blur-xl shadow-2xl shadow-primary/5 overflow-hidden">
            <CardHeader className="pb-3 border-b border-border/40 flex-row items-center justify-between space-y-0 bg-muted/20">
              <div>
                <CardTitle className="text-base font-semibold flex items-center gap-2.5">
                  <div className="p-1.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                    <MapPin className="h-4 w-4" />
                  </div>
                  Geographic Intelligence
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground mt-0.5">
                  Real-time geospatial mapping of discovered accounts
                </CardDescription>
              </div>
              <Badge variant="outline" className="font-mono text-[11px] px-2.5 py-1 bg-background/80 border-border/80 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5 inline-block animate-pulse" />
                {leads.length} Markers Active
              </Badge>
            </CardHeader>

            <CardContent className="p-0 flex-1 min-h-[320px] relative bg-muted/30">
              <div className="absolute inset-0">
                <LeadMap leads={leads} />
              </div>
            </CardContent>

            {/* Daily Scrape Automation Footer Bar */}
            <div className="p-4 bg-muted/30 border-t border-border/40 backdrop-blur-md">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-background border border-border/80 text-primary shadow-xs">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold flex items-center gap-2">
                      Recurring Daily Automation
                      {autoScrape.enabled ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15 border-emerald-500/30 text-[10px] h-5 font-normal gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Scheduled
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px] h-5 font-normal text-muted-foreground bg-muted border border-border/50">
                          Disabled
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 max-w-md line-clamp-1">
                      Runs search daily at 04:00 UTC & streams new leads to queue.
                    </p>
                  </div>
                </div>
                <Switch 
                  checked={autoScrape.enabled} 
                  disabled={savingAuto} 
                  onCheckedChange={saveAutoScrape} 
                  className="data-[state=checked]:bg-primary"
                />
              </div>
            </div>
          </Card>
        </div>

        {/* Lead Table View */}
        <Card className="border-border/60 bg-card/60 backdrop-blur-xl shadow-2xl shadow-primary/5 overflow-hidden">
          <CardHeader className="border-b border-border/40 bg-muted/20 py-4 px-6">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold flex items-center gap-2.5">
                  <div className="p-1.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                    <Zap className="h-4 w-4" />
                  </div>
                  Prospect Leads Directory
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground mt-0.5">
                  Review captured business metrics prior to running automated audits.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs font-mono bg-background/80 px-2.5 py-1 border-border/80">
                  <Layers className="h-3 w-3 mr-1 text-muted-foreground" />
                  {leads.length} Records
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/40 border-b border-border/40">
                  <TableRow className="hover:bg-transparent border-border/40">
                    <TableHead className="w-12 text-center text-[10px] uppercase tracking-wider font-bold text-muted-foreground">#</TableHead>
                    <TableHead className="min-w-[240px] text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Company Profile</TableHead>
                    <TableHead className="min-w-[200px] text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Contact Channels</TableHead>
                    <TableHead className="w-[150px] text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Reviews & Score</TableHead>
                    <TableHead className="w-[150px] text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Digital Presence</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence initial={false}>
                    {leads.map((l, i) => (
                      <motion.tr
                        key={l.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25, delay: i * 0.02 }}
                        className="group border-b border-border/30 hover:bg-primary/[0.02] transition-colors"
                      >
                        <TableCell className="text-center text-xs text-muted-foreground/70 font-mono font-medium">
                          {String(i + 1).padStart(2, '0')}
                        </TableCell>
                        
                        <TableCell className="py-3.5">
                          <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                            {l.name}
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1 max-w-sm truncate">
                            <MapPin className="h-3 w-3 shrink-0 text-muted-foreground/50" /> 
                            <span className="truncate">{l.address}</span>
                          </div>
                        </TableCell>

                        <TableCell className="py-3.5 text-xs">
                          <div className="flex flex-col gap-1.5">
                            {l.phone && (
                              <span className="flex items-center gap-1.5 text-foreground/90 font-mono text-[11px]">
                                <Phone className="h-3 w-3 text-muted-foreground/70" /> {l.phone}
                              </span>
                            )}
                            {l.whatsapp && (
                              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
                                <MessageCircle className="h-3 w-3" /> WhatsApp Enabled
                              </span>
                            )}
                            {l.email && (
                              <span className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                                <Mail className="h-3 w-3" /> {l.email}
                              </span>
                            )}
                            {!l.phone && !l.whatsapp && !l.email && (
                              <span className="text-muted-foreground/40 italic text-[11px]">No direct contact</span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="py-3.5">
                          {l.rating ? (
                            <div className="flex items-center gap-2">
                              <div className="inline-flex items-center gap-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-md text-xs font-bold">
                                <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                                {l.rating.toFixed(1)}
                              </div>
                              <span className="text-muted-foreground text-xs font-mono">
                                ({l.reviewsCount})
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground/40 italic">No ratings</span>
                          )}
                        </TableCell>

                        <TableCell className="py-3.5">
                          {l.website ? (
                            <a 
                              href={l.website.startsWith('http') ? l.website : `https://${l.website}`} 
                              target="_blank" 
                              rel="noreferrer"
                              className="inline-flex"
                            >
                              <Badge variant="outline" className="text-xs font-normal gap-1.5 bg-background/50 hover:bg-secondary hover:border-border border-border/70 text-foreground transition-all shadow-2xs">
                                <Globe className="h-3 w-3 text-emerald-500" /> Active Website <ExternalLink className="h-2.5 w-2.5 text-muted-foreground" />
                              </Badge>
                            </a>
                          ) : (
                            <Badge 
                              variant="outline" 
                              className="text-xs font-medium border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 gap-1.5 shadow-2xs"
                            >
                              <AlertTriangle className="h-3 w-3" /> High Opportunity
                            </Badge>
                          )}
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>

              {leads.length === 0 && !loading && (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-3 bg-muted/10">
                  <div className="p-4 rounded-2xl bg-background border border-border/80 text-muted-foreground shadow-sm">
                    <Search className="h-6 w-6 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">Ready to scrape prospects</p>
                    <p className="text-xs text-muted-foreground max-w-sm">
                      Select your target niche and geographical location above to trigger the extraction pipeline.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </PhaseShell>
  );
}

function SaaSStat({ 
  label, 
  value, 
  icon: Icon, 
  active = false,
  variant = "default",
  badgeText
}: { 
  label: string; 
  value: number; 
  icon: React.ElementType; 
  active?: boolean;
  variant?: "default" | "warning";
  badgeText?: string;
}) {
  return (
    <div className={`p-2.5 rounded-xl border transition-all duration-200 ${
      variant === "warning" && value > 0
        ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
        : active 
        ? "bg-primary/10 border-primary/30 text-primary" 
        : "bg-background/40 border-border/60 text-foreground"
    }`}>
      <div className="flex items-center justify-between">
        <span className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground">{label}</span>
        <Icon className={`h-3.5 w-3.5 ${variant === "warning" && value > 0 ? "text-amber-500" : active ? "text-primary" : "text-muted-foreground/70"}`} />
      </div>
      <div className="flex items-baseline justify-between mt-1.5">
        <span className="font-mono text-xl font-extrabold tabular-nums tracking-tight">{value}</span>
        {badgeText && (
          <span className="text-[9px] font-mono text-emerald-500 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20 font-semibold">
            {badgeText}
          </span>
        )}
      </div>
    </div>
  );
}