"use client";
import Link from "next/link";
import { LEVELS, Level, PROBLEMS } from "@/lib/problems";
import { useSolved } from "@/lib/progress";

const ORDER: Level[] = ["beginner", "intermediate", "master"];

export default function Home() {
  const { solved } = useSolved();
  const points = PROBLEMS.filter((p) => solved.has(p.id)).reduce((sum, p) => sum + LEVELS[p.level].points, 0);
  const maxPoints = PROBLEMS.reduce((sum, p) => sum + LEVELS[p.level].points, 0);

  return (
    <main className="home">
      <section className="intro">
        <div className="intro-copy">
          <p className="eyebrow">Salesforce Apex practice</p>
          <h1>Write the Apex you write at work. Run it in a real org.</h1>
          <p>
            {PROBLEMS.length} problems built on real Salesforce work: DML, SOQL, collections of records, trigger handlers, and
            Batch, Queueable and Schedulable Apex. Your code runs in your own Developer Edition org, and every test run is
            rolled back.
          </p>
        </div>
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
      </section>

      <section className="levels">
        {ORDER.map((level) => {
          const list = PROBLEMS.filter((p) => p.level === level);
          const done = list.filter((p) => solved.has(p.id)).length;
          const next = list.find((p) => !solved.has(p.id)) ?? list[0];
          return (
            <article key={level} className={`level level-${level}`}>
              <header className="level-head">
                <div className="level-title">
                  <span className="rung" aria-hidden="true">
                    {ORDER.map((l, i) => (
                      <i key={l} className={i <= ORDER.indexOf(level) ? "on" : ""} />
                    ))}
                  </span>
                  <h2>{LEVELS[level].name}</h2>
                  <span className="pts">{LEVELS[level].points} pts each</span>
                </div>
                <p>{LEVELS[level].blurb}</p>
                <div className="meter" aria-label={`${done} of ${list.length} solved`}>
                  <div style={{ width: `${(done / list.length) * 100}%` }} />
                </div>
                <div className="level-foot">
                  <span>
                    {done} of {list.length} solved
                  </span>
                  <Link className="btn btn-level" href={`/problem/${next.id}`}>
                    {done === 0 ? "Start" : done === list.length ? "Review" : "Continue"}
                  </Link>
                </div>
              </header>
              <ol className="plist">
                {list.map((p) => (
                  <li key={p.id}>
                    <Link href={`/problem/${p.id}`} className={solved.has(p.id) ? "solved" : ""}>
                      <span className="num">{String(p.order).padStart(2, "0")}</span>
                      <span className="ptitle">{p.title}</span>
                      <span className="ptopic">{p.topics[0]}</span>
                      <span className="tick" aria-label={solved.has(p.id) ? "Solved" : undefined}>
                        {solved.has(p.id) ? "✓" : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </article>
          );
        })}
      </section>
    </main>
  );
}
