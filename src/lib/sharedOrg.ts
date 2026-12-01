// The shared practice org lets visitors compile and run code without connecting an org of their own.
// The server signs in to it with the OAuth client credentials flow, as the "Run As" user set on the
// External Client App. Every run is rolled back, exactly as in a visitor's own org.
//
// Anyone can send Apex to this org, so it must be a Developer Edition org kept only for this purpose.

import { AnonResult, SessionExpired, soapExecute } from "./salesforce";

interface Token {
  accessToken: string;
  instanceUrl: string;
}

function settings() {
  const orgUrl = process.env.SF_SHARED_ORG_URL?.trim().replace(/\/+$/, "");
  const clientId = process.env.SF_SHARED_CLIENT_ID || process.env.SF_CLIENT_ID;
  const clientSecret = process.env.SF_SHARED_CLIENT_SECRET || process.env.SF_CLIENT_SECRET;
  if (!orgUrl || !/^https:\/\/[a-z0-9.-]+$/i.test(orgUrl) || !clientId || !clientSecret) return null;
  return { orgUrl, clientId, clientSecret };
}

export const sharedOrgConfigured = () => settings() !== null;

let cached: Token | null = null;

async function signIn(): Promise<Token> {
  const s = settings();
  if (!s) throw new Error("The shared practice org isn't set up on this server.");
  const res = await fetch(`${s.orgUrl}/services/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: s.clientId, client_secret: s.clientSecret }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.access_token) {
    console.error("Shared org sign-in failed:", json?.error, json?.error_description);
    throw new Error("The practice org couldn't be reached. Connect your own Salesforce org to run code, or try again later.");
  }
  cached = { accessToken: json.access_token, instanceUrl: json.instance_url || s.orgUrl };
  return cached;
}

// Runs anonymous Apex in the shared org, signing in again once if the cached token has expired.
export async function executeShared(code: string): Promise<AnonResult> {
  try {
    return await soapExecute(cached ?? (await signIn()), code);
  } catch (e) {
    if (!(e instanceof SessionExpired)) throw e;
    return soapExecute(await signIn(), code);
  }
}

// A small per-address limit on shared runs. It lives in memory, so on serverless hosting it is a
// brake on one busy instance, not a hard guarantee.
const WINDOW_MS = 60_000;
const MAX_RUNS = 20;
const recent = new Map<string, number[]>();

export function allowSharedRun(address: string): boolean {
  const now = Date.now();
  if (recent.size > 5000) {
    for (const [key, times] of recent) if (times.every((t) => now - t > WINDOW_MS)) recent.delete(key);
  }
  const times = (recent.get(address) ?? []).filter((t) => now - t <= WINDOW_MS);
  if (times.length >= MAX_RUNS) {
    recent.set(address, times);
    return false;
  }
  times.push(now);
  recent.set(address, times);
  return true;
}
