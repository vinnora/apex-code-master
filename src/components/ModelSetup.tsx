"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DATA_MODEL } from "@/lib/dataModel";
import type { OrgStatus } from "@/lib/progress";

type Status = { installed: boolean; missing: string[] } | null;

const STEP_LABELS = [...DATA_MODEL.map((o) => o.pluralLabel), "Access permissions"];

// Shows whether the connected org has the practice objects, and sets them up in steps.
export default function ModelSetup({
  org,
  compact = false,
  forceOpen = false,
  standalone = false,
}: {
  org: OrgStatus | null;
  compact?: boolean;
  forceOpen?: boolean;
  standalone?: boolean;
}) {
  const link = standalone ? null : <Link href="/data-model">View the data model</Link>;
  const [status, setStatus] = useState<Status>(null);
  const [checking, setChecking] = useState(false);
  const [step, setStep] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const check = useCallback(async () => {
    if (!org?.connected) return;
    setChecking(true);
    try {
      const res = await fetch("/api/model/status", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) setStatus(data);
      else setError(data.error);
    } catch {
      setError("Couldn't check your org. Try again.");
    } finally {
      setChecking(false);
    }
  }, [org?.connected]);

  useEffect(() => {
    check();
  }, [check]);

  useEffect(() => {
    if (forceOpen) check();
  }, [forceOpen, check]);

  async function install() {
    setError(null);
    setLog([]);
    for (let i = 0; i < STEP_LABELS.length; i++) {
      setStep(i);
      try {
        const res = await fetch("/api/model/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ step: i }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Setup stopped.");
          setStep(null);
          return;
        }
        setLog((l) => [...l, data.message]);
      } catch {
        setError("Lost the connection during setup. Run it again; finished steps are skipped.");
        setStep(null);
        return;
      }
    }
    setStep(null);
    check();
  }

  if (!org?.connected && org?.shared && !standalone) {
    return (
      <div className={`model-card ${compact ? "compact" : ""}`}>
        <p>
          {forceOpen ? (
            <>The practice org is missing these objects, so this problem can't run there right now. Connect your own org to set them up in it. </>
          ) : (
            <>
              This problem uses the <strong>Apex Code Master practice objects</strong>, such as courses, invoices and stock.{" "}
            </>
          )}
          {link}
        </p>
      </div>
    );
  }

  if (!org?.connected) {
    return (
      <div className={`model-card ${compact ? "compact" : ""}`}>
        <p>
          {standalone ? (
            <>Connect your Salesforce org to set up the practice objects in it.</>
          ) : (
            <>
              This problem uses the <strong>Apex Code Master practice objects</strong>. Connect your org, then set them up once.{" "}
            </>
          )}
          {link}
        </p>
      </div>
    );
  }

  const ready = status?.installed;
  const running = step !== null;
  return (
    <div className={`model-card ${ready ? "ready" : ""} ${compact ? "compact" : ""}`}>
      <div className="model-row">
        <span className={`dot ${ready ? "dot-on" : "dot-off"}`} aria-hidden="true" />
        <p>
          {checking && !status
            ? "Checking your org for the practice objects…"
            : ready
              ? "Practice objects are set up in your org."
              : standalone
                ? "The practice objects aren't in your org yet."
                : "This problem needs the Apex Code Master practice objects in your org."}{" "}
          {link}
        </p>
        {!ready && status && (
          <button className="btn btn-primary" onClick={install} disabled={running}>
            {running ? `Setting up ${step! + 1} of ${STEP_LABELS.length}…` : "Set up practice objects"}
          </button>
        )}
      </div>
      {running && (
        <div className="model-progress" aria-live="polite">
          <div className="meter">
            <div style={{ width: `${((step ?? 0) / STEP_LABELS.length) * 100}%` }} />
          </div>
          <span>Now: {STEP_LABELS[step!]}</span>
        </div>
      )}
      {!ready && status && !running && log.length === 0 && (
        <p className="model-note">
          Creates 12 custom objects and a permission set assigned to you, in about a minute. You need System Administrator access. Steps that already exist
          are skipped, so it's safe to run again.
        </p>
      )}
      {log.length > 0 && !running && !ready && (
        <ul className="model-log">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
      {error && <div className="console console-error">{error}</div>}
    </div>
  );
}
