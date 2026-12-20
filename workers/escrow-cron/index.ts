/**
 * ColomBase escrow auto-release cron (P0 backlog #4).
 *
 * Cloudflare Workers Cron Triggers call this worker on a schedule,
 * and it POSTs to the Pages app's release endpoint. The shared secret
 * proves the call came from this worker — the endpoint refuses any
 * unauthenticated sweep.
 *
 * Deploy (from this folder):
 *   npx wrangler secret put CRON_SECRET        # same value as Pages CRON_SECRET
 *   npx wrangler deploy
 *
 * Pages side: set CRON_SECRET too, and
 *   ⎮  CRON_PAGES_URL = https://colombase.pages.dev
 */

export interface Env {
  CRON_SECRET: string;
  CRON_PAGES_URL?: string;
}

export default {
  // Workers `scheduled` handler (Cron Trigger)
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    const base = (env.CRON_PAGES_URL ?? "https://colombase.pages.dev").replace(/\/$/, "");
    const url = `${base}/api/cron/release-escrow`;
    ctx.waitUntil(
      (async () => {
        if (!env.CRON_SECRET) {
          console.error("[escrow-cron] CRON_SECRET is not set on the worker.");
          return;
        }
        const res = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.CRON_SECRET}`,
            "Content-Type": "application/json",
          },
        });
        if (!res.ok) {
          console.error(`[escrow-cron] release sweep failed: HTTP ${res.status}`);
          return;
        }
        const body = await res.json().catch(() => null) as {
          released?: unknown[];
          failed?: unknown[];
        } | null;
        console.log(
          `[escrow-cron] sweep done: ${body?.released?.length ?? 0} released, ${body?.failed?.length ?? 0} failed`
        );
      })()
    );
  },

  // Health check for `wrangler tail` / manual verify (no cron secret needed).
  async fetch(): Promise<Response> {
    return Response.json({ ok: true, service: "colombase-escrow-cron" });
  },
};
