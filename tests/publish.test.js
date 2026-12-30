import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("publishing replaces the site's folder and keeps everything else", (t) => {
  const tmp = mkdtempSync(join(tmpdir(), "publish-")), at = (...p) => join(tmp, ...p);
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  for (const d of ["site", "pages/tynbase", "pages/other"]) mkdirSync(at(d), { recursive: true });
  for (const [f, text] of [["site/index.html", "new"], ["site/404.html", "missing"], ["pages/tynbase/old.html", "old"], ["pages/other/kept.txt", "kept"]]) writeFileSync(at(f), text);
  execFileSync("sh", ["deploy/publish.sh", at("site"), at("pages")]);
  assert.ok(!existsSync(at("pages/tynbase/old.html")));
  assert.equal(readFileSync(at("pages/tynbase/index.html"), "utf8"), "new");
  assert.equal(readFileSync(at("pages/other/kept.txt"), "utf8"), "kept");
  assert.equal(readFileSync(at("pages/404.html"), "utf8"), "missing");
  assert.match(readFileSync(at("pages/index.html"), "utf8"), /url=\/tynbase\//);
  assert.ok(existsSync(at("pages/.nojekyll")));
  assert.throws(() => execFileSync("sh", ["deploy/publish.sh", at("nothing"), at("pages")], { stdio: "ignore" }));
});
