import { type Ref, R, X, M, C, NA } from "./coverage-refs.ts";

export const PAGES_MAP: [string, string, Ref[]][] = [

  ["1.1", "1.1", [R("html.structure")]], ["1.2", "1.3", [R("html.lang")]], ["1.4", "1.5", [R("html.structure")]],
  ["1.6", "1.6", [C("md.frontmatter"), C("md.unique"), C("meta.head"), C("site.unique-meta"), R("meta.title"), R("site.unique-meta"), R("pdf.metadata")]], ["1.7", "1.7", [R("meta.title")]],
  ["1.8", "1.8", [C("md.frontmatter"), R("meta.description")]], ["1.9", "1.9", [C("md.unique"), R("site.unique-meta"), C("md.unique")]],
  ["1.10", "1.11", [X("check-site"), R("meta.canonical")]], ["1.12", "1.12", [R("meta.robots")]], ["1.13", "1.14", [R("meta.robots-limits")]],
  ["1.15", "1.15", [R("site.noindex")]], ["1.16", "1.16", [R("html.lang")]], ["1.17", "1.17", [R("meta.hreflang")]],
  ["1.18", "1.18", [R("meta.svg-ico-icon")]], ["1.19", "1.19", [R("meta.icons")]], ["1.20", "1.20", [R("meta.manifest"), R("site.feeds")]],
  ["1.21", "1.21", [R("meta.icons")]], ["1.22", "1.24", [R("meta.hints")]], ["1.25", "1.26", [R("meta.feed-links")]],
  ["1.27", "1.29", [NA("optional in the checklist; RSS and Atom (1.25, 1.26) already serve feed readers, and the site has no oEmbed endpoint or IndieWeb identity")]],
  ["1.30", "1.30", [R("meta.no-duplicates")]],

  ["2.1", "2.17", [R("social.open-graph")]], ["2.18", "2.24", [R("social.twitter")]], ["2.25", "2.25", [M("social-preview")]],

  ["3.1", "3.2", [C("jsonld.syntax"), R("jsonld.syntax")]], ["3.3", "3.3", [NA("entities are linked by shared @id values across separate JSON-LD blocks instead of one @graph; Google reads both forms (jsonld.syntax and site.entities check the ids)")]],
  ["3.4", "3.4", [R("jsonld.syntax"), R("site.entities")]], ["3.5", "3.6", [R("jsonld.entities")]], ["3.7", "3.24", [R("jsonld.article")]],
  ["3.25", "3.27", [R("jsonld.article")]], ["3.28", "3.30", [NA("the author is the Organization Thulolab, not a Person, so jobTitle, worksFor and knowsAbout have no entity to sit on")]],
  ["3.31", "3.31", [R("jsonld.entities")]], ["3.32", "3.36", [R("jsonld.entities"), R("jsonld.article")]], ["3.37", "3.39", [R("jsonld.article")]],
  ["3.40", "3.40", [NA("all content is free; there is no paywall to mark up")]], ["3.41", "3.41", [X("check-schema")]],
  ["3.42", "3.43", [NA("no named editor or reviewer is published; the editorial policy page names the process instead")]],
  ["3.44", "3.45", [M("content-review")]],
  ["3.46", "3.46", [R("jsonld.article")]], ["3.47", "3.47", [NA("mentions is an optional enrichment of about, which is required")]],
  ["3.48", "3.48", [NA("speakable is limited to news publishers in the US and is ignored elsewhere")]],
  ["3.49", "3.49", [NA("the site has no comments")]], ["3.50", "3.50", [X("check-site"), X("check-schema")]], ["3.51", "3.51", [X("check-schema")]],
  ["3.52", "3.52", [R("media.video")]], ["3.53", "3.53", [NA("the app is a MobileApplication, which check-schema requires; no Product is sold on the site")]],
  ["3.54", "3.55", [R("jsonld.honest")]], ["3.56", "3.56", [X("check-schema")]], ["3.57", "3.57", [R("jsonld.entities")]],
  ["3.58", "3.58", [NA("no Person entity: the publisher is the studio")]], ["3.59", "3.59", [NA("Thulolab is not a local business")]],
  ["3.60", "3.60", [R("jsonld.syntax"), X("check-site")]], ["3.61", "3.62", [M("schema-validators")]], ["3.63", "3.64", [R("jsonld.article"), R("jsonld.honest")]],

  ["4.1", "4.4", [R("a11y.landmarks")]], ["4.5", "4.5", [NA("<section> is used where a block has its own heading; no page needs one just to pass")]], ["4.6", "4.7", [R("a11y.landmarks")]],
  ["4.8", "4.8", [C("content.structure"), R("content.structure"), X("check-site")]], ["4.9", "4.10", [C("md.headings"), R("a11y.headings")]], ["4.11", "4.13", [R("a11y.article-meta")]],
  ["4.14", "4.14", [R("site.trust")]], ["4.15", "4.15", [NA("the publisher is a studio; no individual credentials are claimed")]], ["4.16", "4.16", [R("site.trust"), R("a11y.article-meta")]],
  ["4.17", "4.17", [R("a11y.toc")]], ["4.18", "4.18", [R("a11y.controls")]], ["4.19", "4.21", [C("a11y.images"), R("a11y.images")]], ["4.22", "4.23", [R("a11y.controls")]],
  ["4.24", "4.24", [M("accessibility-audit")]], ["4.25", "4.25", [R("a11y.links")]], ["4.26", "4.28", [R("a11y.controls")]], ["4.29", "4.29", [R("a11y.controls"), R("media.video")]],
  ["4.30", "4.30", [M("accessibility-audit"), R("pdf.lang")]], ["4.31", "4.31", [M("accessibility-audit")]],

  ["5.1", "5.13", [M("keyword-research")]], ["5.14", "5.15", [R("site.architecture")]], ["5.16", "5.18", [M("keyword-research")]], ["5.19", "5.19", [R("content.keywords")]],

  ["6.1", "6.1", [C("md.frontmatter"), R("site.urls")]], ["6.2", "6.3", [R("meta.title")]], ["6.4", "6.4", [C("md.article-body"), R("content.keywords")]],
  ["6.5", "6.5", [R("content.keywords")]], ["6.6", "6.6", [M("content-review")]], ["6.7", "6.7", [C("md.article-body")]], ["6.8", "6.8", [C("md.article-body")]], ["6.9", "6.9", [X("check-content")]],
  ["6.10", "6.15", [M("content-review")]], ["6.16", "6.16", [R("content.readability")]], ["6.17", "6.17", [R("content.structure"), C("content.markdown-leak")]], ["6.18", "6.18", [C("md.headings"), C("md.faq")]],
  ["6.19", "6.19", [C("links.articles"), R("links.articles"), C("md.editorial")]], ["6.20", "6.20", [R("links.articles"), C("md.editorial"), NA("owner decision: guides link only to the site and the hosts in site.config.json; links.articles and md.editorial fail any other host")]],
  ["6.21", "6.21", [R("a11y.links"), C("md.links")]], ["6.22", "6.22", [NA("tables are used where the content is tabular; the checklist says where appropriate")]],
  ["6.23", "6.23", [C("md.frontmatter"), R("md.images")]], ["6.24", "6.24", [NA("charts are used where a number needs one; the checklist says where appropriate")]],
  ["6.25", "6.25", [M("content-review")]], ["6.26", "6.26", [R("links.articles")]], ["6.27", "6.27", [R("content.readability")]], ["6.28", "6.29", [M("content-review")]],
  ["6.30", "6.31", [X("check-content"), C("md.depth")]], ["6.32", "6.32", [X("check-content"), C("md.editorial")]], ["6.33", "6.33", [X("check-content")]], ["6.34", "6.34", [M("content-review"), C("md.readiness")]],

  ["7.1", "7.2", [C("site.architecture"), R("site.architecture")]], ["7.3", "7.7", [M("architecture-review")]], ["7.8", "7.8", [R("links.articles"), C("md.editorial")]], ["7.9", "7.9", [X("check-schema")]],
  ["7.10", "7.10", [R("a11y.links")]], ["7.11", "7.11", [X("check-site"), R("site.architecture"), R("pdf.files")]], ["7.12", "7.12", [R("site.architecture")]], ["7.13", "7.13", [M("architecture-review")]],
  ["7.14", "7.15", [R("links.articles")]], ["7.16", "7.16", [X("check-site"), C("md.links")]], ["7.17", "7.17", [R("links.internal"), M("live-crawl")]], ["7.18", "7.18", [R("links.articles")]],
  ["7.19", "7.19", [M("architecture-review")]], ["7.20", "7.20", [R("site.urls"), R("site.architecture")]], ["7.21", "7.21", [M("architecture-review")]],
  ["7.22", "7.22", [NA("no listing is paginated; each hub lists every page on one page")]],

  ["8.1", "8.4", [M("live-crawl")]], ["8.1", "8.1", [R("site.headers")]], ["8.5", "8.5", [R("meta.canonical")]], ["8.6", "8.8", [R("site.errors"), R("site.config"), R("site.redirects"), M("live-crawl")]],
  ["8.9", "8.9", [R("site.errors"), M("live-crawl")]], ["8.10", "8.10", [NA("no page has been permanently removed yet; site.urls-stable fails the day one is, and then a 410 or redirect is chosen")]],
  ["8.11", "8.11", [R("site.errors")]], ["8.12", "8.13", [R("site.redirects"), M("live-crawl")]], ["8.14", "8.14", [R("site.robots")]], ["8.15", "8.15", [R("site.noindex")]], ["8.16", "8.16", [R("site.robots")]],
  ["8.17", "8.17", [R("site.sitemap")]], ["8.18", "8.18", [M("live-crawl")]], ["8.19", "8.19", [R("a11y.links")]], ["8.20", "8.20", [M("live-crawl")]], ["8.21", "8.21", [X("check-content"), M("live-crawl")]],
  ["8.22", "8.22", [R("html.structure"), M("live-crawl")]], ["8.23", "8.24", [R("meta.canonical"), R("links.internal"), R("site.config")]], ["8.25", "8.26", [NA("no pagination and no faceted navigation: URLs carry no filters")]],
  ["8.27", "8.28", [R("site.sitemap"), R("site.urls")]], ["8.29", "8.29", [M("live-crawl")]], ["8.30", "8.30", [X("check-content")]], ["8.31", "8.31", [R("site.errors")]],
  ["8.32", "8.32", [R("html.structure"), R("a11y.controls")]], ["8.33", "8.33", [M("live-crawl")]],
];
