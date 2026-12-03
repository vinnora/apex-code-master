import type { SfSession } from "./session";

export const API_VERSION = "62.0";
// Users sign in on Salesforce's own login page: login.salesforce.com for Developer Edition and
// Trailhead orgs, test.salesforce.com for sandboxes.
export const LOGIN_HOSTS = {
  production: "https://login.salesforce.com",
  sandbox: "https://test.salesforce.com",
} as const;
export type LoginEnv = keyof typeof LOGIN_HOSTS;
export const loginHostFor = (env: string | null | undefined) => (env === "sandbox" ? LOGIN_HOSTS.sandbox : LOGIN_HOSTS.production);

export function config() {
  const clientId = process.env.SF_CLIENT_ID;
  const clientSecret = process.env.SF_CLIENT_SECRET;
  const callbackUrl = process.env.SF_CALLBACK_URL;
  if (!clientId || !callbackUrl) throw new Error("SF_CLIENT_ID and SF_CALLBACK_URL must be set.");
  return { clientId, clientSecret, callbackUrl };
}

export async function tokenRequest(params: Record<string, string>, loginHost: string = LOGIN_HOSTS.production) {
  const { clientId, clientSecret } = config();
  const body = new URLSearchParams({ client_id: clientId, ...(clientSecret ? { client_secret: clientSecret } : {}), ...params });
  const res = await fetch(`${loginHost}/services/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error_description || json.error || "Token request failed");
  return json as { access_token: string; refresh_token?: string; instance_url: string };
}

export async function describeOrg(accessToken: string, instanceUrl: string) {
  const q = encodeURIComponent("SELECT OrganizationType, IsSandbox FROM Organization");
  const [orgRes, userRes] = await Promise.all([
    fetch(`${instanceUrl}/services/data/v${API_VERSION}/query?q=${q}`, { headers: { Authorization: `Bearer ${accessToken}` } }),
    fetch(`${instanceUrl}/services/oauth2/userinfo`, { headers: { Authorization: `Bearer ${accessToken}` } }),
  ]);
  const org = orgRes.ok ? (await orgRes.json()).records?.[0] : null;
  const user = userRes.ok ? await userRes.json() : null;
  return {
    orgType: org?.OrganizationType as string | undefined,
    isSandbox: Boolean(org?.IsSandbox),
    username: (user?.preferred_username || user?.name) as string | undefined,
    userId: user?.user_id as string | undefined,
  };
}

// Only free practice orgs and sandboxes may run code. Older Developer Edition orgs and
// Trailhead playgrounds report "Developer Edition"; newer free Developer Edition sign-ups
// report "Base Edition". Paid production editions (Professional, Enterprise, Unlimited...) stay blocked.
const PRACTICE_ORG_TYPES = new Set(["Developer Edition", "Base Edition"]);
export const isAllowedOrg = (s: SfSession) => s.isSandbox || PRACTICE_ORG_TYPES.has(s.orgType ?? "");

const xmlEscape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const xmlUnescape = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? xmlUnescape(m[1]) : undefined;
};

export class SessionExpired extends Error {}

export interface AnonResult {
  compiled: boolean;
  success: boolean;
  compileProblem?: string;
  exceptionMessage?: string;
  line?: number;
}

export async function soapExecute(session: Pick<SfSession, "accessToken" | "instanceUrl">, code: string): Promise<AnonResult> {
  const envelope = `<?xml version="1.0" encoding="UTF-8"?>
<env:Envelope xmlns:env="http://schemas.xmlsoap.org/soap/envelope/" xmlns:apex="http://soap.sforce.com/2006/08/apex">
<env:Header><apex:SessionHeader><apex:sessionId>${xmlEscape(session.accessToken)}</apex:sessionId></apex:SessionHeader></env:Header>
<env:Body><apex:executeAnonymous><apex:String>${xmlEscape(code)}</apex:String></apex:executeAnonymous></env:Body>
</env:Envelope>`;
  const res = await fetch(`${session.instanceUrl}/services/Soap/s/${API_VERSION}`, {
    method: "POST",
    headers: { "Content-Type": "text/xml; charset=UTF-8", SOAPAction: '""' },
    body: envelope,
  });
  const xml = await res.text();
  if (!res.ok) {
    if (xml.includes("INVALID_SESSION_ID")) throw new SessionExpired();
    throw new Error(tag(xml, "faultstring") || `Salesforce returned HTTP ${res.status}`);
  }
  const line = Number(tag(xml, "line"));
  return {
    compiled: tag(xml, "compiled") === "true",
    success: tag(xml, "success") === "true",
    compileProblem: tag(xml, "compileProblem"),
    exceptionMessage: tag(xml, "exceptionMessage"),
    line: Number.isFinite(line) ? line : undefined,
  };
}

// Runs anonymous Apex, refreshing the access token once if it has expired.
export async function executeAnonymous(session: SfSession, code: string): Promise<{ result: AnonResult; session: SfSession }> {
  try {
    return { result: await soapExecute(session, code), session };
  } catch (e) {
    if (!(e instanceof SessionExpired) || !session.refreshToken) throw e;
    const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: session.refreshToken }, session.loginHost);
    const next = { ...session, accessToken: t.access_token, instanceUrl: t.instance_url || session.instanceUrl };
    return { result: await soapExecute(next, code), session: next };
  }
}

// REST call against the connected org, refreshing the access token once if it has expired.
export async function sfRest(
  session: SfSession,
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<{ status: number; data: any; session: SfSession }> {
  const call = (s: SfSession) =>
    fetch(`${s.instanceUrl}${path}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${s.accessToken}`, "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  let current = session;
  let res = await call(current);
  if (res.status === 401 && current.refreshToken) {
    const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: current.refreshToken }, current.loginHost);
    current = { ...current, accessToken: t.access_token, instanceUrl: t.instance_url || current.instanceUrl };
    res = await call(current);
  }
  if (res.status === 401) throw new SessionExpired();
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data, session: current };
}

export const sfErrorText = (data: any) =>
  Array.isArray(data) ? data.map((e) => e.message || e.errorCode).join("; ") : data?.message || String(data);
