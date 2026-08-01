import { EventEmitter } from "node:events";

export type DashboardEvent =
  | { type: "leads_scraped"; count: number; source: string }
  | { type: "outreach_sent"; leadName: string; channel: string }
  | { type: "followup_sent"; leadName: string }
  | { type: "scrape_error"; message: string };

// A single in-memory emitter shared by all requests in this Node process.
// This works because the app is deployed as one persistent server instance
// (Railway/Render), not as ephemeral serverless functions. For multi-instance
// deployments, swap this for a Mongo change stream or a Redis pub/sub channel.
const globalForEvents = global as typeof globalThis & { _dashboardEmitter?: EventEmitter };

export const dashboardEvents: EventEmitter =
  globalForEvents._dashboardEmitter ?? (globalForEvents._dashboardEmitter = new EventEmitter());

dashboardEvents.setMaxListeners(50);

export function broadcast(event: DashboardEvent) {
  dashboardEvents.emit("event", event);
}
