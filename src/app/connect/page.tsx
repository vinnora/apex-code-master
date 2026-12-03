import type { Metadata } from "next";
import Link from "next/link";
import Orbi from "@/components/Orbi";

export const metadata: Metadata = { title: "Connect your org · Apex Code Master" };

// Learners' orgs can only sign in through the Apex Code Master app after installing its package.
// Released package version 1.0 of salesforce-app/ ("Apex Code Master", namespace vinnora).
const DEFAULT_APP_PACKAGE_ID = "04tbm0000013F1xAAE";
const installUrl = (id: string | undefined) =>
  id && /^04t[a-zA-Z0-9]{12,15}$/.test(id) ? `https://login.salesforce.com/packaging/installPackage.apexp?p0=${id}` : null;

export default async function Page({ searchParams }: { searchParams: Promise<{ returnTo?: string; notInstalled?: string }> }) {
  const { returnTo: requested, notInstalled } = await searchParams;
  const returnTo = requested?.startsWith("/") && !requested.startsWith("//") ? requested : "/";
  const install = installUrl(process.env.SF_APP_PACKAGE_ID || DEFAULT_APP_PACKAGE_ID);
  const login = `/api/auth/login?returnTo=${encodeURIComponent(returnTo)}`;

  return (
    <main className="home connect">
      <section className="intro">
        <div className="intro-copy">
          <h1>Connect your Salesforce org</h1>
          <p>
            You can solve every problem without signing in. Connect your own Developer Edition org or Trailhead playground to keep
            your progress and run code in your own org. Every run is rolled back, so nothing is saved there.
          </p>
        </div>
      </section>

      {notInstalled && install && (
        <p className="notice notice-error connect-alert" role="alert">
          Your org doesn&apos;t have the Apex Code Master app yet. Install it (step 1), then connect again.
        </p>
      )}

      <ol className="connect-steps">
        {install && (
          <li className="connect-step">
            <span className="connect-num">1</span>
            <div>
              <h2>Install the Apex Code Master app</h2>
              <p>
                One time per org. On the Salesforce page, log in to your org, choose <strong>Install for Admins Only</strong> and click{" "}
                <strong>Install</strong>. It takes under a minute and adds no objects or code to your org.
              </p>
              <a className="btn btn-secondary" href={install} target="_blank" rel="noopener noreferrer">
                Install in my org
              </a>
            </div>
            <Orbi pose="install-app" height={120} className="step-orbi" priority />
          </li>
        )}
        <li className="connect-step">
          <span className="connect-num">{install ? 2 : 1}</span>
          <div>
            <h2>Connect your org</h2>
            <p>
              You&apos;ll sign in on Salesforce&apos;s own page at login.salesforce.com. Apex Code Master never sees your password.
            </p>
            <a className="btn btn-primary" href={login}>
              Connect Salesforce org
            </a>
          </div>
          <Orbi pose="connect-org" height={120} className="step-orbi" priority />
        </li>
      </ol>

      <p className="connect-back">
        <Link href={returnTo}>Not now, keep solving without an org</Link>
      </p>
    </main>
  );
}
