"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PhaseShell } from "./PhaseShell";
import { IncompleteState } from "./IncompleteState";
import { Crown, IndianRupee, MessageCircle, Phone, Mail, CheckCircle2, Award, ExternalLink } from "lucide-react";
import type { Lead, AuditResult, RankedLead } from "@/lib/types";
import { scoreLead } from "@/lib/scoring";

export function Phase3Rank({
  leads,
  audits,
  selectedId,
  setSelectedId,
  onNext,
  onPrev,
}: {
  leads: Lead[];
  audits: Record<string, AuditResult>;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  onNext: () => void;
  onPrev: () => void;
}) {
  const ranked: RankedLead[] = useMemo(() => {
    return leads
      .filter((l) => audits[l.id])
      .map((l) => scoreLead(l, audits[l.id]))
      .sort((a, b) => b.score - a.score);
  }, [leads, audits]);

  if (ranked.length === 0) {
    return (
      <PhaseShell
        title="Phase 3 — Ranked prospects"
        subtitle="Conversion score blends site quality, review volume, rating, reachability, and industry fit. Pick one to build for."
        onPrev={onPrev}
        onNext={onNext}
        nextDisabled
        nextLabel="Build website"
      >
        <IncompleteState
          title={leads.length === 0 ? "No leads scraped yet" : "No audits yet"}
          description={
            leads.length === 0
              ? "Phases 1 and 2 haven't been run. After scraping leads and auditing them, this page ranks each by conversion potential and lets you pick one to build for."
              : "Run an audit in Phase 2 first. Once leads have audits, we score them on site quality, review volume, rating, reachability, and industry fit — then sort for highest conversion potential."
          }
          prevPhaseLabel={leads.length === 0 ? "Scrape" : "Audit"}
          onPrev={onPrev}
        />
      </PhaseShell>
    );
  }

  return (
    <PhaseShell
      title="Phase 3 — Ranked prospects"
      subtitle="Conversion score blends site quality, review volume, rating, reachability, and industry fit. Pick one to build for."
      onPrev={onPrev}
      onNext={onNext}
      nextDisabled={!selectedId}
      nextLabel="Build website"
    >
      {/* Top 3 Podium Cards */}
      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        {ranked.slice(0, 3).map((lead, i) => {
          const isSelected = selectedId === lead.id;
          const lostRev = lead.audit?.estLostRevenuePerMonth ?? 0;

          return (
            <motion.div
              key={lead.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08, ease: "easeOut" }}
            >
              <Card
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`Select rank ${i + 1}: ${lead.name}`}
                onClick={() => setSelectedId(lead.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(lead.id);
                  }
                }}
                className={`relative cursor-pointer h-full transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 hover:-translate-y-1 ${
                  isSelected
                    ? "ring-2 ring-primary border-primary bg-primary/[0.02] shadow-md"
                    : "hover:border-primary/40 hover:shadow-sm"
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <Badge
                      variant={i === 0 ? "default" : "secondary"}
                      className="text-[11px] font-medium tracking-wide uppercase gap-1 py-0.5 px-2.5"
                    >
                      {i === 0 ? (
                        <Crown className="h-3 w-3 text-amber-300 fill-amber-300" />
                      ) : (
                        <Award className="h-3 w-3" />
                      )}
                      Rank #{i + 1}
                    </Badge>
                    <div className="flex items-baseline gap-1">
                      <span className="font-display text-3xl font-bold tabular-nums leading-none">
                        {lead.score}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">/100</span>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div>
                    <div className="font-semibold text-base leading-snug flex items-center justify-between gap-2">
                      <span className="truncate">{lead.name}</span>
                      {isSelected && (
                        <CheckCircle2 className="h-4 w-4 text-primary shrink-0" strokeWidth={2.5} />
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                      {lead.address || "Address unavailable"}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
                    <span className="flex items-center text-semibold font-mono tabular-nums">
                      <IndianRupee className="h-3 w-3 text-muted-foreground mr-0.5" strokeWidth={1.5} />
                      {lostRev.toLocaleString("en-IN")}
                      <span className="text-[10px] text-muted-foreground font-sans ml-0.5">/mo lost</span>
                    </span>
                    <span className="text-muted-foreground font-medium">
                      {lead.reviewsCount ?? 0} reviews ({lead.rating?.toFixed(1) ?? "—"}★)
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1 text-muted-foreground">
                    {lead.phone && (
                      <Badge variant="outline" className="h-6 px-1.5 font-normal text-[11px] gap-1">
                        <Phone className="h-3 w-3" strokeWidth={1.5} /> Phone
                      </Badge>
                    )}
                    {lead.whatsapp && (
                      <Badge variant="outline" className="h-6 px-1.5 font-normal text-[11px] gap-1 text-[color:var(--accent-foreground)] border-[color:var(--accent-foreground)]/30">
                        <MessageCircle className="h-3 w-3" strokeWidth={1.5} /> WhatsApp
                      </Badge>
                    )}
                    {lead.email && (
                      <Badge variant="outline" className="h-6 px-1.5 font-normal text-[11px] gap-1">
                        <Mail className="h-3 w-3" strokeWidth={1.5} /> Email
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Full Ranked Table */}
      <Card>
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="text-lg font-medium flex items-center justify-between">
            <span>All Ranked Leads</span>
            <span className="text-xs font-normal text-muted-foreground">
              Showing {ranked.length} scored leads
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead>Business</TableHead>
                  <TableHead className="w-[220px]">Conversion Score</TableHead>
                  <TableHead>Est. Revenue Loss</TableHead>
                  <TableHead>Current Site</TableHead>
                  <TableHead className="text-right pr-6">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ranked.map((lead, i) => {
                  const isSelected = selectedId === lead.id;
                  const lostRev = lead.audit?.estLostRevenuePerMonth ?? 0;

                  return (
                    <TableRow
                      key={lead.id}
                      aria-selected={isSelected}
                      onClick={() => setSelectedId(lead.id)}
                      className={`cursor-pointer transition-colors duration-150 ${
                        isSelected ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/50"
                      }`}
                    >
                      <TableCell className="font-mono text-center font-medium tabular-nums text-muted-foreground">
                        {i + 1}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-sm">{lead.name}</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                          <span>{lead.rating?.toFixed(1) ?? "—"} ★</span>
                          <span>•</span>
                          <span>{lead.reviewsCount ?? 0} reviews</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="relative h-2 flex-1 rounded-full bg-muted overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(100, lead.score)}%` }}
                              transition={{ duration: 0.8, delay: i * 0.03, ease: "easeOut" }}
                              className={`h-full ${
                                lead.score >= 70
                                  ? "bg-primary"
                                  : lead.score >= 40
                                  ? "bg-[color:var(--chart-4)]"
                                  : "bg-muted-foreground"
                              }`}
                            />
                          </div>
                          <span className="font-mono text-sm font-semibold tabular-nums w-8 text-right">
                            {lead.score}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-sm">
                        ₹{lostRev.toLocaleString("en-IN")}
                        <span className="text-xs text-muted-foreground font-sans">/mo</span>
                      </TableCell>
                      <TableCell>
                        {lead.audit?.hasWebsite ? (
                          <Badge variant="secondary" className="text-xs font-normal gap-1">
                            <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                            {lead.audit.pageSpeedScore} PageSpeed
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-xs font-normal text-[color:var(--destructive)] border-[color:var(--destructive)]/40 bg-[color:var(--destructive)]/5"
                          >
                            No Website
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <Button
                          size="sm"
                          variant={isSelected ? "default" : "outline"}
                          className="h-8 text-xs font-medium"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(lead.id);
                          }}
                        >
                          {isSelected ? "Selected" : "Select"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </PhaseShell>
  );
}