import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { config, loginHostFor } from "@/lib/salesforce";
import { OAUTH_COOKIE, cookieOptions, seal } from "@/lib/session";

export async function GET(req: Request) {
  const { clientId, callbackUrl } = config();
  const params = new URL(req.url).searchParams;
  const returnTo = params.get("returnTo") || "/";
  const loginHost = loginHostFor(params.get("env"));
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
  res.cookies.set(OAUTH_COOKIE, seal({ verifier, state, loginHost, returnTo: returnTo.startsWith("/") ? returnTo : "/" }), {
    ...cookieOptions,
    maxAge: 600,
  });
  return res;
}
