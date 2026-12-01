import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, SfSession, unseal } from "@/lib/session";
import { sharedOrgConfigured } from "@/lib/sharedOrg";

export async function GET(req: NextRequest) {
  const shared = sharedOrgConfigured();
  const s = unseal<SfSession>(req.cookies.get(SESSION_COOKIE)?.value);
  if (!s) return NextResponse.json({ connected: false, shared });
  return NextResponse.json({
    connected: true,
    shared,
    username: s.username,
    orgType: s.isSandbox ? "Sandbox" : s.orgType,
    host: new URL(s.instanceUrl).host,
  });
}
