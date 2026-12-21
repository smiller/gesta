import { nsOf } from "./keys.ts";
import { imgHash, importTarget, onDisk, type EntryFile } from "./names.ts";
import { fileBody, filePath, type ExportFile } from "./files.ts";

/* the MIRROR restores the journal as it stands; the ARCHIVES, one zip per
   moved root once a day, hold the earlier states it by design does not */
export const MIRROR_DIR = "current";
/* names only where the FILE lands: an archive's members still sit under
   <namespace>/<root>/… and import unchanged */
export const ARCHIVE_DIR = "archive";
export const MANIFESTS_DIR = ARCHIVE_DIR + "/manifests";
/* the whole export in one file, for a reader with no folder picker; its
   manifest row sits under this path beside the mirror's, which never begin
   with it */
export const READER_ZIP = "reader/gesta.zip";
/* memoised on the per-run record. Its PAIR is the size in the listing: a
   hash alone cannot tell a file that is there from one deleted or truncated
   under us, the failure a recovery artifact must never have */
export function fileSig(f: ExportFile): string {
  return f.sig || (f.sig = imgHash(fileBody(f)));
}
/* the size AS THE FOLDER WILL REPORT IT — UTF-8 bytes for a doc. A
   character count agrees only for ASCII, and 6,749 of 7,634 files carried
   non-ASCII (MEASURED), so `.length` would let the dedup skip nothing.
   COUNTED, NOT ENCODED: a surrogate pair is one four-byte code point, a lone
   half a three-byte replacement (pin: plans.test › fileSize counts UTF-8
   bytes as the folder will report them) */
const isHighSurrogate = (c: number): boolean => c >= 0xD800 && c < 0xDC00;
const isLowSurrogate = (c: number): boolean => c >= 0xDC00 && c < 0xE000;
function utf8Width(body: string, i: number): number {
  const c = body.charCodeAt(i);
  if (c < 0x80) return 1;
  if (c < 0x800) return 2;
  return isHighSurrogate(c) && isLowSurrogate(body.charCodeAt(i + 1)) ? 4 : 3;
}
export function fileSize(f: ExportFile): number {
  const body = fileBody(f);
  if (typeof body !== "string") return body.length;
  let n = 0;
  for (let i = 0; i < body.length; i++) {
    const w = utf8Width(body, i);
    n += w;
    if (w === 4) i++;
  }
  return n;
}
/* a picture this app wrote beside an entry: <stem>-img-<n>.<ext>, where
   the STEM names an entry we have actually SEEN — one this export produced
   or one whose file sits in the folder — never merely a name that parses:
   a named entry may be called anything, so a reader's own holiday-img-1.jpg
   would read as ours and go. A stem per SHAPE of entry: a day's picture
   answers to the bare arm, a namespaced one to the flat, whose first
   segment must name a namespace (pin: plans.test › sidecarOfOurs: the stem
   must name an entry we have seen) */
export const SIDECAR = /^(.*)-img-\d+\.[A-Za-z0-9]+$/;
export function sidecarOfOurs(path: string, known: Record<string, true>): boolean {
  const cut = path.lastIndexOf("/"), dir = cut < 0 ? "" : path.slice(0, cut + 1);
  const hit = SIDECAR.exec(path.slice(cut + 1));
  if (!hit) return false;
  if (known[dir + hit[1] + ".md"]) return true;
  const parts = hit[1].split("--");
  return parts.length > 1 && !!nsOf(parts[0]) && !!known[dir + parts[parts.length - 1] + ".md"];
}
/* THE BELT on the reconcile: a stale set this large is a symptom, not a
   tidy-up. A count cannot work — the real first sweep was 2,039 of 14,631
   files, 13.9% (MEASURED) — so half, with a floor that keeps the fraction
   from switching itself off on a small folder (pin: plans.test ›
   reconcilePlan's floor). A refusal deletes nothing and reports the count
   (pin: plans.test › reconcilePlan refuses a sweep past the floor) */
