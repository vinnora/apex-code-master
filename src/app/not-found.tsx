import Link from "next/link";
import Orbi from "@/components/Orbi";

export default function NotFound() {
  return (
    <main className="home lost">
      <div className="lost-sign">
        <Orbi pose="not-found" height={300} priority />
        <span className="lost-code" aria-hidden="true">
          404
        </span>
      </div>
      <div className="lost-copy">
        <h1>This page isn&apos;t here</h1>
        <p>The link may be old, or the problem may have moved. Pick a level and carry on practising.</p>
        <Link className="btn btn-primary" href="/">
          Back to all levels
        </Link>
      </div>
    </main>
  );
}
