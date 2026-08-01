"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { PhaseShell } from "./PhaseShell";
import { MessageCircle, Mail, Camera, ExternalLink, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import type { OutreachChannel } from "@/lib/types";

type OutreachItem = {
  id: string;
  leadId: string;
  leadName: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  channel: OutreachChannel;
  lang: "english" | "hinglish";
  autoSent: boolean;
  sentAt: string;
  followupScheduledAt: string;
  followupSent: boolean;
  followupSentAt: string | null;
  replied: boolean;
  followUpMessage: string;
  isDue: boolean;
};

const CHANNEL_ICON = { whatsapp: MessageCircle, email: Mail, instagram: Camera } as const;

function daysUntil(dateStr: string) {
  const ms = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(ms / (24 * 60 * 60 * 1000));
}

export function OutreachLog({ onPrev }: { onPrev?: () => void }) {
  const [items, setItems] = useState<OutreachItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/outreach")
      .then((r) => r.json())
      .then((d) => setItems(d.items ?? []))
      .catch(() => toast.error("Couldn't load the outreach log"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markReplied(item: OutreachItem) {
    setBusyId(item.id);
    try {
      await fetch("/api/outreach/mark-replied", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ leadId: item.leadId, channel: item.channel }),
      });
      toast.success(`${item.leadName} marked as replied — follow-up cancelled`);
      load();
    } finally {
      setBusyId(null);
    }
  }

  function openManualFollowup(item: OutreachItem) {
    if (item.channel === "whatsapp" && item.whatsapp) {
      const num = item.whatsapp.replace(/\D/g, "");
      window.open(`https://wa.me/${num}?text=${encodeURIComponent(item.followUpMessage)}`, "_blank");
    } else if (item.channel === "email" && item.email) {
      window.open(
        `mailto:${item.email}?subject=${encodeURIComponent("Following up")}&body=${encodeURIComponent(item.followUpMessage)}`,
        "_blank",
      );
    } else if (item.channel === "instagram") {
      window.open("https://instagram.com/", "_blank");
    }
  }

  async function sendFollowup(item: OutreachItem) {
    setBusyId(item.id);
    try {
      openManualFollowup(item);
      await fetch("/api/outreach/mark-followup-sent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ leadId: item.leadId, channel: item.channel }),
      });
      toast.success("Follow-up sent");
      load();
    } finally {
      setBusyId(null);
    }
  }

  const dueCount = items.filter((i) => i.isDue).length;

  return (
    <PhaseShell
      title="Follow-ups"
      subtitle={
        dueCount > 0
          ? `${dueCount} follow-up${dueCount === 1 ? " is" : "s are"} due right now.`
          : "Everyone you've messaged, when, and when their day-3 follow-up lands."
      }
      onPrev={onPrev}
    >
      <Card>
        <CardHeader>
          <CardTitle>Outreach log</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 rounded-md" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lead</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Sent</TableHead>
                    <TableHead>Follow-up</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => {
                    const Icon = CHANNEL_ICON[item.channel];
                    const days = daysUntil(item.followupScheduledAt);
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="font-medium">{item.leadName}</div>
                          <div className="text-xs text-muted-foreground">
                            {item.channel === "email" ? item.email : item.channel === "whatsapp" ? item.whatsapp : "Instagram"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm capitalize">
                            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} /> {item.channel}
                            {item.autoSent && (
                              <Badge variant="secondary" className="text-[10px] normal-case">
                                auto
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{new Date(item.sentAt).toLocaleDateString()}</TableCell>
                        <TableCell className="text-xs">
                          {item.replied
                            ? "—"
                            : item.followupSent
                              ? `Sent ${item.followupSentAt ? new Date(item.followupSentAt).toLocaleDateString() : ""}`
                              : days > 0
                                ? `in ${days}d`
                                : "overdue"}
                        </TableCell>
                        <TableCell>
                          {item.replied ? (
                            <Badge variant="secondary" className="gap-1">
                              <CheckCircle2 className="h-3 w-3" /> Replied
                            </Badge>
                          ) : item.followupSent ? (
                            <Badge variant="outline">Follow-up sent</Badge>
                          ) : item.isDue ? (
                            <Badge variant="destructive">Due now</Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground">
                              Pending
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {!item.replied && !item.followupSent && (
                            <div className="flex justify-end gap-2">
                              {!item.autoSent && item.isDue && (
                                <Button size="sm" variant="outline" disabled={busyId === item.id} onClick={() => sendFollowup(item)}>
                                  {busyId === item.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                                  )}
                                  Send follow-up
                                </Button>
                              )}
                              <Button size="sm" variant="ghost" disabled={busyId === item.id} onClick={() => markReplied(item)}>
                                Mark replied
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {items.length === 0 && (
                <div className="text-center py-12 text-sm text-muted-foreground">
                  No outreach sent yet — messages you send in Phase 5 will show up here with their follow-up status.
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </PhaseShell>
  );
}
