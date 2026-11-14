import { NextRequest, NextResponse } from "next/server";
import { SETUP_STEPS, runSetupStep } from "@/lib/modelSetup";
import { isAllowedOrg } from "@/lib/salesforce";
import { SESSION_COOKIE, SfSession, cookieOptions, seal, unseal } from "@/lib/session";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const session = unseal<SfSession>(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "Connect a Salesforce org first." }, { status: 401 });
  if (!isAllowedOrg(session)) return NextResponse.json({ error: "Practice objects can only be set up in Developer Edition orgs and sandboxes." }, { status: 403 });
  const { step } = (await req.json()) as { step?: number };
  if (typeof step !== "number" || step < 0 || step >= SETUP_STEPS) return NextResponse.json({ error: "Unknown setup step." }, { status: 400 });
  try {
    const { message, session: next } = await runSetupStep(session, step);
    const res = NextResponse.json({ message, step, steps: SETUP_STEPS });
    if (next !== session) res.cookies.set(SESSION_COOKIE, seal(next), { ...cookieOptions, maxAge: 60 * 60 * 24 * 30 });
    return res;
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, step }, { status: 502 });
  }
}
