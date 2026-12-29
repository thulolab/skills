import { InvalidData } from "./util.mjs";

export function parseCsv(text, where) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  const body = text.replace(/^\ufeff/, "");
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (body[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && body[i + 1] === "\n") i++;
      row.push(cell);
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (quoted) throw new InvalidData(`${where} ends inside a quoted cell, so the export is cut off`);
  if (cell !== "" || row.length) rows.push([...row, cell]);
  if (!rows.length) throw new InvalidData(`${where} is empty`);
  const [header, ...lines] = rows;
  const names = header.map((h) => h.trim());
  return lines.map((cells, i) => {
    if (cells.length !== names.length) throw new InvalidData(`${where} line ${i + 2} has ${cells.length} cells, the header has ${names.length}`);
    return Object.fromEntries(names.map((name, k) => [name, cells[k]]));
  });
}

export function column(rows, names, where, optional = false) {
  const found = rows.length ? names.find((name) => Object.hasOwn(rows[0], name)) : names[0];
  if (!found && !optional) throw new InvalidData(`${where} needs one of these English columns: ${names.join(", ")}`);
  return found ?? null;
}

export function count(cell, where) {
  const text = cell.trim();
  if (!/^\d{1,3}(,\d{3})+$|^\d+$/.test(text)) throw new InvalidData(`${where} has the count ${JSON.stringify(cell)}, which is not a whole number`);
  return Number(text.replaceAll(",", ""));
}
