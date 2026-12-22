// Builds src/data/celebrities.json for 猜明星. Run with: npm run build:celebrity
// The source file and its format are described in data/README.md.
import { readFile, writeFile } from "node:fs/promises";

const REGIONS = new Set(["大陆", "香港", "台湾", "新加坡", "马来西亚"]);
const HINTS = 6;

const text = await readFile(
  new URL("../../data/celebrities/celebrities.txt", import.meta.url),
  "utf8",
);
const blocks = text
  .split("\n")
  .filter((line) => !line.startsWith("#"))
  .join("\n")
  .split(/\n\s*\n/)
  .map((block) => block.trim())
  .filter(Boolean);

const han = (s) => s.match(/\p{Script=Han}/gu) ?? [];
const people = [];
const warnings = [];
for (const block of blocks) {
  const [header, ...lines] = block.split("\n").map((l) => l.trim());
  const [name, aliases, region, era, ...rest] = header
    .split("|")
    .map((s) => s.trim());
  if (!name || rest.length || !REGIONS.has(region) || !/^\d{4}s$/.test(era))
    throw new Error(`Bad header: ${header}`);
  if (people.some((p) => p.name === name)) throw new Error(`Twice: ${name}`);
  if (lines.length !== HINTS) throw new Error(`${name}: needs ${HINTS} hints`);
  const hints = lines.map((line, i) => {
    const match = line.match(/^(\d) (.+)$/);
    if (!match || Number(match[1]) !== i + 1)
      throw new Error(`${name}: hint ${i + 1} is "${line}"`);
    // Unchecked facts must never reach players.
    if (match[2].includes("⚠"))
      throw new Error(`${name}: hint ${i + 1} is not fact-checked`);
    return match[2];
  });
  // Only the last hint may use characters from the name. Some names share
  // everyday characters (少女, 天), so this warns instead of stopping the build.
  hints.slice(0, -1).forEach((hint, i) => {
    const shared = han(name).filter((c) => hint.includes(c));
    if (shared.length)
      warnings.push(`${name} hint ${i + 1} uses ${shared.join("")}: ${hint}`);
  });
  people.push({
    name,
    aliases: aliases
      ? aliases
          .split(/[,，]/)
          .map((a) => a.trim())
          .filter(Boolean)
      : [],
    region,
    era,
    hints,
  });
}

await writeFile(
  new URL("../../src/data/celebrities.json", import.meta.url),
  `${JSON.stringify({ people }, null, 0).replaceAll('},{"name"', '},\n{"name"')}\n`,
);
const count = (key) =>
  Object.entries(Object.groupBy(people, (p) => p[key]))
    .map(([k, v]) => `${k} ${v.length}`)
    .join(", ");
console.log(`${people.length} people (${count("region")})`);
if (warnings.length) console.log(`Check:\n${warnings.join("\n")}`);
