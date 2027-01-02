export const personOf = (name) => (typeof name === "string" ? name.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase() : "");
