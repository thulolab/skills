import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const { isOut, lastWaiting, listArticles } = await import(pathToFileURL(process.argv[2]).href);
const last = (root, now) => {
  try {
    return lastWaiting(root, now);
  } catch (error) {
    if (!/is not a real day/.test(error.message)) throw error;
    return "unreadable";
  }
};
const sites = JSON.parse(readFileSync(0, "utf8"));
process.stdout.write(JSON.stringify(sites.map(({ root, now }) => ({ out: listArticles(root).map((a) => isOut(a, now)), last: last(root, now) }))));
