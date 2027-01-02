import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { article, run } from "./article-fixture.mjs";

export const tools = join(import.meta.dirname,"../../skills/growth/thulolab-article/scripts");
export const url = "https://site.example/basil/";
export const body = '<main><article><h1>Growing basil</h1><p>Water basil when the top of the soil feels dry, and not before.</p><p>If yours keeps dying, you are probably being too kind to it. Wet roots can rot. If the soil is damp, wait until it dries. Choose a bright sill.</p><h2 id="care">More help</h2><a href="/pots/#size">pots</a><a href="/light/">light</a><a href="/herbs/">herbs</a><a href="/soil/">soil</a></article></main>';

export const quotation = {id:"feet",quote:"Basil likes warm feet and a dry collar.",attribution:"Garden Book",source:{url:"https://garden.example/book",read:"2026-12-01",passage:"Basil likes warm feet and a dry collar. Keep it off the floor in winter."}};

export function fixture(t) {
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
