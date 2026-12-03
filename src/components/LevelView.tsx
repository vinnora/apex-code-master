"use client";
import Link from "next/link";
import type { CSSProperties } from "react";
import { LEVELS, Level } from "@/lib/problems";
import { useSolved } from "@/lib/progress";
import { LEVEL_ORDER, STAGE_SIZE, nextProblem, openStageCount, stageDone, stagesOf } from "@/lib/stages";
import Orbi, { type OrbiPose } from "./Orbi";

const LEVEL_POSE: Record<Level, OrbiPose> = { beginner: "level-beginner", intermediate: "level-intermediate", master: "level-master" };

function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <rect x="3" y="7" width="10" height="7" rx="1.6" />
      <path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" />
    </svg>
  );
}

// One level: its five stages, with the problems of every open stage.
export default function LevelView({ level }: { level: Level }) {
  const { solved } = useSolved();
  const stages = stagesOf(level);
  const total = stages.reduce((sum, s) => sum + s.problems.length, 0);
  const done = stages.reduce((sum, s) => sum + s.problems.filter((p) => solved.has(p.id)).length, 0);
  const open = openStageCount(level, solved);
  const next = nextProblem(level, solved);
  const info = LEVELS[level];

  return (
    <main className={`levelpage level-${level}`}>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">All levels</Link>
        <span aria-hidden="true">/</span>
        <span>{info.name}</span>
      </nav>

      <header className="lv-head">
        <div className="lv-copy">
        <div className="level-title">
          <span className="rung" aria-hidden="true">
            {LEVEL_ORDER.map((l, i) => (
              <i key={l} className={i <= LEVEL_ORDER.indexOf(level) ? "on" : ""} />
            ))}
          </span>
          <h1>{info.name}</h1>
          <span className="pts">{info.points} pts each</span>
        </div>
        <p>{info.blurb}</p>
        <div className="meter" aria-label={`${done} of ${total} solved`}>
          <div style={{ width: `${(done / total) * 100}%` }} />
        </div>
        <div className="level-foot">
          <span>
            {done} of {total} solved · Stage {open} of {stages.length} open
          </span>
          <Link className="btn btn-level" href={`/problem/${next.id}`}>
            {done === 0 ? "Start" : done === total ? "Review" : "Continue"}: {next.title}
          </Link>
        </div>
        <p className="lv-rule">
          Finish every problem in a stage to open the next one. Inside a stage, solve the problems in any order.
        </p>
        </div>
        <Orbi pose={done === total ? "success-jump" : LEVEL_POSE[level]} height={190} className="lv-orbi" priority />
      </header>

      <ol className="stage-list">
        {stages.map((stage) => {
          const solvedHere = stage.problems.filter((p) => solved.has(p.id)).length;
          const locked = stage.index >= open;
          const complete = stageDone(stage, solved);
          const first = stage.index * STAGE_SIZE + 1;
          return (
            <li
              key={stage.index}
              id={`stage-${stage.index + 1}`}
              className={`stage-card ${locked ? "locked" : complete ? "complete" : "open"}`}
            >
              <div className="stage-head">
                <span className="stage-mark" aria-hidden="true">
                  {locked ? <LockIcon /> : complete ? "✓" : stage.index + 1}
                </span>
                <h2>Stage {stage.index + 1}</h2>
                <span className="stage-range">
                  Problems {first}–{first + stage.problems.length - 1}
                </span>
                <span className="stage-state">
                  {locked ? "Locked" : `${solvedHere}/${stage.problems.length} solved`}
                </span>
              </div>
              {locked ? (
                <p className="stage-locked">
                  Solve all {stages[stage.index - 1].problems.length} problems in Stage {stage.index} to open this stage.
                </p>
              ) : (
                <ol className="plist" style={{ "--rows": Math.ceil(stage.problems.length / 2) } as CSSProperties}>
                  {stage.problems.map((p) => (
                    <li key={p.id}>
                      <Link href={`/problem/${p.id}`} className={solved.has(p.id) ? "solved" : ""}>
                        <span className="num">{String(p.order).padStart(2, "0")}</span>
                        <span className="ptitle">{p.title}</span>
                        <span className="ptopic">{p.usesModel ? "Practice objects" : p.topics[0]}</span>
                        <span className="tick" aria-label={solved.has(p.id) ? "Solved" : undefined}>
                          {solved.has(p.id) ? "✓" : ""}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </main>
  );
}
