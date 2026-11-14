import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, SfSession, unseal } from "@/lib/session";

export async function GET(req: NextRequest) {
  const s = unseal<SfSession>(req.cookies.get(SESSION_COOKIE)?.value);
  if (!s) return NextResponse.json({ connected: false });
  return NextResponse.json({
    connected: true,
    username: s.username,
    orgType: s.isSandbox ? "Sandbox" : s.orgType,
    host: new URL(s.instanceUrl).host,
  });
}
