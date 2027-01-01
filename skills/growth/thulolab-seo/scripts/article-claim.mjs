export const LINKS = 4;

export const tested = ({ values, quotes, inside, outside, compared, record }) => ["the writing rules", quotes.length && `${quotes.length} quotations word for word`, values.pages && `${new Set(inside).size} internal links in ${values.pages}`, compared && `copied text against ${compared} other articles`, record && outside.length && `the marks on ${outside.length} outside links in ${values.page}`, record && "the form of the record, its exact words and its hashes"].filter(Boolean).join(", ");

export const unchecked = ({ values, outside, compared, record }) => [
  !(Number(values.links) >= LINKS) && `the floor of ${LINKS} linked pages, --links is ${values.links}`,
  !values.pages && "the list of the site's pages, --pages is missing",
  !values.archive && "copies of our other articles, --archive is missing",
  values.archive && !compared && `copies of our other articles, ${values.archive} holds none`,
  values.emergency && "an emergency in the opening, --emergency",
  !record && outside.length && `the marks on ${outside.length} outside links, they need --record and --page`,
  record && !Array.isArray(record.evidence) && "a story and a study, the record says why there is none",
].filter(Boolean);

export const verdict = ({ problems, record, textHash, readers }) => {
  if (problems.length) return `${problems.length} to fix.${record ? " The record is not complete." : ""}`;
  if (!record) return "text rules pass. No record was given, so no claim and no reader was checked";
  return `record complete: ${textHash}, JUDGED by ${new Set(readers).size} readers. No script can confirm who they are or that they opened a source`;
};