export const RECONCILE_FLOOR = 20;
export interface Reconcile { drop: string[]; refused: number }
/* which files in the mirror the journal no longer contains — an unswept
   mirror imported into a fresh journal resurrects every re-keyed entry as
   a duplicate. Pure: names in, names out. THE TEST IS "WOULD THIS APP HAVE
   WRITTEN THIS NAME", never "is this name unfamiliar" — the folder is the
   user's own storage. An entry this tab cannot read is UNKNOWN, not gone,
   and its files under both stems are spared. The tier ROOT is not swept
   here: a flat copy there is under a stricter test (pin: plans.test ›
   reconcilePlan drops only nested ghosts of ours, and spares the unread) */
type PathSet = Record<string, true>;
const folded = (paths: string[]): PathSet => {
  const out: PathSet = Object.create(null);
  for (const p of paths) out[onDisk(p)] = true;
  return out;
};
/* a file standing under a name we write in other capitals: a disk that
   ignores case writes the new into the old, whose listed name the sweep then
   took for a stale file, deleting it (pin: io.test › writeBackup: names
   changed only in their capitals). One written under the new name before and
   still listed under the old stands in a folder that would not go, and is
   left: it was deleted and written again by every run (pin: io.test ›
   writeBackup: a folder holding a file not ours) */
export interface Recased { old: string; now: string }
export function recasedFiles(present: Record<string, number>, expected: ExportFile[], manifest: Manifest): Recased[] {
  const names = expected.map(filePath), exact = new Set(names), any = new Map(names.map((p) => [onDisk(p), p]));
  const settled = (now: string): boolean => now in manifest && !(now in present);
  return Object.keys(present).filter((p) => !exact.has(p)).flatMap((old) => {
    const now = any.get(onDisk(old));
    return now === undefined || settled(now) ? [] : [{ old, now }];
  });
}
/* the files of a run in the order they are written, each batch's old names
   removed just before it: a name's own file, or the whole of the topmost
   folder renamed, which takes its new capitals only once empty (pin: io.test ›
   writeBackup: a run stopped as it renames by capitals) */
export interface Batch { old: string[]; files: ExportFile[] }
const PLAIN = "";
function placeOf({ old, now }: Recased): string {
  const was = old.split("/"), is = now.split("/"), at = is.findIndex((seg, i) => seg !== was[i]);
  return is.slice(0, at + 1).join("/") + (at < is.length - 1 ? "/" : "");
}
const placesAbove = (path: string): string[] => [path, ...path.split("/").slice(0, -1).map((_, i, segs) => segs.slice(0, i + 1).join("/") + "/")];
export function batchesOf(files: ExportFile[], recased: Recased[]): Batch[] {
  const by = new Map<string, Batch>([[PLAIN, { old: [], files: [] }]]);
  for (const r of recased) {
    const place = placeOf(r), batch = by.get(place) ?? { old: [], files: [] };
    batch.old.push(r.old);
    by.set(place, batch);
  }
  for (const f of files) by.get(placesAbove(filePath(f)).find((p) => by.has(p)) ?? PLAIN)!.files.push(f);
  return [...by.values()];
}
/* the deepest first, a folder going only once empty */
export function recasedFolders(paths: string[], expected: ExportFile[]): string[] {
  const above = (p: string): string[] => p.split("/").slice(0, -1).map((_, i, segs) => segs.slice(0, i + 1).join("/"));
  const kept = new Set(expected.flatMap((f) => above(filePath(f))));
  return [...new Set(paths.flatMap(above))].filter((d) => !kept.has(d)).sort((a, b) => b.length - a.length);
}
function sparedPaths(unread?: EntryFile[] | null): PathSet {
  return folded((unread || []).flatMap(({ dir, base, flatBase }) => [dir + base + ".md", dir + flatBase, dir + base]));
}
/* every .md we know of, live or ghost, by the import's own question: a
   foreign notes/commonplace/Ideas.md is nobody's (pin: plans.test › reconcilePlan:
   a namespace word below the tier root is not ours) */
