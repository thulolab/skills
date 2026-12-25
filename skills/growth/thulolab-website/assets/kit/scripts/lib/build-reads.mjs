import fs from "node:fs";
import { registerHooks, syncBuiltinESMExports } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import threads from "node:worker_threads";

const append = fs.appendFileSync;
const seen = new Set();

function note(path) {
  if (path instanceof URL ? path.protocol !== "file:" : typeof path !== "string" && !Buffer.isBuffer(path)) return;
  const name = resolve(path instanceof URL ? fileURLToPath(path) : String(path));
  if (seen.has(name)) return;
  seen.add(name);
  append(process.env.BUILD_READS_FILE, JSON.stringify(name) + "\n");
}

const reads = (flags) => (typeof flags === "number" ? (flags & 3) !== fs.constants.O_WRONLY : typeof flags !== "string" || !/^[wa]x?s?$/.test(flags));

function wrap(owner, names) {
  for (const name of names) {
    owner[name] = new Proxy(owner[name], {
      apply(target, self, args) {
        if (!name.startsWith("open") || reads(args[1])) note(args[0]);
        return Reflect.apply(target, self, args);
      },
    });
  }
}

const READERS = ["readFile", "open", "copyFile", "cp", "link", "readdir", "opendir"];
wrap(fs, ["createReadStream", ...READERS, ...READERS.map((name) => name + "Sync")]);
wrap(fs.promises, READERS);
threads.Worker = new Proxy(threads.Worker, {
  construct(target, [file, options], self) {
    const { BUILD_READS_FILE, NODE_OPTIONS } = process.env;
    const env = options?.env && typeof options.env === "object" ? { ...options.env, BUILD_READS_FILE, NODE_OPTIONS } : options?.env;
    return Reflect.construct(target, [file, { ...options, env }], self);
  },
});
syncBuiltinESMExports();
registerHooks({
  load(url, context, next) {
    if (url.startsWith("file:")) note(new URL(url));
    return next(url, context);
  },
});
