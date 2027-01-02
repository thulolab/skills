import { type Ref, R, X, M, C, NA } from "./coverage-refs.ts";

export const SITE_MAP: [string, string, Ref[]][] = [

  ["9.1", "9.5", [M("field-performance")]], ["9.6", "9.6", [R("perf.image-format")]], ["9.7", "9.7", [R("perf.image-ratio")]], ["9.8", "9.8", [R("perf.image-format")]],
  ["9.9", "9.9", [NA("WebP is supported by every browser the site targets; storing a second AVIF copy of every image adds bytes for no new reader")]],
  ["9.10", "9.11", [R("perf.image-loading")]], ["9.12", "9.12", [R("perf.html")]],
  ["9.13", "9.14", [NA("the only third-party scripts are deferred analytics, off the critical path; preconnecting would spend connections before first paint")]],
  ["9.15", "9.15", [R("perf.html")]], ["9.16", "9.18", [R("site.assets")]], ["9.19", "9.20", [NA("Tailwind emits only the utilities the pages use and the first-party scripts are under a size budget (site.assets 9.16-9.18); there is no unused-code analyser to run")]], ["9.21", "9.22", [R("perf.html")]], ["9.23", "9.23", [R("site.headers")]],
  ["9.24", "9.24", [M("live-crawl")]], ["9.25", "9.25", [M("field-performance")]], ["9.26", "9.26", [NA("a static site has no database")]], ["9.27", "9.28", [M("live-crawl")]],
  ["9.29", "9.29", [R("perf.image-ratio")]], ["9.30", "9.30", [NA("the site runs no advertising; embeds are limited to titled iframes (a11y.controls)")]], ["9.31", "9.32", [M("field-performance")]],
  ["9.33", "9.33", [R("analytics.tags"), M("field-performance")]],

  ["10.1", "10.2", [R("media.names")]], ["10.3", "10.3", [R("a11y.images")]], ["10.4", "10.5", [NA("a title attribute on images is discouraged for accessibility and captions are used where a picture needs one")]],
  ["10.6", "10.6", [R("a11y.images")]], ["10.7", "10.12", [R("perf.image-ratio"), R("perf.image-format"), R("perf.image-loading")]],
  ["10.13", "10.13", [NA("images are discovered in the page HTML; Google treats an image sitemap as an optional supplement")]], ["10.14", "10.15", [R("site.robots")]],
  ["10.16", "10.24", [NA("the site hosts no video (clips live on social platforms), so there are no video titles, thumbnails, sitemap, captions, transcripts or hosting to check; media.video fails the first <video> that lacks a poster, captions or VideoObject")]],

  ["11.1", "11.3", [R("site.trust")]], ["11.4", "11.5", [M("editorial-review")]], ["11.6", "11.14", [R("site.trust")]], ["11.15", "11.15", [R("jsonld.entities"), R("trust.footer")]],
  ["11.16", "11.17", [M("content-review")]], ["11.18", "11.19", [M("editorial-review")]], ["11.20", "11.20", [R("site.trust")]], ["11.21", "11.21", [M("content-review")]], ["11.22", "11.22", [R("site.trust")]],

  ["12.1", "12.18", [M("backlinks")]],

  ["13.1", "13.2", [R("site.discovery"), M("search-console")]], ["13.3", "13.3", [M("search-console")]], ["13.4", "13.4", [R("site.sitemap")]], ["13.5", "13.14", [M("search-console")]],
  ["13.15", "13.16", [R("site.robots")]], ["13.17", "13.19", [M("search-console")]],

  ["14.1", "14.1", [M("content-review")]], ["14.2", "14.3", [C("md.frontmatter"), C("md.pace"), C("md.pace-week"), C("site.release"), R("site.page-groups")]], ["14.4", "14.5", [C("md.freshness")]], ["14.6", "14.6", [X("check-site"), C("md.links")]],
  ["14.7", "14.9", [M("content-review")]], ["14.10", "14.10", [R("site.architecture")]], ["14.11", "14.13", [X("check-content"), C("md.depth"), C("md.boilerplate")]], ["14.14", "14.14", [R("site.architecture"), C("md.overlap")]],
  ["14.15", "14.16", [M("architecture-review")]], ["14.16", "14.16", [R("site.redirects"), R("site.public-pages")]], ["14.17", "14.17", [R("site.urls-stable")]], ["14.18", "14.18", [R("jsonld.article"), R("site.sitemap")]],
  ["14.19", "14.20", [NA("git history is the revision history, and a branch, a pull request and the pre-commit checks are the approval workflow")]],

  ["15.1", "15.1", [C("i18n.pages"), C("md.language"), R("i18n.pages")]], ["15.2", "15.3", [R("meta.hreflang")]], ["15.4", "15.4", [X("check-site")]], ["15.5", "15.6", [R("meta.hreflang")]], ["15.7", "15.7", [R("meta.canonical"), R("i18n.pages")]],
  ["15.8", "15.10", [R("i18n.pages")]], ["15.11", "15.12", [M("keyword-research")]], ["15.13", "15.13", [R("html.lang")]], ["15.14", "15.14", [R("site.sitemap")]], ["15.15", "15.15", [R("site.errors")]], ["15.16", "15.16", [R("i18n.pages"), R("site.urls")]],

  ["16.1", "16.1", [R("site.headers")]], ["16.2", "16.2", [NA("canonicals are declared in the HTML; a PDF is its own canonical")]], ["16.3", "16.3", [R("site.headers")]], ["16.4", "16.5", [M("live-crawl")]],
  ["16.6", "16.10", [R("site.headers")]], ["16.11", "16.13", [M("live-crawl")]], ["16.14", "16.14", [R("site.headers")]], ["16.15", "16.15", [M("live-crawl")]], ["16.16", "16.16", [M("security-ops")]],
  ["16.17", "16.17", [M("live-crawl")]], ["16.18", "16.19", [R("site.headers")]], ["16.19", "16.19", [R("security.policy")]],

  ["17.1", "17.6", [X("check-site"), R("site.sitemap")]], ["17.7", "17.9", [NA("no image or video sitemap is needed (images sit in page HTML, no hosted video) and the site is not a news publisher")]], ["17.10", "17.16", [R("site.robots")]],
  ["17.17", "17.17", [R("site.discovery")]], ["17.17", "17.19", [R("site.hidden-lists"), R("site.public-pages")]], ["17.18", "17.19", [R("site.feeds")]], ["17.20", "17.21", [NA("optional in the checklist; no reader asks for JSON Feed or WebSub")]], ["17.22", "17.22", [R("site.discovery")]],
  ["17.23", "17.24", [NA("no listing is paginated")]],

  ["18.1", "18.1", [X("check-content")]], ["18.2", "18.2", [M("content-review")]], ["18.3", "18.3", [R("a11y.headings")]], ["18.4", "18.4", [C("md.article-body")]], ["18.5", "18.5", [R("a11y.article-meta")]],
  ["18.6", "18.6", [R("jsonld.entities")]], ["18.7", "18.7", [M("content-review")]], ["18.8", "18.8", [R("site.entities")]], ["18.9", "18.10", [R("site.robots")]], ["18.11", "18.13", [M("ai-visibility")]],
  ["18.14", "18.14", [R("site.discovery")]], ["18.15", "18.15", [R("site.entities"), M("ai-visibility")]], ["18.16", "18.16", [M("content-review")]],

  ["19.1", "19.1", [NA("all content and code are in git and the build is reproducible; the site holds no server state to back up")]], ["19.2", "19.3", [M("security-ops")]],
  ["19.4", "19.5", [M("security-ops")]], ["19.6", "19.7", [NA("no database and no admin panel: the site is a static build served by a Cloudflare Worker")]], ["19.8", "19.9", [M("security-ops")]],
  ["19.10", "19.10", [R("site.errors")]], ["19.11", "19.11", [NA("the site has no comments")]], ["19.12", "19.12", [R("site.errors")]], ["19.13", "19.13", [NA("the site is served behind Cloudflare, which absorbs DDoS traffic")]],
  ["19.14", "19.18", [M("security-ops")]], ["19.19", "19.19", [M("search-console")]], ["19.20", "19.20", [R("site.errors")]],

  ["20.1", "20.1", [R("analytics.tags")]], ["20.2", "20.3", [M("search-console")]], ["20.4", "20.13", [M("analytics-reporting")]], ["20.14", "20.14", [M("backlinks")]], ["20.15", "20.15", [M("search-console")]],
  ["20.16", "20.16", [M("field-performance")]], ["20.17", "20.17", [X("check-site")]], ["20.18", "20.19", [M("live-crawl")]], ["20.20", "20.21", [M("analytics-reporting")]], ["20.22", "20.22", [M("keyword-research")]], ["20.23", "20.23", [M("analytics-reporting")]],

  ["21.1", "21.2", [C("md.frontmatter")]], ["21.3", "21.3", [R("meta.canonical")]], ["21.4", "21.4", [R("social.open-graph")]], ["21.5", "21.5", [R("social.twitter")]], ["21.6", "21.6", [R("jsonld.syntax")]],
  ["21.7", "21.7", [X("check-schema")]], ["21.8", "21.9", [R("site.sitemap")]], ["21.10", "21.10", [R("site.feeds")]], ["21.11", "21.11", [R("a11y.images")]], ["21.12", "21.12", [R("perf.image-format")]], ["21.13", "21.13", [R("perf.image-ratio"), R("perf.image-format")]],
  ["21.14", "21.14", [R("a11y.images")]], ["21.15", "21.15", [R("md.images")]], ["21.16", "21.16", [R("jsonld.article")]], ["21.17", "21.17", [R("jsonld.entities")]], ["21.18", "21.18", [R("jsonld.article")]],
  ["21.19", "21.20", [R("site.unique-meta")]], ["21.21", "21.21", [R("content.structure")]], ["21.22", "21.22", [R("meta.canonical")]], ["21.23", "21.23", [X("check-site")]], ["21.24", "21.24", [R("jsonld.syntax"), X("check-schema")]],
  ["21.25", "21.25", [R("site.noindex")]], ["21.26", "21.26", [X("check-site")]], ["21.27", "21.27", [R("links.articles")]], ["21.28", "21.28", [R("site.architecture")]], ["21.29", "21.29", [C("md.freshness")]],
  ["21.30", "21.30", [C("md.frontmatter"), C("md.readiness")]], ["21.31", "21.31", [R("tool.report")]], ["21.32", "21.32", [C("md.frontmatter")]], ["21.33", "21.33", [R("tool.report")]], ["21.34", "21.34", [M("search-console"), M("analytics-reporting")]],

  ["22.1", "22.2", [M("keyword-research")]], ["22.3", "22.3", [X("check-content")]], ["22.4", "22.4", [R("meta.title")]], ["22.5", "22.5", [R("a11y.headings")]], ["22.6", "22.6", [C("md.article-body")]],
  ["22.7", "22.7", [M("content-review")]], ["22.8", "22.8", [M("content-review"), R("content.readability")]], ["22.9", "22.10", [R("site.unique-meta")]], ["22.11", "22.11", [R("meta.canonical")]],
  ["22.12", "22.12", [R("meta.robots")]], ["22.13", "22.13", [R("social.open-graph")]], ["22.14", "22.14", [R("social.twitter")]], ["22.15", "22.15", [R("jsonld.article"), C("md.frontmatter")]],
  ["22.16", "22.16", [R("perf.image-format")]], ["22.17", "22.17", [R("media.names")]], ["22.18", "22.19", [R("a11y.images")]], ["22.20", "22.20", [R("perf.image-loading")]], ["22.21", "22.21", [R("media.video")]],
  ["22.22", "22.22", [R("links.articles")]], ["22.23", "22.23", [C("links.external"), R("links.external")]], ["22.24", "22.24", [X("check-site")]], ["22.25", "22.26", [X("check-schema")]], ["22.27", "22.27", [X("check-site")]],
  ["22.28", "22.29", [R("jsonld.syntax"), X("check-schema")]], ["22.30", "22.30", [R("meta.canonical"), R("site.noindex")]], ["22.31", "22.31", [M("live-crawl")]], ["22.32", "22.32", [R("site.robots")]],
  ["22.33", "22.33", [R("site.sitemap")]], ["22.34", "22.34", [R("html.structure"), M("field-performance")]], ["22.35", "22.35", [R("perf.html")]], ["22.36", "22.36", [M("field-performance")]],
  ["22.37", "22.37", [R("a11y.landmarks")]], ["22.38", "22.38", [M("accessibility-audit")]], ["22.39", "22.39", [R("perf.image-ratio")]], ["22.40", "22.41", [R("a11y.article-meta")]],
  ["22.42", "22.42", [M("content-review")]], ["22.43", "22.43", [M("social-preview")]], ["22.44", "22.44", [M("search-console")]], ["22.45", "22.45", [R("analytics.tags")]],
];
