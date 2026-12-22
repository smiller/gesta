/* node tools/commitSubject.ts <message-file> */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const TYPES = ["build", "chore", "ci", "docs", "feat", "fix", "perf", "refactor", "revert", "style", "test"];
const SHAPE = new RegExp("^(" + TYPES.join("|") + ")(\\([^()]+\\))?!?: \\S");
const MOST = 72;
/* git writes these itself */
const GITS = /^(Merge |fixup! |squash! |amend! )/;

const subjectOf = (message: string): string => message.split("\n").find((l) => l.trim() && !l.startsWith("#")) ?? "";

export function subjectProblem(message: string): string | null {
  const subject = subjectOf(message);
  if (!subject || GITS.test(subject)) return null;
  const length = [...subject].length;
  if (length > MOST) return "the subject is " + length + " characters, " + MOST + " at most";
  if (!SHAPE.test(subject)) return "the subject is not type(scope)!: summary, the type one of " + TYPES.slice(0, -1).join(", ") + " or " + TYPES[TYPES.length - 1];
  return null;
}

const HELP = "src/ui/help.html";
const CHANGES_THE_APP = /^(feat|fix|revert)\b/;
const isAppCode = (path: string): boolean => path.startsWith("src/") && !path.endsWith(".test.ts");
/* more than a word, so that "none" is no reason */
const SAYS_WHY = /^Help: \S+ \S/m;
/* whether the help's sentences are still true no test can read, so each such commit answers for them */
export function helpProblem(message: string, changed: string[]): string | null {
  if (!CHANGES_THE_APP.test(subjectOf(message)) || !changed.some(isAppCode)) return null;
  if (changed.includes(HELP) || SAYS_WHY.test(message)) return null;
  return "it changes what the app does, so it changes " + HELP + " too, or says why not on a line of its own: Help: <why>";
}

if (import.meta.url === "file://" + process.argv[1]) {
  const message = readFileSync(process.argv[2], "utf8");
  const staged = execFileSync("git", ["diff", "--cached", "--name-only"], { encoding: "utf8" }).split("\n");
  const problem = subjectProblem(message) ?? helpProblem(message, staged);
  if (problem) { console.error("commit refused: " + problem); process.exit(1); }
}
