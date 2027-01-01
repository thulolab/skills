import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, symlinkSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { run, article } from "./article-fixture.mjs";

const tools = join(import.meta.dirname,"../../skills/growth/thulolab-article/scripts");
const url = "https://site.example/basil/";
const body = '<main><article><h1>Growing basil</h1><p>Water basil when the top of the soil feels dry, and not before.</p><p>If yours keeps dying, you are probably being too kind to it. Wet roots can rot. If the soil is damp, wait until it dries. Choose a bright sill.</p><h2 id="care">More help</h2><a href="/pots/#size">pots</a><a href="/light/">light</a><a href="/herbs/">herbs</a><a href="/soil/">soil</a></article></main>';

const quotation = {id:"feet",quote:"Basil likes warm feet and a dry collar.",attribution:"Garden Book",source:{url:"https://garden.example/book",read:"2026-12-01",passage:"Basil likes warm feet and a dry collar. Keep it off the floor in winter."}};

function fixture(t) {
  let folder, record, readers;
  run({
    record(data,at) { folder = dirname(at("fixture","")); record = data; },
    readings(data) { readers = data; }
  });
  t.after(() => rmSync(folder,{recursive:true,force:true}));
  const write = (file,data) => {
    const path = join(folder,file);
    mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,typeof data === "string" ? data : JSON.stringify(data));
  };
  write.folder = folder;
  const build = (page,html) => write("build/" + page + "index.html",html);
  build("",'<a href="/basil/#care">Basil care</a>');
  build("basil/",body);
  for (const page of ["pots","light","herbs","soil"]) build(page + "/",'<main id="size">An answer</main>');
  const audit = () => {
    const r = spawnSync("python3",[join(tools,"links.py"),"build",url],{cwd:folder,encoding:"utf8"});
    assert.ok(r.stdout,r.stderr);
    return JSON.parse(r.stdout);
  };
  const report = audit();
  assert.deepEqual(report.errors,[]);
  record.revision = report.revision;
  record.search.country = "us";
  record.search.experiment.url = url;
  record.links = Object.fromEntries(report.body.map(row => [row.target,{...row,need:"Help choosing " + row.label}]));
  const text = readers["editor-1.json"].text;
  const panel = Object.keys(readers).filter(f => !f.startsWith("questions"));
  const second = panel.map((file,i) => {
    const name = file.replace(/-\d+/, "-" + (i+3));
    readers[name] = {...readers[file],by:"new reader " + i};
    return name;
  });
  record.readers = second.filter(f => f.startsWith("visitor")).map(file => ({
    by:readers[file].by,opening:"Water basil when",turn:"Wet roots can rot.",payoff:"Choose a bright sill.",
    expected:"When to water",continuedBecause:"My plant looks wet",tookAway:"Check the soil before watering",unresolved:[]
  }));
  record.rounds = [{text,panel,findings:[],retests:[]},{text,panel:second,findings:[],retests:[]}];
  write("rounds/1.md",article);
  write("rounds/2.md",article);
  write("quotes.json",{version:1,quotes:[quotation]});
  const finish = (...more) => {
    for (const [file,reading] of Object.entries(readers)) write("readings/" + file,reading);
    write("record.json",record);
    const r = spawnSync("node",[join(tools,"finish.mjs"),".","build",url,"--source","source.tsv","--pages","pages.tsv",...more],{cwd:folder,encoding:"utf8"});
    return {code:r.status,out:r.stdout+r.stderr};
  };
  return {audit,finish,record,readers,build,write};
}

test("a complete two-panel review runs the real search, build and editorial checks", t => {
  const {finish,record,build} = fixture(t);
  const result = finish();
  assert.equal(result.code,0,result.out);
  assert.match(result.out,/after 2 rounds/);
  build("pots/",'<main id="size">Different guidance</main>');
  assert.match(finish().out,/Recheck the changed destination/);
  build("basil/",body + "changed");
  assert.match(finish().out,/different build/);
  record.rounds.pop();
  assert.match(finish().out,/two independent rounds/);
});

test("detect incoming and outgoing broken sections, vague labels, duplicates, orphan and non-body padding", t => {
  const {audit,build} = fixture(t);
  build("",'<a href="/basil/#renamed">Basil</a>');
  build("basil/",body.replace(">pots<",">click here<").replace("/herbs/","/light/").replace("/soil/","/missing/") + '<aside><a href="/soil/">Next</a></aside>');
  build("pots/",'<main id="size"><p id="size">Repeated</p></main>');
  const errors = audit().errors.join("\n");
  for (const match of [/renamed/,/ambiguous fragment.*pots/,/descriptive/,/Repeated body/,/Missing destination/,/need 4/]) assert.match(errors,match);
  build("","No links");
  assert.match(audit().errors.join("\n"),/No inbound.*\nNo indexable path/);
});

