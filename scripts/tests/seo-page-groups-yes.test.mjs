import test from "node:test";
import assert from "node:assert/strict";
import { add, against, approval, change, commit, drop, everywhere, full, groups, ok, open, put, read, refused, started, urls, write } from "./page-groups-site.mjs";

test("a group typed into the file without a person is refused at every door", () => {
  const made = full();
  commit(made);
  add(made, urls("/cities/", 0, 10));
  change(made, (file) => { file.groups.cities = { scope: ["/cities/"], frozen: 0 }; });
  everywhere(made, /cities is new and nobody is named for it[\s\S]*page-groups\.ts open/);
  refused(against(made), /cities is new and nobody is named for it/);
  change(made, (file) => { Object.assign(file.groups.cities, { openedBy: "migrate", openedAt: file.started.date }); });
  everywhere(made, /cities claims to come from the migration, and the earlier record does not have it/);
  refused(against(made), /cities claims to come from the migration/);
});

test("forty-nine folders inside one group are not forty-nine new groups", () => {
  const made = full();
  commit(made);
  for (let at = 1; at < 50; at++) {
    add(made, urls("/guides/b" + at + "/", 0, 10));
    change(made, (file) => { file.groups["b" + at] = { scope: ["/guides/b" + at + "/"], frozen: 0 }; });
  }
  everywhere(made, /\/guides\/b1\/ belongs to the group guides above it/);
  refused(against(made), /\/guides\/b1\/ belongs to the group guides above it[\s\S]*differs in 49 entries/);
});

test("open writes the folder, the person and the day, and the group starts at ten", () => {
  const made = full();
  commit(made);
  add(made, urls("/cities/", 0, 10));
  everywhere(made, /\/cities\/: 10 pages belong to no group[\s\S]*page-groups\.ts open/);
  assert.equal(groups(made, "open", "--group", "cities", "--folder", "/cities/").status, 2);
  for (const [who, why] of [[" ", /nobody is named/], ["Migrate", /is not a person/]]) refused(groups(made, "open", "--group", "cities", "--folder", "/cities/", "--by", who), why);
  refused(open(made, "guides", "/cities/"), /already a group guides/);
  refused(open(made, "cities", "/guides/"), /has a folder that another group already has/);
  const before = read(made, "seo/page-groups.json");
  ok(open(made, "cities", "/cities/", "--dry-run"), /nothing was written/);
  assert.equal(read(made, "seo/page-groups.json"), before);
  ok(open(made, "cities", "/cities/", "--folder", "/es/ciudades/"), /cities: opened by the owner for \/cities\/ \/es\/ciudades\/, may have 10/);
  const today = new Date().toISOString().slice(0, 10);
  assert.deepEqual(JSON.parse(read(made, "seo/page-groups.json")).groups.cities, { scope: ["/cities/", "/es/ciudades/"], frozen: 0, openedBy: "the owner", openedAt: today });
  ok(write(made));
  ok(groups(made, "check"));
  ok(against(made));
  ok(open(made, "advice", "/guides/advice/"), /\/guides\/advice\/ belonged to the group guides above it/);
  commit(made);
  change(made, (file) => { file.groups.cities.openedBy = "somebody else"; });
  everywhere(made, /changed who opened cities/);
});

test("a frozen size typed into a new group is refused, with its pages typed into the count too", () => {
  const made = full();
  commit(made);
  ok(open(made, "cities", "/cities/"));
  add(made, urls("/cities/", 0, 500));
  const typed = urls("/cities/", 0, 500).map((url) => "cities\t" + url + "\n").join("");
  put(made, "seo/released-pages.txt", read(made, "seo/released-pages.txt") + typed);
  everywhere(made, /cities: would have 500 pages ever released, translations included, and may have 10/);
  change(made, (file) => { file.groups.cities.frozen = 500; });
  everywhere(made, /cities has a frozen size, and only a group from .*migrate has one/);
  refused(against(made), /cities has a frozen size, and only a group from/);
});

test("a frozen size from the migration cannot be raised afterwards at any door", () => {
  const made = full(), frozen = (size) => change(made, (file) => { file.groups.guides.frozen = size; });
  frozen(500);
  everywhere(made, /has a frozen size above the pages ever released/);
  frozen(0);
  commit(made);
  frozen(10);
  everywhere(made, /changed the frozen size of guides/);
  refused(against(made), /changed the frozen size of guides/);
});

test("an approval pays for the folders it names and for renames out of them, not for a folder added later", () => {
  const made = full();
  put(made, "seo/evidence/guides.csv", "Top pages,Impressions\n");
  ok(groups(made, ...approval(500)));
  commit(made);
  add(made, urls("/casino/", 0, 3));
  everywhere(made, /\/casino\/: 3 pages belong to no group[\s\S]*An approval does not cover a folder added later/);
  change(made, (file) => { file.groups.guides.scope.push("/casino/"); });
  everywhere(made, /guides: has 3 pages in \/casino\/, and its approval names only \/guides\//);
  drop(made, "/casino");
  ok(groups(made, "check"));
  drop(made, "/guides/p0");
  add(made, ["/casino/p0/"]);
  put(made, "seo/retired-urls.json", JSON.stringify({ "/guides/p0/": "/casino/p0/" }));
  ok(write(made));
  ok(groups(made, "check"));
  add(made, urls("/guides/", 10, 400));
  ok(write(made));
  add(made, ["/casino/p1/"]);
  everywhere(made, /guides: has 1 pages in \/casino\//);
});

test("only the migration opens groups without a person, and only where there was no record", () => {
  const made = started(), { started: { date }, groups: held } = JSON.parse(read(made, "seo/page-groups.json"));
  for (const group of Object.values(held)) assert.deepEqual([group.openedBy, group.openedAt], ["migrate", date]);
  ok(write(made));
  ok(groups(made, "check"));
  commit(made);
  ok(groups(made, "check"));
});
