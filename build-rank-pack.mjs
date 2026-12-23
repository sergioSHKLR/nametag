import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(join(root, "ranks")).filter(name => name.endsWith(".svg")).sort();
const pack = {};
for (const name of files) {
  pack[name.slice(0, -4)] = readFileSync(join(root, "ranks", name), "utf8");
}
const body = JSON.stringify(pack).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
writeFileSync(join(root, "ranks-pack.js"), `window.RANK_SVG = ${body};\n`);
console.log(`${files.length} drawings, ${body.length} bytes`);
