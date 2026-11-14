import { NextRequest, NextResponse } from "next/server";
import { modelStatus } from "@/lib/modelSetup";
import { SESSION_COOKIE, SfSession, cookieOptions, seal, unseal } from "@/lib/session";

export async function GET(req: NextRequest) {
  const session = unseal<SfSession>(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "Connect a Salesforce org first." }, { status: 401 });
  try {
    const { installed, missing, session: next } = await modelStatus(session);
    const res = NextResponse.json({ installed, missing });
    if (next !== session) res.cookies.set(SESSION_COOKIE, seal(next), { ...cookieOptions, maxAge: 60 * 60 * 24 * 30 });
    return res;
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
