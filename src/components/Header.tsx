"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useOrg } from "@/lib/progress";

export default function Header() {
  const { org, setOrg } = useOrg();
  const pathname = usePathname();
  const params = useSearchParams();
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    const auth = params.get("auth");
    if (auth === "ok") setNotice({ kind: "ok", text: "Org connected. Your code now runs in it." });
    if (auth === "error") setNotice({ kind: "error", text: params.get("reason") || "Couldn't connect the org." });
  }, [params]);

  async function disconnect() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOrg({ connected: false });
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="wordmark" aria-label="Apex Code Master home">
            <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" className="orbit-mark">
              <circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="16" cy="16" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.45" />
              <circle cx="16" cy="16" r="3.2" className="orbit-core" />
              <circle cx="27.2" cy="11.5" r="2.4" fill="currentColor" />
            </svg>
            <span className="wordmark-text">
              <span className="wordmark-name">Apex Code Master</span>
              <span className="wordmark-by">powered by Vinnora</span>
            </span>
          </Link>
          <nav className="topnav" aria-label="Main">
            <Link href="/">Problems</Link>
            <Link href="/data-model">Data model</Link>
          </nav>
          <div className="org">
            {org === null ? null : org.connected ? (
              <>
                <span className="org-pill" title={org.host}>
                  <span className="dot dot-on" />
                  <span className="org-name">{org.username ?? org.host}</span>
                  <span className="org-type">{org.orgType}</span>
                </span>
                <button className="btn btn-quiet" onClick={disconnect}>
                  Disconnect
                </button>
              </>
            ) : (
              <>
                <a className="sandbox-link" href={`/api/auth/login?env=sandbox&returnTo=${encodeURIComponent(pathname)}`}>
                  Using a sandbox?
                </a>
                <a className="btn btn-primary" href={`/api/auth/login?returnTo=${encodeURIComponent(pathname)}`} title="Sign in on login.salesforce.com">
                  Connect Salesforce org
                </a>
              </>
            )}
          </div>
        </div>
      </header>
      {notice && (
        <div className={`notice notice-${notice.kind}`} role="status">
          <span>{notice.text}</span>
          <button className="btn btn-quiet" onClick={() => setNotice(null)} aria-label="Dismiss">
            Dismiss
          </button>
        </div>
      )}
    </>
  );
}
