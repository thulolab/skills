const PARTS = [["what", "what this is, in plain words"], ["why", "why people do it or need it"], ["who", "who it is for"]];
const said = (value) => typeof value === "string" && value.trim().length >= 12;

export const openingOf = (body) => body.split(/^(?=## )/m).filter((part) => part.trim()).slice(0, body.trimStart().startsWith("## ") ? 1 : 2).join("");

export const openingFaults = ({ opening, body }) => {
  const first = openingOf(body);
  const faults = PARTS.filter(([part]) => !said(opening?.[part]) || !first.includes(opening[part]))
    .map(([part, what]) => `nothing before the second heading says ${what}. Write it there, and copy the words into opening.${part}`);
  if (!faults.length && new Set(PARTS.map(([part]) => opening[part])).size < PARTS.length) faults.push("one passage stands for two parts of the opening");
  return faults;
};
