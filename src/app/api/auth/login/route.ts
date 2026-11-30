import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { config, loginHostFor } from "@/lib/salesforce";
import { OAUTH_COOKIE, cookieOptions, seal } from "@/lib/session";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const requested = params.get("returnTo") || "/";
  const returnTo = requested.startsWith("/") && !requested.startsWith("//") ? requested : "/";
  const loginHost = loginHostFor(params.get("env"));

  try {
    const { clientId, callbackUrl } = config();
    const verifier = crypto.randomBytes(48).toString("base64url");
    const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
    const state = crypto.randomBytes(16).toString("base64url");

    const url = new URL(`${loginHost}/services/oauth2/authorize`);
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: callbackUrl,
      scope: "api refresh_token",
      code_challenge: challenge,
      code_challenge_method: "S256",
      state,
      prompt: "login",
    }).toString();

    const res = NextResponse.redirect(url);
    res.cookies.set(OAUTH_COOKIE, seal({ verifier, state, loginHost, returnTo }), { ...cookieOptions, maxAge: 600 });
    return res;
  } catch (e) {
    // Missing server settings: send the visitor back with a message instead of an error page.
    console.error("Sign-in isn't configured:", (e as Error).message);
    const reason = encodeURIComponent("Salesforce sign-in isn't set up on this server yet.");
    return NextResponse.redirect(new URL(`${returnTo}${returnTo.includes("?") ? "&" : "?"}auth=error&reason=${reason}`, req.url));
  }
}
