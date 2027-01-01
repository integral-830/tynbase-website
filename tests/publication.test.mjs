import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { posts, REAL } from "../src/content.mjs";
import { absolute, name, profile } from "../src/publication.mjs";

const read = path => readFileSync("dist/" + path, "utf8");
test("published articles share canonical addresses, feeds, author links and previews", () => {
  const rss = read("rss.xml"), map = read("sitemap.xml"), archive = read(profile+"index.html");
  const live = posts(false, REAL);
  assert.equal(rss.match(/<item>/g)?.length || 0, live.length);
  for (const p of live) {
    const path = "blog/"+p.slug+"/", url = absolute(path);
    const html = read(path+"index.html");
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.equal(schema.url, url);
    assert.equal(schema.datePublished, p.date);
    assert.equal(schema.dateModified, p.updated || p.date);
    assert.ok(html.includes(`rel="canonical" href="${url}"`));
    assert.ok(map.includes("<loc>"+url+"</loc>") && rss.includes("<guid>"+url+"</guid>"));
    if (p.author === name) {
      assert.equal(schema.author.url, absolute(profile));
      assert.ok(archive.includes(path) && html.includes("Founder &amp; Lead Engineer, TynBase"));
    }
    const png = readFileSync("dist/"+path+"preview.png");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200,630]);
  }
});

test("January evidence keeps unrun attempts and reproducible absolute values", () => {
  const rows = file => read("research/"+file+".csv").trim().split("\n").slice(1).map(r=>r.split(","));
  const times = rows("branch").map(r=>Number(r[1])).sort((a,b)=>a-b);
  assert.equal(times.length,200);
  assert.deepEqual([182,189,196].map(i=>times[i]),[724555794,727976006,736192523]);
  assert.equal(Math.max(...rows("seed").map(r=>Number(r[1]))),1256739514);
  const large = rows("reducer").filter(r=>r[0]==="1000000");
  assert.equal(large.length,10);
  assert.equal(Math.round(large.reduce((n,r)=>n+Number(r[4]),0)/10),790579);
  assert.deepEqual(rows("delay").map(r=>r[1]),[...Array(4).fill("detected"),"missed",...Array(5).fill("not_run")]);
});
