import { nsOf, isDayKey, tagParts } from "./keys.ts";

export const utf8 = new TextEncoder();
/* a sidecar's name as the markdown wrote it, as against a data:, http(s): or
   absolute source */
export const RELATIVE_SRC = /^(?!(?:[a-z][a-z0-9+.-]*:|\/\/|\/))/i;
/* Spelled ONCE: entryFile builds a day's path from this and importTarget
   checks a day's path against it, so the two agree by construction. Not a
   namespace: a day's key is its date, and this word never enters one (pin:
   names.test › dayDir derives the year folder from the key) */
export function dayDir(date: string): string { return "journal/" + date.slice(0, 4); }
/* collapsed to "-" wherever a name becomes a filename: the filename IS the
   import key */
export const FILE_UNSAFE_RE = /[\\/:*?"<>|]+/g;
/* the filesystem's limit on ONE path component */
export const FILE_BYTES = 255;
/* the LOWER ceiling a WRITTEN name has to clear: Chromium's createWritable()
   writes through a "<name>.crswap" sibling, and the sibling is what
   overflows. MEASURED on the book essays, whose filenames sat at exactly
   255: InvalidStateError at write time, with text about state having
   changed since it was read from disk. */
export const WRITE_BYTES = FILE_BYTES - ".crswap".length;
/* THIS SETTLES KEYED ENTRIES, NOT THE WHOLE KEY SPACE: a day's tag is budgeted
   nowhere, and journal/<year>/<date>--<tag>.md outgrows the ceiling at a tag
   of ~233 bytes, left open (pin: names.test › entryName caps at NAME_BYTES) */
export const NAME_BYTES = WRITE_BYTES - ".md".length;
/* the ONE spelling of "trim to a UTF-8 byte budget": pre-sliced to bound the
   loop (a pasted-paragraph name re-encoded quadratically and stalled the
   tab), and never leaving a lone high surrogate at the tail, on which
   encodeURIComponent throws (pin: names.test › trimToBytes: bounded,
   multibyte-safe, no lone high surrogate) */
export function trimToBytes(s: string, budget: number): string {
  if (budget <= 0) return "";
  if (s.length > budget) s = s.slice(0, budget);
  while (utf8.encode(s).length > budget) s = s.slice(0, -1);
  const last = s.charCodeAt(s.length - 1);
  if (last >= 0xD800 && last <= 0xDBFF) s = s.slice(0, -1);
  return s;
}
/* FNV-1a over a string's char codes OR a byte array's values. An image's id
   IS this hash: the math moving re-keys every picture already stored (pin:
   names.test › imgHash: the string math must not move) */
export function imgHash(v: string | Uint8Array): string {
  const text = typeof v === "string";
  let h = 2166136261;
  for (let i = 0; i < v.length; i++) {
    h ^= text ? v.charCodeAt(i) : v[i];
    h = (h * 16777619) >>> 0;
  }
  return h.toString(36);
}
/* the ONE rule every key-minting path runs a name through, a sub-entry
   exactly as its parent. A title's ": " reads as the house " — " (a colon
   cannot live in a filename, and the bare "-" read wrong in a title; an
   unspaced colon keeps the plain collapse). "--" runs collapse to "-" and
   edge dashes are trimmed: the double dash is the sub-entry filename
   delimiter. The edge trims run to a FIXED POINT: name === entryName(name).
   A TRAILING DOT GOES WITH THE DASHES: a name becomes a DIRECTORY, and a
   directory whose name ends in a dot is skipped whole on import, silently
   (MEASURED: two folders alike but for the dot, the plain one restored all
   three files, the dotted one none). NEVER TO NOTHING: an all-dot name keeps
   every dot — refusing it was tried and reverted, the export layout already
   carrying such a name (pin: names.test › entryName: the house rules, run to
   a fixed point) */
export function entryName(raw: string | null | undefined): string {
  let s = (raw || "").replace(/: /g, " — ")
    .replace(FILE_UNSAFE_RE, "-").replace(/-{2,}/g, "-");
  s = trimToBytes(s, NAME_BYTES);
  let prev: string;
  do {
    prev = s;
    s = s.trim().replace(/^-+|-+$/g, "");
    if (/[^.]/.test(s)) s = s.replace(/\.+$/, "");
  } while (s !== prev);
  return s;
}
export const ARTICLE_URL_RE =
  /^https?:\/\/[^/?#\s]+\/(\d{4})\/(\d{2})\/(\d{2})\/([^/?#]+)\/?(?:[?#].*)?$/;
/* YYYY-MM-DD-slug, so a book of essays stays chronological by name. THREE
   outcomes, the whitelist deliberately OUT of the regex: null — not a dated
   article; the name; or "" — a dated article whose slug fails the [\w.-]
   whitelist, to be refused rather than mangled into a plausible key (pin:
   names.test › nameFromUrl: three outcomes) */
export function nameFromUrl(raw: string | null | undefined): string | null {
  const m = ARTICLE_URL_RE.exec((raw || "").trim());
  if (!m) return null;
  const name = m[1] + "-" + m[2] + "-" + m[3] + "-" + m[4];
  return /^[\w.-]+$/.test(name) ? name : "";
}
export interface Target { date: string; tag: string | null }
/* at ANY depth. An EMPTY segment is a malformed file, skipped rather than
   guessed at. No length gate: a foreign filesystem can hold a pair no one
   exported filename could, and a gate would refuse what the app itself
   mints. */
export function nsTarget(ns: string, names: string[]): Target | null {
  if (!names.length || names.indexOf("") !== -1) return null;
  return { date: ns, tag: names.join("/") };
}
/* The single answer to "which entry does this file overwrite". THE
   TOP-LEVEL DIRECTORY IS THE WHOLE OF THE QUESTION: an entry sits under
   journal/, commonplace/ or bookshelf/ at the top of the pick, or it is not an
   entry (MEASURED: every member of all 79 archives and every file in the
   mirror sits under one of the three). Loosening it widens what a backup
   deletes (pin: plans.test › reconcilePlan: a ghost sidecar goes under
   either spelling; a stranger's files stay) */
export function importTarget(path: string): Target | null {
  /* a sidecar beside its .md would otherwise read as a page of its own (pin:
     names.test › importTarget: only entry-shaped .md files target anything) */
  if (!/\.md$/i.test(path)) return null;
  const segs = path.split("/"), base = segs.pop()!.replace(/\.md$/i, "");
  /* a NAMESPACED entry is keyed by its PATH and tested FIRST: the day arm
     reads the basename, and a sub-entry named for a date would otherwise
     come back as that day's own entry, written over it and never mentioned
     (pin: names.test › importTarget: the namespace arm is tested FIRST) */
  if (nsOf(segs[0]))
    return nsTarget(segs[0], segs.slice(1).concat(base).map(entryName));
  /* ONE FOLDER WRITTEN, ONE FOLDER READ: a day's folder disagreeing with its
     name is a file somebody moved. The basename is read raw, not through the
     writer's fold — a gap left open, since tightening it would refuse files
     already on disk (pin: names.test › importTarget: the day arm reads the
     filename, in exactly its own folder) */
  const date = base.slice(0, 10);
  let tag: string | null = null;
  if (!isDayKey(date)) return null;
  if (segs.join("/") !== dayDir(date)) return null;
  const rest = base.slice(10);
  if (rest) {
    if (rest.slice(0, 2) !== "--") return null;
    tag = rest.slice(2);
    if (!tag) return null;
  }
  return { date, tag };
}
/* importTarget's inverse. `base` the bare stem the markdown's relative links
   want, `flatBase` the stem carrying the whole key (the sidecar's, and the
   collision check's), `root` which ARCHIVE the entry belongs to */
export interface EntryFile { dir: string; base: string; flatBase: string; root: string }
const safe = (s: string): string => s.replace(FILE_UNSAFE_RE, "-");
/* the same fold plus the one thing a folder name cannot end in, for the
   archive alone: nothing reads an archive's folder name back as a key, so
   it may be normalised where an entry's own path may not */
const dirSafe = (s: string): string => safe(s).replace(/\.+$/, "") || "-";
export function keyedFile(date: string, tag: string): EntryFile {
  const pp = tagParts(tag);
  const anc = pp.parent ? pp.parent.split("/").map(safe) : [];
  const leaf = safe(pp.leaf);
  /* EVERY separator becomes "--": a single String.replace substitutes only
     the first, which let two deep keys mint one filename with nothing
     reported (pin: names.test › entryFile: a keyed entry's folder IS its
     key, its flat stem opens with its namespace) */
  const flat = date + "--" + anc.concat(leaf).join("--");
  const root = date + "/" + dirSafe(pp.name);
  /* AN ANCESTOR ENDING IN A DOT CANNOT BE A DIRECTORY ("." and ".." are
     refused by getDirectoryHandle; any other dot-suffixed name succeeds and
     the folder is then skipped whole on import), so the entry takes the
     flat spelling. It lands at the export's root and does NOT round-trip
     (pin: names.test › entryFile: an ancestor ending in a dot flattens the
     entry, never its root) */
  if (anc.some((s) => /\.$/.test(s))) return { dir: "", base: flat, flatBase: flat, root };
  return { dir: date + "/" + (anc.length ? anc.join("/") + "/" : ""), base: leaf, flatBase: flat, root };
}
export function entryFile(date: string, tag?: string | null): EntryFile {
  if (nsOf(date) && tag) return keyedFile(date, tag);
  const base = safe(tag ? date + "--" + tag : date);
  const year = isDayKey(date) ? dayDir(date) : "";
  return { dir: year && year + "/", base, flatBase: base, root: year };
}
export function pictureKey(date: string, tag: string | null, src: string): string { return pictureIn(entryFile(date, tag), src); }
export function pictureIn(at: EntryFile, src: string): string { return at.dir + src; }
export interface FileJob { at: EntryFile; key: string }
export interface Collision { name: string; keys: [string, string] }
/* a name as the backup's disk tells it from another: it ignores case (pin:
   io.test › writeBackup: names changed only in their capitals) */
export const onDisk = (name: string): string => name.toLowerCase();
/* TWO ENTRIES, ONE FILENAME — the failure a folder cannot report: the
   second write overwrites the first and the run counts both. The fold maps a
   whole character class to "-", so "a/b" and "a:b" spell one name, and it
   bites a DAY's tag, stored as typed. Refusing the whole run is the loud
   direction. THE FLAT STEM IS THE ONE TO CHECK: it folds the separators the
   path keeps, so a path collision is always a flat collision and not the
   converse (pin: names.test › collidingFile: two entries claiming one flat
   stem refuse the run) */
export function collidingFile(jobs: FileJob[]): Collision | null {
  const seen: Record<string, { key: string; path: string }> = Object.create(null);
  let hit: Collision | null = null;
  for (const job of jobs) {
    const flat = job.at.flatBase + ".md", path = job.at.dir + job.at.base + ".md";
    let prev: { key: string; path: string } | null = seen[onDisk(flat)] || null;
    /* the SAME key twice is a drifted registry, not two entries claiming one
       file: refusing the run over it would be out of proportion (pin:
       names.test › collidingFile: the same key twice is a drifted registry) */
    if (prev && prev.key === job.key) prev = null;
    /* detect on the flat stem, but report the name the user would go
       looking for: the path where the pair collides there, the stem only
       when the two paths differ */
    if (prev && !hit)
      hit = { name: onDisk(prev.path) === onDisk(path) ? path : flat, keys: [prev.key, job.key] };
    seen[onDisk(flat)] = { key: job.key, path };
  }
  return hit;
}
/* the mirror's own spelling (MEASURED: 297 sidecars as `stem-img-N.webp`)
   (pin: names.test › nextImageName: one past the highest the text names) */
export function nextImageName(base: string, refs: string[]): string {
  let n = 0;
  const re = new RegExp("^" + base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "-img-(\\d+)\\.\\w+$");
  for (const r of refs) { const m = re.exec(r); if (m) n = Math.max(n, +m[1]); }
  return base + "-img-" + (n + 1) + ".webp";
}
