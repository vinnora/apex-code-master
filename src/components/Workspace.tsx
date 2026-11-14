"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { java } from "@codemirror/lang-java";
import { EditorView } from "@codemirror/view";
import type { RunOutcome } from "@/lib/harness";
import { LEVELS, Problem, PROBLEMS } from "@/lib/problems";
import { clearDraft, loadDraft, saveDraft, useOrg, useSolved } from "@/lib/progress";
import ModelSetup from "./ModelSetup";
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

export default function Workspace({ problem }: { problem: Problem }) {
  const { org } = useOrg();
  const { solved, markSolved } = useSolved();
  const pathname = usePathname();
  const dark = useDark();
  const [code, setCode] = useState(problem.template);
  const [running, setRunning] = useState(false);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);

  const siblings = PROBLEMS.filter((p) => p.level === problem.level);
  const idx = siblings.findIndex((p) => p.id === problem.id);
  const prev = siblings[idx - 1];
  const next = siblings[idx + 1];
  const level = LEVELS[problem.level];

  useEffect(() => {
    setCode(loadDraft(problem.id) ?? problem.template);
    setOutcome(null);
    setError(null);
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
  }

  async function run() {
    setRunning(true);
    setError(null);
    setOutcome(null);
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "The run failed.");
      } else {
        setOutcome(data);
        if (data.status === "passed") markSolved(problem.id);
      }
    } catch {
      setError("Couldn't reach the server. Check your connection and run again.");
    } finally {
      setRunning(false);
    }
  }

  const results = outcome?.tests ? new Map(outcome.tests.map((t) => [t.i, t])) : null;
  const passedCount = outcome?.tests?.filter((t) => t.pass).length ?? 0;

  return (
    <main className={`workspace level-${problem.level}`}>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">All levels</Link>
        <span aria-hidden="true">/</span>
        <span>{level.name}</span>
        <span aria-hidden="true">/</span>
        <span>
          Problem {problem.order} of {siblings.length}
        </span>
      </nav>

      <div className="split">
        <section className="brief">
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
              <div className="editor-actions">
                <button className="btn btn-quiet" onClick={reset} disabled={running}>
                  Reset code
                </button>
                {org?.connected ? (
                  <button className="btn btn-primary" onClick={run} disabled={running}>
                    {running ? "Running…" : "Run tests"}
                  </button>
                ) : (
                  <a className="btn btn-primary" href={`/api/auth/login?returnTo=${encodeURIComponent(pathname)}`}>
                    Connect org to run
                  </a>
                )}
              </div>
            </div>
            <CodeMirror
              value={code}
              onChange={onChange}
              extensions={extensions}
              theme={dark ? "dark" : "light"}
              minHeight="320px"
              basicSetup={{ tabSize: 4 }}
              aria-label="Apex code editor"
            />
          </div>

          <div className="results" aria-live="polite">
            <div className="results-head">
              <h2 className="label">Tests</h2>
              {outcome?.tests && (
                <span className={`summary ${outcome.status}`}>
                  {outcome.status === "passed" ? "All tests passed" : `${passedCount} of ${problem.tests.length} passed`}
                </span>
              )}
            </div>

            {error && <div className="console console-error">{error}</div>}
            {outcome?.status === "compile_error" && (
              <div className="console console-error">
                <strong>Compile error{outcome.line ? ` on line ${outcome.line}` : ""}.</strong> {outcome.message}
              </div>
            )}
            {outcome?.status === "model_missing" && (
              <>
                <div className="console console-error">
                  <strong>The practice objects aren't in your org yet.</strong> Salesforce said: {outcome.message}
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
            {outcome?.status === "passed" && next && (
              <Link className="btn btn-level next-cta" href={`/problem/${next.id}`}>
                Next problem: {next.title}
              </Link>
            )}
          </div>
        </section>
      </div>

      <nav className="pager" aria-label="Problems">
        {prev ? (
          <Link href={`/problem/${prev.id}`}>← {prev.title}</Link>
        ) : (
          <span />
        )}
        {next ? <Link href={`/problem/${next.id}`}>{next.title} →</Link> : <Link href="/">Back to all levels →</Link>}
      </nav>
    </main>
  );
}