test("a stale or repeated reader and an unresolved issue prevent completion", async t => {
  const {record,readers,finish,write} = fixture(t);
  const visitor = readers[record.rounds[1].panel.at(-1)];
  const name = visitor.by;
  visitor.by = "writer";
  assert.match(finish().out,/fresh reviewer/);
  visitor.by = name;
  record.rounds[0].findings.push({id:"wet",quote:"Wet roots can rot.",problem:"What should I do now?"});
  assert.match(finish().out,/retest every/);
  record.rounds[1].retests.push({id:"wet",change:"Moved the action earlier",by:name,outcome:"Chose to wait",quote:"If the soil is damp, wait until it dries.",result:"open"});
  assert.match(finish().out,/revise the failed draft/);
  const earlier = article.replace("If the soil is damp, wait until it dries. ","");
  write("rounds/1.md",earlier);
  const hash = (await import("node:crypto")).createHash("sha256").update("How to Grow Basil on a Windowsill\n\nBasil on a windowsill needs light, a pot that drains and a pinch above the leaves.\n"+earlier.split("---\n").at(-1).trim()).digest("hex").slice(0,16);
  record.rounds[0].text = hash;
  for (const file of record.rounds[0].panel) readers[file].text = hash;
  assert.match(finish().out,/carry the open/);
  record.rounds[1].retests[0].result = "resolved";
  record.readers[0].turn = "This is made up";
  assert.match(finish().out,/passages must occur in order/);
  record.readers[0].turn = "Wet roots can rot.";
  record.readers[0].unresolved = ["I still don't know why"];
  assert.match(finish().out,/Resolve and retest/);
});

test("a panel member who read another revision prevents completion", t => {
  const {record,readers,finish} = fixture(t);
  for (const round of record.rounds) for (const file of round.panel.filter(one => !one.startsWith("facts"))) {
    const {text} = readers[file];
    readers[file].text = "0123456789abcdef";
    const {code,out} = finish();
    assert.equal(code,1,out);
    assert.ok(out.includes("wrong text in " + file),out);
    readers[file].text = text;
  }
  assert.equal(finish().code,0);
});

test("a source outside the site is checked on the page the reader gets", t => {
  const {finish,record,readers,write,build,audit} = fixture(t);
  const diary = "https://diary.example/basil";
  const told = article.replace("Choose a bright sill.",`Choose a bright sill. Ruth Stout wrote [her diary of that summer](${diary}).`);
  const shown = rel => body.replace("Choose a bright sill.",`Choose a bright sill. Ruth Stout wrote <a${rel} href="${diary}">her diary of that summer</a>.`);
  write("article.md",told);
  const hash = spawnSync("node",[join(tools,"../../thulolab-seo/scripts/check-article.mjs"),"--hash",join(write.folder,"article.md")],{encoding:"utf8"}).stdout.trim();
  for (const n of [1,2]) { write(`rounds/${n}.md`,told); record.rounds[n-1].text = hash; }
  for (const [file,reading] of Object.entries(readers)) if (reading.text && !file.startsWith("facts")) reading.text = hash;
  record.outside = [{link:diary,relation:"cited"}];
  const serve = rel => { build("basil/",shown(rel)); record.revision = audit().revision; };
  serve("");
  const good = finish("--outside-links");
  assert.doesNotMatch(good.out,/links: |record\.links|not a function/);
  serve(' rel="nofollow"');
  assert.match(finish("--outside-links").out,/diary\.example.*wrong for cited/);
});

test("a linked skills folder still runs the final check", t => {
  const {finish,record,write} = fixture(t);
  assert.equal(finish().code,0);
  const linked = join(write.folder,"linked");
  symlinkSync(tools,linked);
  const start = (...args) => spawnSync("node",[join(linked,"finish.mjs"),...args],{cwd:write.folder,encoding:"utf8"});
  const usage = start();
  assert.equal(usage.status,1);
  assert.match(usage.stderr,/Usage: finish\.mjs/);
  record.rounds.pop();
  finish();
  const refused = start(".","build",url,"--source","source.tsv","--pages","pages.tsv");
  assert.equal(refused.status,1);
  assert.match(refused.stderr,/two independent rounds/);
});

test("rounds may stand in a file of their own, and only in one place", t => {
  const {finish,record,write} = fixture(t);
  const {rounds} = record;
  write("record-rounds.json",{rounds});
  assert.match(finish().out,/not in both/);
  delete record.rounds;
  assert.match(finish().out,/after 2 rounds/);
});

test("a long record may stand in numbered parts, joined in order", t => {
  const {finish,record,write} = fixture(t);
  const {rounds,claims} = record;
  delete record.rounds;
  delete record.claims;
  write("record-claims.json",{claims});
  write("record-rounds-2.json",{rounds:rounds.slice(0,1)});
  write("record-rounds-10.json",{rounds:rounds.slice(1)});
  assert.match(finish().out,/after 2 rounds/);
  write("record-rounds-2.json",{rounds:rounds.slice(1)});
  write("record-rounds-10.json",{rounds:rounds.slice(0,1)});
  assert.equal(finish().code,1);
  write("record-rounds-2.json",{rounds:{first:rounds[0]}});
  assert.match(finish().out,/Only a list can continue/);
});

test("a quotation without a record, or with other words than its source, prevents completion", t => {
  const {finish,write} = fixture(t);
  write("quotes.json",{version:1,quotes:[]});
  assert.match(finish().out,/quotes\.json source: "Basil likes warm feet.*has no record/);
  write("quotes.json",{version:1,quotes:[{...quotation,source:{...quotation.source,passage:"Basil likes cold feet and a dry collar."}}]});
  assert.match(finish().out,/quotes\.json feet altered: .*"warm"/);
  write("quotes.json",{version:1,quotes:[quotation,quotation]});
  assert.match(finish().out,/each have their own id/);
  write("quotes.json",{version:1,quotes:[quotation]});
  assert.equal(finish().code,0);
});
