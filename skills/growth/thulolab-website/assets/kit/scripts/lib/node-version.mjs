const LOWEST = { 22: 18, 24: 2 };

export const NODE_NEEDED = "Node 22.18 or a later 22, or Node 24.2 or newer";

export function nodeProblem(version) {
  const [major, minor] = version.replace(/^v/, "").split(".").map(Number);
  if (major > 24 || minor >= LOWEST[major]) return null;
  return "The website kit needs " + NODE_NEEDED + ". This is Node " + version.replace(/^v/, "") + ", which cannot run its checks, so nothing was checked. Switch versions and run the command again.";
}

const problem = nodeProblem(process.version);
if (problem) {
  console.error("FAIL: " + problem);
  process.exit(1);
}
