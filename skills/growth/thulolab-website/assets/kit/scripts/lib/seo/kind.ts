export function kindOf(message: string): string {
  return message
    .replace(/<[^>]*>/g, "<>").replace(/"[^"]*"/g, '""').replace(/'[^']*'/g, "''").replace(/https?:\/\/\S+/g, "URL")
    .replace(/(^|\s)\/[\w\-./%@]+/g, "$1/PATH").replace(/\d+(\.\d+)?/g, "N").replace(/^[^ ]+\.(md|ts|js|jsonc?|css|html|xml|txt|pdf):N?:?\s*/, "").slice(0, 140);
}
