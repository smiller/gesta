import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { bareSignatures, functionsIn, topLevelNamed, type Lines } from "./bareSignatures.ts";
import { cacheKey, changedFiles, findingLines, lower, namedLines, NAMES_ALL, refusals, scoreOf, unseen, type Changed, type Result, type Review, type Scored } from "./codeHealth.ts";

const CACHE = "tools/out/code-health-cache.json";
const RULES = ".codescene/code-health-rules.json";
const WARN_UNMEASURED = process.argv.includes("--warn-unmeasured");

function findCli(): string | null {
  if (process.env.CS_CLI) return process.env.CS_CLI;
  const root = join(homedir(), "Library/Caches/codehealth-mcp");
  if (!existsSync(root)) return null;
  const found = readdirSync(root).map((d) => join(root, d, "cs")).filter(existsSync);
  return found.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] ?? null;
}

function unmeasured(why: string): never {
  console.log("code health: COULD NOT MEASURE — " + why);
  console.log("sign the CLI in with `! " + (findCli() ?? "cs") + " auth login`, or set CS_CLI to the CLI's path");
  process.exit(WARN_UNMEASURED ? 0 : 1);
}

const git = (...args: string[]): string => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });
const atHead = (path: string): string => git("show", "HEAD:" + path);

const changed = changedFiles(git("diff", "--name-status", "-M", "HEAD"), git("ls-files", "--others", "--exclude-standard").split("\n"));
if (!changed.length) {
  console.log("code health: no TypeScript under src/ moved from HEAD");
  process.exit(0);
}
const cli = findCli() ?? unmeasured("the CodeScene CLI was not found under ~/Library/Caches/codehealth-mcp");
const env = { ...process.env, CS_DISABLE_VERSION_CHECK: "1" };
function cliVersion(): string {
  try { return execFileSync(cli, ["version"], { encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] }).split("\n")[0]!; }
  catch (e) { return unmeasured(cli + " did not run: " + (e as Error).message.split("\n")[0]); }
}
const version = cliVersion();
const rules = existsSync(RULES) ? readFileSync(RULES, "utf8") : "";
const cache: Record<string, Review> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};

/* the CLI reads its limits from the repo it runs in, so the ones that name every function stand in a repo of their own */
function namingRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), "gesta-health-"));
  process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q", dir]);
  mkdirSync(join(dir, ".codescene"));
  writeFileSync(join(dir, RULES), NAMES_ALL);
  return dir;
}
const HERE = { cwd: process.cwd(), rules }, NAMING = { cwd: namingRepo(), rules: NAMES_ALL };

function review(text: string, path: string, cwd: string): Promise<Review> {
  return new Promise((resolve, reject) => {
    const child = execFile(cli, ["review", "--file-name", path, "--output-format", "json"], { cwd, env, maxBuffer: 1 << 26 }, (err, out) => {
      if (err) return reject(new Error(path + ": " + (out || err.message).trim().split("\n")[0]));
      resolve(JSON.parse(out));
    });
    child.stdin!.end(text);
  });
}
async function reviewed(text: string, path: string, under = HERE): Promise<Review> {
  const key = cacheKey("review", text, path, under.rules, version);
  cache[key] ??= await review(text, path, under.cwd);
  return cache[key];
}
const resultOf = (r: Review): Result => ({ score: scoreOf(r), findings: findingLines(r.review ?? []) });
/* the file with its signatures bare, and its nameless top-level functions so too */
const bareTexts = (text: string): string[] => [text, topLevelNamed(text)].filter((t) => t !== null).map(bareSignatures);
async function scored(text: string, path: string): Promise<Result> {
  const read = await Promise.all([text, ...bareTexts(text)].map((t) => reviewed(t, path)));
  return read.map(resultOf).reduce(lower);
}
async function unseenIn(text: string, path: string): Promise<Lines[]> {
  const each = await Promise.all(bareTexts(text).map(async (bare) => unseen(functionsIn(bare), namedLines(await reviewed(bare, path, NAMING)))));
  return each.flat();
}

async function measure(c: Changed): Promise<Scored> {
  const text = readFileSync(c.path, "utf8");
  const [after, before, hidden] = await Promise.all([scored(text, c.path), c.was ? scored(atHead(c.was), c.was) : null, unseenIn(text, c.path)]);
  return { path: c.path, before: before?.score ?? null, after: after.score, findings: after.findings, unseen: hidden };
}

const rows = await Promise.all(changed.map(measure)).catch((e: Error) => unmeasured(e.message));
mkdirSync("tools/out", { recursive: true });
writeFileSync(CACHE, JSON.stringify(cache));

const shown = (r: Scored): string => "  " + r.path + "  " + (r.before === null ? "new" : r.before.toFixed(2)) + " → " + r.after.toFixed(2);
const refused = refusals(rows);
if (!refused.length) {
  console.log("code health: " + rows.length + " file(s) measured, none below its score at HEAD, none new below 10, no function unread");
  for (const r of rows) console.log(shown(r));
  process.exit(0);
}
console.log("code health: FAIL — a changed file may not score below HEAD's copy, a new file must score 10, and neither may hold a function the CLI does not read:");
for (const r of refused) {
  console.log(shown(r));
  for (const f of r.findings) console.log("      " + f);
  for (const u of r.unseen) console.log("      a function the CLI does not read, so does not score (lines " + u.start + "-" + u.end + "): give it a name of its own");
}
console.log("restructure until each scores at least its HEAD score (10 for a new file), the suite still green; `npm run test:health` re-reads");
process.exit(1);
