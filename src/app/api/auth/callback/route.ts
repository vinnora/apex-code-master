import { NextRequest, NextResponse } from "next/server";
import { config, describeOrg, isAllowedOrg, tokenRequest } from "@/lib/salesforce";
import { OAUTH_COOKIE, SESSION_COOKIE, SfSession, cookieOptions, seal, unseal } from "@/lib/session";

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const pending = unseal<{ verifier: string; state: string; returnTo: string }>(req.cookies.get(OAUTH_COOKIE)?.value);
  const back = (q: string, to = pending?.returnTo || "/") => {
    const res = NextResponse.redirect(new URL(`${to}${to.includes("?") ? "&" : "?"}${q}`, req.url));
    res.cookies.delete(OAUTH_COOKIE);
    return res;
  };

  if (params.get("error")) return back(`auth=error&reason=${encodeURIComponent(params.get("error_description") || params.get("error")!)}`);
  if (!pending || params.get("state") !== pending.state) return back("auth=error&reason=Sign-in%20expired.%20Try%20again.");

  try {
    const t = await tokenRequest({
      grant_type: "authorization_code",
      code: params.get("code") || "",
      redirect_uri: config().callbackUrl,
      code_verifier: pending.verifier,
    });
    const info = await describeOrg(t.access_token, t.instance_url);
    const session: SfSession = {
      accessToken: t.access_token,
      refreshToken: t.refresh_token,
      instanceUrl: t.instance_url,
      ...info,
    };
    if (!isAllowedOrg(session)) {
      return back(`auth=error&reason=${encodeURIComponent(`This is a ${info.orgType ?? "production"} org. Connect a Developer Edition org, Trailhead playground or sandbox.`)}`);
    }
    const res = back("auth=ok");
    res.cookies.set(SESSION_COOKIE, seal(session), { ...cookieOptions, maxAge: 60 * 60 * 24 * 30 });
    return res;
  } catch (e) {
    return back(`auth=error&reason=${encodeURIComponent((e as Error).message)}`);
  }
}
