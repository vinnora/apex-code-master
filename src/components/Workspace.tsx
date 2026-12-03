"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { java } from "@codemirror/lang-java";
import { EditorView } from "@codemirror/view";
import type { RunMode, RunOutcome } from "@/lib/harness";
import { LEVELS, Problem, PROBLEMS } from "@/lib/problems";
import { clearDraft, loadDraft, saveDraft, useOrg, useSolved } from "@/lib/progress";
import { isOpen, stageDone, stageIndexOf, stagesOf } from "@/lib/stages";
import Footer from "./Footer";
import ModelSetup from "./ModelSetup";
import Orbi, { type OrbiPose } from "./Orbi";
import RichText from "./RichText";

function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      const forced = document.documentElement.dataset.theme;
      setDark(forced ? forced === "dark" : mq.matches);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return dark;
}

type Tone = "idle" | "busy" | "ok" | "bad";

export default function Workspace({ problem }: { problem: Problem }) {
  const { org } = useOrg();
  const { solved, ready, markSolved } = useSolved();
  const pathname = usePathname();
  const dark = useDark();
  const [code, setCode] = useState(problem.template);
  const [busy, setBusy] = useState<RunMode | null>(null);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsOrg, setNeedsOrg] = useState(false);
  const [runs, setRuns] = useState(0);
  const [slow, setSlow] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  // A run that takes more than 3 seconds gets Orbi peeking out of the ball.
  useEffect(() => {
    setSlow(false);
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), 3000);
    return () => clearTimeout(timer);
  }, [busy]);

  const siblings = PROBLEMS.filter((p) => p.level === problem.level);
  const idx = siblings.findIndex((p) => p.id === problem.id);
  const prev = siblings[idx - 1];
  const next = siblings[idx + 1];
  const level = LEVELS[problem.level];
  const stageAt = stageIndexOf(problem);
  const stage = stagesOf(problem.level)[stageAt];
  const levelHref = `/level/${problem.level}`;
  const connectHref = `/connect?returnTo=${encodeURIComponent(pathname)}`;

  // Stage 1 is always open. Later stages wait until saved progress has loaded, then lock if needed.
  const waiting = stageAt > 0 && !ready;
  const locked = stageAt > 0 && ready && !isOpen(problem, solved);
  const nextLocked = next !== undefined && stageIndexOf(next) !== stageAt && !isOpen(next, solved);
  const stageComplete = stageDone(stage, solved);

  useEffect(() => {
    setCode(loadDraft(problem.id) ?? problem.template);
    setOutcome(null);
    setError(null);
    setNeedsOrg(false);
  }, [problem.id, problem.template]);

  const extensions = useMemo(() => [java(), EditorView.lineWrapping], []);

  function onChange(value: string) {
    setCode(value);
    saveDraft(problem.id, value);
  }

  function reset() {
    clearDraft(problem.id);
    setCode(problem.template);
    setOutcome(null);
    setError(null);
    setNeedsOrg(false);
  }

  function showResults() {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultsRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }

  async function submit(mode: RunMode) {
    if (busy) return;
    setError(null);
    setOutcome(null);
    setNeedsOrg(false);
    if (org && !org.connected && !org.shared) {
      setError("Connect a Salesforce org to compile and run your code.");
      setNeedsOrg(true);
      return;
    }
    setBusy(mode);
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, code, mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "The run failed.");
        setNeedsOrg(Boolean(data.needsOrg));
      } else {
        setOutcome(data);
        if (data.status === "passed") markSolved(problem.id);
        if (mode === "run") requestAnimationFrame(showResults);
      }
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(null);
      setRuns((n) => n + 1);
    }
  }

  // Ctrl+Enter (Cmd+Enter on a Mac) runs the tests from inside the editor.
  function onEditorKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      submit("run");
    }
  }

  const results = outcome?.tests ? new Map(outcome.tests.map((t) => [t.i, t])) : null;
  const passedCount = outcome?.tests?.filter((t) => t.pass).length ?? 0;

  let tone: Tone = "idle";
  let status: ReactNode;
  if (busy) {
    tone = "busy";
    status = busy === "compile" ? "Compiling in Salesforce…" : "Running the tests in Salesforce…";
  } else if (error) {
    tone = "bad";
    status = (
      <>
        {error} {needsOrg && <a href={connectHref}>Connect Salesforce org</a>}
      </>
    );
  } else if (outcome?.status === "compiled") {
    tone = "ok";
    status = "Compiled with no errors. Run to check it against the tests.";
  } else if (outcome?.status === "compile_error") {
    tone = "bad";
    status = (
      <>
        <strong>Compile error{outcome.line ? ` on line ${outcome.line}` : ""}.</strong> {outcome.message}
      </>
    );
  } else if (outcome?.status === "passed") {
    tone = "ok";
    status = `All ${problem.tests.length} tests passed.`;
  } else if (outcome?.status === "failed") {
    tone = "bad";
    status = `${passedCount} of ${problem.tests.length} tests passed.`;
  } else if (outcome?.status === "runtime_error") {
    tone = "bad";
    status = (
      <>
        <strong>Runtime error.</strong> {outcome.message}
      </>
    );
  } else if (outcome?.status === "model_missing") {
    tone = "bad";
    status = "The practice objects this problem uses aren't in the org yet. See the details below.";
  } else if (org?.connected) {
    status = `Runs in ${org.username ?? org.host ?? "your org"}. Every run is rolled back.`;
  } else if (org?.shared) {
    status = "No sign-in needed. Your code runs in the Apex Code Master practice org and is rolled back.";
  } else if (org) {
    status = (
      <>
        <a href={connectHref}>Connect a Salesforce org</a> to compile and run your code.
      </>
    );
  }

  // Orbi reacts to the last Compile or Run beside the status line. A new key per result replays the move.
  let orbiPose: OrbiPose = "thinking";
  let orbiMove = "";
  if (busy === "compile") {
    orbiPose = slow ? "curl-peek" : "curl-ball";
    orbiMove = slow ? "orbi-busy" : "orbi-roll";
  } else if (busy) {
    orbiPose = slow ? "curl-peek" : "running-tests";
    orbiMove = "orbi-busy";
  } else if (error) {
    orbiPose = needsOrg ? "connect-org" : /reach the server/i.test(error) ? "timeout" : "exception";
    orbiMove = "orbi-puzzled";
  } else if (outcome) {
    const limit = /LimitException|Too many|limit exceeded|CPU time/i.test(outcome.message ?? "");
    const poses: Record<RunOutcome["status"], OrbiPose> = {
      compiled: "connected",
      passed: "success-jump",
      failed: passedCount > 0 ? "partial-pass" : "tests-failed",
      compile_error: "compile-error",
      runtime_error: limit ? "governor-limit" : "exception",
      model_missing: "thinking",
    };
    orbiPose = poses[outcome.status];
    orbiMove = outcome.status === "passed" ? "orbi-cheer" : tone === "bad" ? "orbi-puzzled" : "orbi-pop";
  }

  if (waiting) {
    return <main className={`workspace-gate level-${problem.level}`} aria-busy="true" />;
  }

  if (locked) {
    const before = stagesOf(problem.level)[stageAt - 1];
    const solvedBefore = before.problems.filter((p) => solved.has(p.id)).length;
    return (
      <main className={`workspace-gate level-${problem.level}`}>
        <div className="gate-card">
          <Orbi pose="thinking" height={130} className="gate-orbi" />
          <h1>
            {level.name} Stage {stageAt + 1} is locked
          </h1>
          <p>
            <strong>{problem.title}</strong> is in Stage {stageAt + 1}. Solve all {before.problems.length} problems in Stage {stageAt} to open it.
            You have solved {solvedBefore} of {before.problems.length} so far.
          </p>
          <Link className="btn btn-level" href={`${levelHref}#stage-${stageAt}`}>
            Go to Stage {stageAt}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={`workspace level-${problem.level}`}>
      <section className="brief">
        <nav className="brief-nav" aria-label="Problem navigation">
          <Link href={levelHref} className="back">
            ← {level.name}
          </Link>
          <span className="where">
            Stage {stageAt + 1} · Problem {problem.order} of {siblings.length}
          </span>
          <span className="steps">
            {prev ? (
              <Link href={`/problem/${prev.id}`} aria-label={`Previous problem: ${prev.title}`} title={prev.title}>
                ‹
              </Link>
            ) : (
              <span aria-hidden="true">‹</span>
            )}
            {next && !nextLocked ? (
              <Link href={`/problem/${next.id}`} aria-label={`Next problem: ${next.title}`} title={next.title}>
                ›
              </Link>
            ) : (
              <span aria-hidden="true" title={next ? `Finish Stage ${stageAt + 1} to open the next stage` : undefined}>
                ›
              </span>
            )}
          </span>
        </nav>

        <div className="brief-head">
          <span className="chip">{level.name}</span>
          <span className="chip chip-quiet">{level.points} pts</span>
          {solved.has(problem.id) && <span className="chip chip-done">Solved</span>}
        </div>
        <h1>{problem.title}</h1>
        <div className="prose">
          <RichText text={problem.description} />
        </div>
        {problem.usesModel && <ModelSetup org={org} compact />}

        <h2 className="label">Examples</h2>
        <div className="examples">
          {problem.tests.slice(0, 2).map((t, i) => (
            <pre key={i}>
              {t.setup ? <span className="ex-setup">{t.setup + "\n"}</span> : null}
              {t.expr}
              <span className="ex-arrow"> → </span>
              {t.expected}
            </pre>
          ))}
        </div>

        {problem.hints.length > 0 && (
          <>
            <h2 className="label">Hints</h2>
            {problem.hints.map((h, i) => (
              <details key={i} className="hint">
                <summary>Hint {i + 1}</summary>
                <RichText text={h} />
              </details>
            ))}
          </>
        )}

        <div className="topics">
          {problem.topics.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </section>

      <section className="bench">
        <div className="editor-card">
          <div className="editor-bar">
            <span className="file">Anonymous Apex</span>
            <button className="btn btn-quiet btn-small" onClick={reset} disabled={busy !== null}>
              Reset code
            </button>
          </div>
          <div className="editor-cm" onKeyDownCapture={onEditorKey}>
            <CodeMirror
              value={code}
              onChange={onChange}
              extensions={extensions}
              theme={dark ? "dark" : "light"}
              height="100%"
              basicSetup={{ tabSize: 4 }}
              aria-label="Apex code editor"
            />
          </div>
          <div className="editor-dock">
            <span className="dock-orbi" aria-hidden="true">
              <Orbi key={`${orbiPose}-${runs}`} pose={orbiPose} height={52} className={orbiMove} />
            </span>
            <p className={`dock-status dock-${tone}`} role="status">
              {status}
            </p>
            <div className="dock-actions">
              {outcome?.tests && (
                <button className="btn btn-quiet" onClick={showResults}>
                  See tests ↓
                </button>
              )}
              <button className="btn btn-secondary" onClick={() => submit("compile")} disabled={busy !== null}>
                {busy === "compile" ? "Compiling…" : "Compile"}
              </button>
              <button className="btn btn-primary" onClick={() => submit("run")} disabled={busy !== null} title="Ctrl+Enter">
                {busy === "run" ? "Running…" : "Run"}
              </button>
            </div>
          </div>
        </div>

        <div className="results" ref={resultsRef} aria-live="polite">
          <div className="results-head">
            <h2 className="label">Test cases</h2>
            {outcome?.tests && (
              <span className={`summary ${outcome.status}`}>
                {outcome.status === "passed" ? "All tests passed" : `${passedCount} of ${problem.tests.length} passed`}
              </span>
            )}
          </div>

          {outcome?.status === "model_missing" && (
            <>
              <div className="console console-error">
                <strong>The practice objects aren't in {org?.connected ? "your org" : "the practice org"} yet.</strong> Salesforce said: {outcome.message}
              </div>
              <ModelSetup org={org} forceOpen />
            </>
          )}
          {outcome?.status === "runtime_error" && (
            <div className="console console-error">
              <strong>Runtime error.</strong> {outcome.message}
            </div>
          )}

          <ul className="tests">
            {problem.tests.map((t, i) => {
              const r = results?.get(i);
              const state = !r ? "idle" : r.pass ? "pass" : "fail";
              return (
                <li key={i} className={`test test-${state}`}>
                  <span className="badge">{state === "idle" ? i + 1 : state === "pass" ? "✓" : "✕"}</span>
                  <div className="test-body">
                    <code className="test-expr">{t.expr}</code>
                    <div className="test-row">
                      <span>Expected</span>
                      <code>{t.expected}</code>
                    </div>
                    {r && !r.pass && (
                      <div className="test-row">
                        <span>{r.error ? "Error" : "Got"}</span>
                        <code>{r.error ?? r.actual}</code>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {outcome?.status === "passed" && (
            <div className="next-cta">
              <Orbi pose="success-jump" height={120} className="cta-orbi orbi-cheer" alt="Orbi jumping for joy" />
              <div className="cta-body">
              {next && !nextLocked ? (
                <>
                  {stageComplete && stageIndexOf(next) !== stageAt && (
                    <p>
                      Stage {stageAt + 1} complete. Stage {stageAt + 2} is now open.
                    </p>
                  )}
                  <Link className="btn btn-level" href={`/problem/${next.id}`}>
                    Next problem: {next.title}
                  </Link>
                </>
              ) : next ? (
                <>
                  <p>
                    Solve the rest of Stage {stageAt + 1} to open Stage {stageAt + 2}.
                  </p>
                  <Link className="btn btn-level" href={`${levelHref}#stage-${stageAt + 1}`}>
                    Back to Stage {stageAt + 1}
                  </Link>
                </>
              ) : (
                <>
                  <p>That was the last {level.name} problem.</p>
                  <Link className="btn btn-level" href="/">
                    Back to all levels
                  </Link>
                </>
              )}
              </div>
            </div>
          )}
        </div>
        <Footer className="bench-foot" />
      </section>
    </main>
  );
}