function knownDocs(here: string[], keep: PathSet): PathSet {
  const known: PathSet = Object.create(null);
  for (const path of here) if (importTarget(path)) known[path] = true;
  for (const path of Object.keys(keep)) if (/\.md$/i.test(path)) known[path] = true;
  return known;
}
function sparedSidecar(path: string, spared: PathSet): boolean {
  const at = path.lastIndexOf("/"), stem = SIDECAR.exec(path.slice(at + 1));
  return !!stem && !!spared[onDisk(path.slice(0, at + 1) + stem[1])];
}
function isGhost(path: string, sets: { keep: PathSet; spared: PathSet; known: PathSet }): boolean {
  const any = onDisk(path);
  if (sets.keep[any] || !path.includes("/")) return false;
  if (sets.spared[any] || sparedSidecar(path, sets.spared)) return false;
  return !!sets.known[path] || sidecarOfOurs(path, sets.known);
}
export function reconcilePlan(present: Record<string, number>, expected: ExportFile[], unread?: EntryFile[] | null): Reconcile {
  const here = Object.keys(present), keep: PathSet = Object.create(null);
  for (const f of expected) keep[filePath(f)] = true;
  const sets = { keep: folded(Object.keys(keep)), spared: sparedPaths(unread), known: knownDocs(here, keep) };
  const drop = here.filter((path) => isGhost(path, sets));
  const over = drop.length > Math.max(RECONCILE_FLOOR, here.length / 2);
  return { drop: over ? [] : drop, refused: over ? drop.length : 0 };
}
export interface ManifestRow { sig: string; size: number }
export type Manifest = Record<string, ManifestRow>;
/* which of `files` a run must write: the answer to one edited sentence
   rewriting all 14,295 mirror files. Anything not positively known up to
   date is WRITTEN — a needless write costs one file, a wrong skip a hole
   nobody sees until they restore (pin: plans.test › dedupFiles: anything not
   positively known up to date is written) */
export function dedupFiles(files: ExportFile[], manifest: Manifest, present: Record<string, number>): ExportFile[] {
  const sizes = new Map(Object.keys(present).map((p) => [onDisk(p), present[p]]));
  return files.filter((f) => {
    const at = filePath(f), was = manifest[at];
    return !was || (present[at] ?? sizes.get(onDisk(at))) !== was.size || was.sig !== fileSig(f);
  });
}
export interface BackupPlan { writeMirror: boolean; dated: string | null; reconcile: boolean }
/* THE DEDUP MAY SKIP ON ITS OWN; THE RECONCILE MAY NOT DELETE ON ITS OWN.
   A tab overtaken elsewhere exports a journal short of entries another tab
   wrote, and every one reads as a ghost. A wrong skip heals next run; a
   wrong delete costs the entry. So the delete needs proof, and the shared
   signature is it: the folder's bookkeeping says what this tab last
   committed only if no one else has committed since (pin: plans.test ›
   backupPlan: the mirror on signature, the archives once per day, the
   reconcile only ours) */
export interface LastRun { dated: string | null; sig: string | null; ours: boolean }
export function backupPlan(today: string, sig: string, last: LastRun): BackupPlan {
  const writeMirror = sig !== last.sig;
  return { writeMirror, dated: today !== last.dated ? today : null, reconcile: writeMirror && !!last.ours };
}
/* the archive a file belongs to; a key that is neither a day nor a
   namespace with a tag takes none, and that is reported rather than only
   skipped — a silent exclusion from every archive is what nothing would
   surface (pin: plans.test › rootOf: a file answers with its archive, or
   with nothing) */
