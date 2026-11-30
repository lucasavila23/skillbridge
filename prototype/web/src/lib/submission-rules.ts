export const MAX_CODE_FILES = 5;
export const MAX_TOTAL_BYTES = 100_000;
export const ALLOWED_EXT = [".py", ".js", ".ts", ".tsx", ".jsx", ".java", ".sql", ".md", ".txt", ".json", ".csv", ".html", ".css"];

export type RawFile = { name: string; bytes: Uint8Array };
export type RuleResult =
  | { ok: true; files: { name: string; content: string }[] }
  | { ok: false; error: string };

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** V-A2: every rejection returns a reason the student can act on. */
export function checkSubmission(name: string, email: string, raw: RawFile[]): RuleResult {
  if (!name.trim()) return { ok: false, error: "Enter your name." };
  if (!EMAIL.test(email.trim())) return { ok: false, error: "Enter a valid email." };
  const files = raw;
  if (files.length === 0) return { ok: false, error: "Upload your files." };

  const readmes = files.filter((f) => f.name.toLowerCase() === "readme.md");
  if (readmes.length !== 1) return { ok: false, error: "Include exactly one README.md." };
  if (files.length - 1 > MAX_CODE_FILES)
    return { ok: false, error: `At most ${MAX_CODE_FILES} files plus README.md.` };

  const total = files.reduce((n, f) => n + f.bytes.length, 0);
  if (total > MAX_TOTAL_BYTES) return { ok: false, error: "Files are larger than 100 KB in total." };
  if (new Set(files.map((f) => f.name.toLowerCase())).size !== files.length)
    return { ok: false, error: "Two files have the same name." };

  const out: { name: string; content: string }[] = [];
  for (const f of files) {
    const ext = f.name.slice(f.name.lastIndexOf(".")).toLowerCase();
    if (!f.name.includes(".") || !ALLOWED_EXT.includes(ext))
      return { ok: false, error: `${f.name}: file type not allowed.` };
    let content: string;
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(f.bytes);
    } catch {
      return { ok: false, error: `${f.name}: file is not plain text.` };
    }
    if (content.includes("\u0000")) return { ok: false, error: `${f.name}: file is not plain text.` };
    out.push({ name: f.name, content });
  }
  return { ok: true, files: out };
}
