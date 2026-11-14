import { NextRequest, NextResponse } from "next/server";
import { buildScript, interpret } from "@/lib/harness";
import { getProblem } from "@/lib/problems";
import { SessionExpired, executeAnonymous, isAllowedOrg } from "@/lib/salesforce";
import { SESSION_COOKIE, SfSession, cookieOptions, seal, unseal } from "@/lib/session";

export async function POST(req: NextRequest) {
  const session = unseal<SfSession>(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "Connect a Salesforce org to run your code." }, { status: 401 });
  if (!isAllowedOrg(session)) return NextResponse.json({ error: "Only Developer Edition orgs and sandboxes can run code." }, { status: 403 });

  const { problemId, code } = (await req.json()) as { problemId?: string; code?: string };
  const problem = problemId ? getProblem(problemId) : undefined;
  if (!problem) return NextResponse.json({ error: "Unknown problem." }, { status: 404 });
  if (typeof code !== "string" || !code.trim()) return NextResponse.json({ error: "Write some code first." }, { status: 400 });
  if (code.length > 20000) return NextResponse.json({ error: "Your code is longer than 20,000 characters." }, { status: 400 });

  try {
    const { script, userLines } = buildScript(code, problem);
    const { result, session: next } = await executeAnonymous(session, script);
    const res = NextResponse.json(interpret(result, userLines));
    if (next !== session) res.cookies.set(SESSION_COOKIE, seal(next), { ...cookieOptions, maxAge: 60 * 60 * 24 * 30 });
    return res;
  } catch (e) {
    const expired = e instanceof SessionExpired || /expired|invalid_grant/i.test((e as Error).message);
    const res = NextResponse.json(
      { error: expired ? "Your Salesforce session ended. Connect your org again." : (e as Error).message },
      { status: expired ? 401 : 502 }
    );
    if (expired) res.cookies.delete(SESSION_COOKIE);
    return res;
  }
}
