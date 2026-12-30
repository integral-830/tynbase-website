import { readFileSync, writeFileSync } from "node:fs";
import { parse, posts, REAL } from "../src/content.mjs";

export function publishNext(journal, today) {
  const all = posts(true, journal);
  if (all.some(p => p.status === "published" && p.date === today)) return;
  const [next] = all.filter(p => p.status === "queued").sort((a, b) =>
    (a.order ?? Infinity) - (b.order ?? Infinity) || a.slug.localeCompare(b.slug));
  if (!next) return;

  const source = readFileSync(next.file, "utf8");
  const updated = source.replace(/^status:[ \t]*queued[ \t]*(\r?)$/m, `status: published$1\ndate: ${today}`);
  const post = parse(next.slug, updated);
  if (post.status !== "published" || post.date !== today || post.body !== next.body)
    throw new Error(`${next.slug}: expected a status: queued line without a date`);
  writeFileSync(next.file, updated);
}

if (import.meta.main) publishNext(REAL, new Date().toISOString().slice(0, 10));
