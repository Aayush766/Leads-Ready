import { getDb } from "./mongodb";
import type { Lead, AuditResult } from "./types";

export type UserDoc = {
  _id?: string;
  email: string;
  passwordHash: string;
  name: string;
  createdAt: Date;
};

export type LeadDoc = Lead & {
  _id?: string;
  createdAt: Date;
  source: "seed" | "apify" | "seed-fallback";
};

export type AuditDoc = AuditResult & {
  _id?: string;
  score?: number;
  createdAt: Date;
};

export type OutreachDoc = {
  _id?: string;
  leadId: string;
  channel: "whatsapp" | "email" | "instagram";
  lang: "english" | "hinglish";
  firstMessage: string;
  followUpMessage: string;
  sentAt: Date;
  followupScheduledAt: Date;
  followupSent: boolean;
  followupSentAt?: Date;
  replied: boolean;
  sentBy: string; // user email
  autoSent?: boolean; // true if sent programmatically (SMTP / WhatsApp Cloud API) vs. manual hand-off
};

export type AutoScrapeConfig = {
  _id?: string;
  key: "auto_scrape";
  enabled: boolean;
  niche: string;
  city: string;
  count: number;
  hourUtc: number; // 0-23, hour of day to run
  lastRunAt?: Date;
};

export async function usersCol() {
  const db = await getDb();
  return db.collection<UserDoc>("users");
}

export async function leadsCol() {
  const db = await getDb();
  return db.collection<LeadDoc>("leads");
}

export async function auditsCol() {
  const db = await getDb();
  return db.collection<AuditDoc>("audits");
}

export async function outreachCol() {
  const db = await getDb();
  return db.collection<OutreachDoc>("outreach");
}

export async function configCol() {
  const db = await getDb();
  return db.collection<AutoScrapeConfig>("config");
}
