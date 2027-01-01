import { join } from "node:path";

const here = import.meta.dirname;
const SEARCH_CONSOLE = "that Search Console exported these numbers, and that the file readers understood them";

export const KINDS = {
  opportunities: {
    id: "seo.opportunities",
    inputs: ["Pages.csv", "Dates.csv"],
    output: "opportunities.json",
    targeted: true,
    future: "SEO-OPP-009",
    fix: "Regenerate opportunities.json from the original export with opportunities.py, then issue a new certificate.",
    command: (dir, record) => [join(here, "opportunities.py"), join(dir, "Pages.csv"), join(dir, "Dates.csv"), join(dir, "opportunities.json"), "--as-of", record.asOf, "--site", record.site, ...(record.target === null ? [] : [`--target=${record.target}`])],
    covers: (list, { target }) => `${target === null ? "Covers every page in the export" : `Covers the title test for ${target} only`}, ${list.start} to ${list.end}.`,
    trusts: SEARCH_CONSOLE,
    unclaimed: "that acting on this list will change rankings, clicks or sales",
  },
  outlook: {
    id: "seo.outlook",
    inputs: ["multiTimeline.csv"],
    output: "outlook.json",
    future: "SEO-FC-001",
    fix: "Regenerate outlook.json from the original export with next-month.py, then issue a new certificate for the same --as-of date.",
    command: (dir, record) => [join(here, "forecast.py"), join(dir, "multiTimeline.csv"), join(dir, "outlook.json"), "--as-of", record.asOf],
    covers: (outlook) => `Covers ${outlook.results.length} series for ${outlook.target}, against the month before it in the last three years.`,
    trusts: "that Google Trends exported these numbers for the region and language you meant, and that the file reader understood them",
    unclaimed: "how many people will search, that the rise will come back, or that the site will rank",
  },
  experiment: {
    id: "seo.experiment",
    inputs: ["baseline/Pages.csv", "baseline/Dates.csv", "baseline/opportunities.json", "baseline/certificate.json"],
    output: "experiment.json",
    rests: { on: "opportunities", folder: "baseline", property: "SEO-EXP-002" },
    future: "SEO-EXP-002",
    fix: "Correct experiment.json, or certify a fresh list in baseline/, then issue a new certificate.",
    command: (dir, record, list) => [join(here, "experiments.py"), dir, "--as-of", record.asOf, "--site", record.site, ...(list.target === null ? [] : [`--list-target=${list.target}`])],
    covers: (plan) => `Covers one title test on ${plan.url}: ${plan.baseline.start} to ${plan.baseline.end} against the 28 days from ${plan.start}, reviewed on ${plan.review}.`,
    trusts: SEARCH_CONSOLE,
    unclaimed: "that the new title is accurate, that only the title changed, or that it caused what you will see",
  },
  "index-loss": {
    id: "seo.index-loss",
    inputs: ["baseline.json", "current.json", "changes.json"],
    output: "index-loss.json",
    future: "SEO-IL-010",
    fix: "Regenerate index-loss.json from the same readings with index-loss.py and the same --as-of date, then issue a new certificate.",
    command: (dir, record) => [join(here, "index_loss.py"), dir, "--as-of", record.asOf, "--site", record.site],
    covers: (report) => `Covers ${report.baseline} against ${report.current} and ${report.pages.length} inspected pages. The verdict is ${report.verdict}.`,
    trusts: "that Google showed these counts and states on those days, that each reading was taken in one sitting, and that the pages listed as removed were taken out on purpose",
    unclaimed: "why anything fell, that it will come back, or that Google approves of the limits",
  },
};
