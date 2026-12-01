import type { Problem } from "./problems";

// Builds one anonymous Apex script: the user's code first (so compile-error line numbers match
// the editor), then a helper section that runs every test and throws its results as JSON.
// Throwing at the end makes Salesforce roll back the whole transaction, so DML never persists.

export const RESULT_MARKER = "VNR_RESULT::";
const COMPILED = "COMPILED";
export type RunMode = "run" | "compile";

const HELPERS = `
class VnrResultException extends Exception {}
Boolean vnrIsNumber(Object o) { return o instanceof Integer || o instanceof Long || o instanceof Decimal || o instanceof Double; }
Boolean vnrSame(Object a, Object b) {
    if (a == null || b == null) { return a == null && b == null; }
    if (vnrIsNumber(a) && vnrIsNumber(b)) { return Decimal.valueOf(String.valueOf(a)) == Decimal.valueOf(String.valueOf(b)); }
    return JSON.serialize(a).equals(JSON.serialize(b));
}
String vnrShow(Object o) { return JSON.serialize(o).abbreviate(300); }
List<Map<String, Object>> vnrResults = new List<Map<String, Object>>();
`;

// In compile mode the tests are compiled but skipped, so Salesforce checks the code and that the
// tests can call it without running them. The script still ends by throwing, so any top-level
// statements in the user's code are rolled back too.
export function buildScript(userCode: string, problem: Problem, mode: RunMode = "run"): { script: string; userLines: number } {
  const blocks = problem.tests.map(
    (t, i) => `try {
${t.setup ?? ""}
Object vnrActual = ${t.expr};
Object vnrExpected = ${t.expected};
vnrResults.add(new Map<String, Object>{'i' => ${i}, 'pass' => vnrSame(vnrActual, vnrExpected), 'actual' => vnrShow(vnrActual)});
} catch (Exception vnrE) {
vnrResults.add(new Map<String, Object>{'i' => ${i}, 'pass' => false, 'error' => vnrE.getTypeName() + ': ' + vnrE.getMessage()});
}`
  );
  const body =
    mode === "compile"
      ? ["Boolean vnrRun = false;", "if (vnrRun) {", ...blocks, "}", `throw new VnrResultException('${RESULT_MARKER}${COMPILED}');`]
      : [...blocks, `throw new VnrResultException('${RESULT_MARKER}' + JSON.serialize(vnrResults));`];
  const script = [userCode, HELPERS, ...body].join("\n");
  return { script, userLines: userCode.split("\n").length };
}

export interface TestOutcome {
  i: number;
  pass: boolean;
  actual?: string;
  error?: string;
}

export interface RunOutcome {
  status: "passed" | "failed" | "compiled" | "compile_error" | "runtime_error" | "model_missing";
  tests?: TestOutcome[];
  message?: string;
  line?: number;
}

export function interpret(
  raw: { compiled: boolean; success: boolean; compileProblem?: string; exceptionMessage?: string; line?: number },
  userLines: number
): RunOutcome {
  if (!raw.compiled) {
    if (/ACM_\w+__c/.test(raw.compileProblem ?? "") && /Invalid type|No such column|Variable does not exist|Invalid field|sObject type/i.test(raw.compileProblem ?? "")) {
      return { status: "model_missing", message: raw.compileProblem };
    }
    const line = raw.line ?? 0;
    if (line > 0 && line <= userLines) {
      return { status: "compile_error", message: raw.compileProblem, line };
    }
    return {
      status: "compile_error",
      message: `The tests couldn't call your code: ${(raw.compileProblem ?? "unknown problem").replace(/\.+$/, "")}. Check that the method name, parameters and return type match the starter code.`,
    };
  }
  const msg = raw.exceptionMessage ?? "";
  const at = msg.indexOf(RESULT_MARKER);
  if (at === -1) {
    return { status: "runtime_error", message: msg || "The code ran without producing test results." };
  }
  const payload = msg.slice(at + RESULT_MARKER.length);
  if (payload.startsWith(COMPILED)) return { status: "compiled" };
  try {
    const tests = JSON.parse(payload) as TestOutcome[];
    return { status: tests.every((t) => t.pass) ? "passed" : "failed", tests };
  } catch {
    return { status: "runtime_error", message: "Couldn't read the test results returned by Salesforce." };
  }
}
