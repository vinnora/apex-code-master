"use client";
import Link from "next/link";
import { LEVELS, PROBLEMS } from "@/lib/problems";
import { useSolved } from "@/lib/progress";
import { LEVEL_ORDER, openStageCount, stagesOf } from "@/lib/stages";
import Orbi from "./Orbi";

export default function Home() {
  const { solved } = useSolved();
  const points = PROBLEMS.filter((p) => solved.has(p.id)).reduce((sum, p) => sum + LEVELS[p.level].points, 0);
  const maxPoints = PROBLEMS.reduce((sum, p) => sum + LEVELS[p.level].points, 0);

  return (
    <main className="home">
      <section className="intro">
        <div className="intro-copy">
          <h1>Write the Apex you write at work. Run it in a real org.</h1>
          <p>
            {PROBLEMS.length} problems built on real Salesforce work, from your first insert to Batch Apex: billing with GST,
            stock, courses and enrollments, attendance and payroll. Your code compiles and runs in a real Salesforce org, and
            every test run is rolled back.
          </p>
        </div>
        <div className="intro-side">
          <Orbi pose="idle-wave" height={210} className="intro-orbi" priority alt="Orbi, the Vinnora pangolin, waving hello" />
          <dl className="score">
          <div>
            <dt>Solved</dt>
            <dd>
              {solved.size}
              <span> / {PROBLEMS.length}</span>
            </dd>
          </div>
          <div>
            <dt>Points</dt>
            <dd>
              {points.toLocaleString("en-IN")}
              <span> / {maxPoints.toLocaleString("en-IN")}</span>
            </dd>
          </div>
          </dl>
        </div>
      </section>

      <section className="levels">
        {LEVEL_ORDER.map((level, at) => {
          const stages = stagesOf(level);
          const total = stages.reduce((sum, s) => sum + s.problems.length, 0);
          const done = stages.reduce((sum, s) => sum + s.problems.filter((p) => solved.has(p.id)).length, 0);
          const open = openStageCount(level, solved);
          return (
            <article key={level} className={`level level-${level}`}>
              <div className="level-title">
                <span className="rung" aria-hidden="true">
                  {LEVEL_ORDER.map((l, i) => (
                    <i key={l} className={i <= at ? "on" : ""} />
                  ))}
                </span>
                <h2>{LEVELS[level].name}</h2>
                <span className="pts">{LEVELS[level].points} pts each</span>
              </div>
              <p className="level-blurb">{LEVELS[level].blurb}</p>
              <div className="meter" aria-label={`${done} of ${total} solved`}>
                <div style={{ width: `${(done / total) * 100}%` }} />
              </div>
              <div className="level-foot">
                <span>
                  {done} of {total} solved · Stage {open} of {stages.length}
                </span>
                <Link className="btn btn-level" href={`/level/${level}`}>
                  {done === 0 ? "Start" : done === total ? "Review" : "Continue"}
                </Link>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}
