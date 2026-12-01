import { NextRequest, NextResponse } from "next/server";
import { buildScript, interpret, RunMode } from "@/lib/harness";
import { getProblem } from "@/lib/problems";
import { SessionExpired, executeAnonymous, isAllowedOrg } from "@/lib/salesforce";
import { SESSION_COOKIE, SfSession, cookieOptions, seal, unseal } from "@/lib/session";
import { allowSharedRun, executeShared, sharedOrgConfigured } from "@/lib/sharedOrg";

// Compiles or runs a solution. It uses the visitor's own org when they have connected one,
// and the shared practice org otherwise, so nobody has to sign in to try a problem.
export async function POST(req: NextRequest) {
  const session = unseal<SfSession>(req.cookies.get(SESSION_COOKIE)?.value);
  if (session && !isAllowedOrg(session)) {
    return NextResponse.json({ error: "Only Developer Edition orgs and sandboxes can run code." }, { status: 403 });
  }
  if (!session && !sharedOrgConfigured()) {
    return NextResponse.json({ error: "Connect a Salesforce org to run your code.", needsOrg: true }, { status: 401 });
  }

  const { problemId, code, mode: rawMode } = (await req.json()) as { problemId?: string; code?: string; mode?: string };
  const mode: RunMode = rawMode === "compile" ? "compile" : "run";
  const problem = problemId ? getProblem(problemId) : undefined;
  if (!problem) return NextResponse.json({ error: "Unknown problem." }, { status: 404 });
  if (typeof code !== "string" || !code.trim()) return NextResponse.json({ error: "Write some code first." }, { status: 400 });
  if (code.length > 20000) return NextResponse.json({ error: "Your code is longer than 20,000 characters." }, { status: 400 });

  const { script, userLines } = buildScript(code, problem, mode);

  if (!session) {
    const address = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (!allowSharedRun(address)) {
      return NextResponse.json({ error: "That's a lot of runs in one minute. Wait a moment, then run again." }, { status: 429 });
    }
    try {
      return NextResponse.json(interpret(await executeShared(script), userLines));
    } catch (e) {
      const expired = e instanceof SessionExpired;
      return NextResponse.json(
        { error: expired ? "The practice org couldn't be reached. Try again in a moment." : (e as Error).message },
        { status: 502 }
      );
    }
  }

  try {
    const { result, session: next } = await executeAnonymous(session, script);
    const res = NextResponse.json(interpret(result, userLines));
    if (next !== session) res.cookies.set(SESSION_COOKIE, seal(next), { ...cookieOptions, maxAge: 60 * 60 * 24 * 30 });
    return res;
  } catch (e) {
    const expired = e instanceof SessionExpired || /expired|invalid_grant/i.test((e as Error).message);
    const res = NextResponse.json(
      { error: expired ? "Your Salesforce session ended. Connect your org again." : (e as Error).message, needsOrg: expired },
      { status: expired ? 401 : 502 }
    );
    if (expired) res.cookies.delete(SESSION_COOKIE);
    return res;
  }
}
