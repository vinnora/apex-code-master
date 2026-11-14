import { NextRequest, NextResponse } from "next/server";
import { LOGIN_HOSTS } from "@/lib/salesforce";
import { SESSION_COOKIE, SfSession, unseal } from "@/lib/session";

export async function POST(req: NextRequest) {
  const s = unseal<SfSession>(req.cookies.get(SESSION_COOKIE)?.value);
  if (s?.refreshToken) {
    await fetch(`${s.loginHost ?? LOGIN_HOSTS.production}/services/oauth2/revoke`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: s.refreshToken }),
    }).catch(() => {});
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