export function rootOf(f: ExportFile): string | null {
  if (f.root) return f.root;
  console.error("backup: no archive holds " + filePath(f) + " — its key is neither a day nor a namespace");
  return null;
}
/* a root's whole state in one string, over PATHS as well as contents so a
   deletion moves it; sorted, so ordering cannot; VERSIONED, the version
   being the only lever over an archive's format. The NUL delimiter is
   spelled as an escape, never a literal byte (pin: plans.test › rootSig: a
   deletion moves it, order does not, and it is versioned) */
export function rootSig(files: ExportFile[]): string {
  const parts = files.map((f) => filePath(f) + "\u0000" + fileSig(f));
  parts.sort();
  const joined = parts.join("\u0000");
  return "1." + imgHash(joined) + "." + joined.length;
}
export interface ArchiveRecord { sig: string; at?: string }
export type Archived = Record<string, ArchiveRecord | string>;
export interface ArchiveGroup { root: string; sig: string; files: ExportFile[] }
/* WHICH ROOTS OWE AN ARCHIVE. Per root every time, so a quiet root costs
   nothing and no declaration about change rate can rot (MEASURED: the
   bookshelf declared itself quiet and had grown 185% in six days). Two
   witnesses, as the mirror's dedup takes: what we last WROTE and what is
   THERE; anything not corroborated is archived (pin: plans.test ›
   archivePlan writes anything not positively corroborated) */
function byRoot(files: ExportFile[]): Record<string, ExportFile[]> {
  const by: Record<string, ExportFile[]> = Object.create(null);
  for (const f of files) {
    const at = rootOf(f);
    if (at) (by[at] ??= []).push(f);
  }
  return by;
}
function corroborated(was: ArchiveRecord | string | undefined, sig: string, present: Record<string, unknown>): boolean {
  if (!was || typeof was !== "object") return false;
  return was.sig === sig && !!was.at && present[was.at] !== undefined;
}
export function archivePlan(files: ExportFile[], archived: Archived, present: Record<string, unknown>): ArchiveGroup[] {
  const by = byRoot(files), out: ArchiveGroup[] = [];
  for (const at of Object.keys(by).sort()) {
    const sig = rootSig(by[at]);
    if (!corroborated(archived[at], sig, present)) out.push({ root: at, sig, files: by[at] });
  }
  return out;
}
/* WHICH ROOTS EXISTED THIS RUN, and where each one's state is kept — the
   archive folder cannot say, since nothing prunes an archive and a root
   deleted after its last one keeps a zip a restore would honour (seven
   author roots retired in one day). A POSITIVE RECORD. The roots arrive as
   their own argument, knowable from keys without a body read. EVERY LINE
   TERMINATED (MEASURED: a shell while-read loop drops an unterminated last
   line), the empty case EMPTY (pin: plans.test › rootManifest: every line
   terminated) */
export function rootManifest(roots: (string | null)[], archived: Archived): string {
  const seen: Record<string, true> = Object.create(null);
  for (const r of roots) if (r) seen[r] = true;
  const lines = Object.keys(seen).sort().map((r) => {
    const was = archived[r];
    return was && typeof was === "object" && was.at ? r + "\t" + was.at : r;
  });
  return lines.length ? lines.join("\n") + "\n" : "";
}
/* the bundle, as the mirror's dedup: written unless what we last wrote and
   what is there both vouch for it (pin: plans.test › bundleDue) */
export function bundleDue(files: ExportFile[], was: ManifestRow | undefined, present: number | null): boolean {
  return !was || present !== was.size || was.sig !== rootSig(files);
}
/* what a run's failures withhold: a lost write both scalars, a blind sweep
   the mirror's signature alone; the bundle's own failure neither, every
   file of the mirror having landed */
export function withheld(failures: { name: string; sweep?: boolean; blind?: boolean }[]): { lostWrite: boolean; blind: boolean } {
  return {
    lostWrite: failures.some((x) => !x.sweep && !x.blind && x.name !== READER_ZIP),
    blind: failures.some((x) => x.blind),
  };
}
