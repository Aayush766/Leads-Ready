import { NextResponse } from "next/server";
import { leadsCol, auditsCol } from "@/lib/db";
import type { AuditResult } from "@/lib/types";

export async function GET() {
  const leads = await leadsCol();
  const audits = await auditsCol();

  const leadDocs = await leads.find({}).sort({ createdAt: -1 }).limit(500).toArray();
  const auditDocs = await audits.find({}).toArray();

  const auditsByLeadId: Record<string, AuditResult> = {};
  for (const a of auditDocs) {
    auditsByLeadId[a.leadId] = a;
  }

  const leads_ = leadDocs.map((doc) => {
    const lead = { ...doc } as Partial<typeof doc>;
    delete lead._id;
    delete lead.createdAt;
    delete lead.source;
    return lead;
  });

  return NextResponse.json({ leads: leads_, audits: auditsByLeadId });
}
